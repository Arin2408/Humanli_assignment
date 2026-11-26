import type { Prisma } from '@prisma/client';
import { bus } from '../../events/bus';
import type { Changes } from '../../events/types';
import { conflict, forbidden, notFound } from '../../lib/errors';
import { pageMeta, paginate } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { Actor } from '../../lib/types';
import { canMove, canView, isAdmin } from './tickets.policy';
import type { CreateTicketInput, ListTicketsQuery, TriageInput, UpdateTicketInput } from './tickets.schema';

const withCreator = { creator: { select: { id: true, name: true, email: true } } } satisfies Prisma.TicketInclude;
const CHANGED_MEANWHILE = 'The ticket was changed by someone else, reload and try again';

/** Loads a ticket the actor may see. Other people's tickets look the same as missing ones. */
export async function getTicket(actor: Actor, id: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id }, include: withCreator });
  if (!ticket || !canView(actor, ticket)) throw notFound('Ticket');
  return ticket;
}

export async function listTickets(actor: Actor, query: ListTicketsQuery) {
  const { page, limit, search, sort, status, priority, category } = query;
  const where: Prisma.TicketWhereInput = { status, priority, category };
  if (!isAdmin(actor)) where.creatorId = actor.id;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
    const number = /^#?(\d{1,9})$/.exec(search);
    if (number) where.OR.push({ number: Number(number[1]) });
  }

  const descending = sort.startsWith('-');
  const field = descending ? sort.slice(1) : sort;
  const [items, total] = await prisma.$transaction([
    prisma.ticket.findMany({
      where,
      include: { ...withCreator, _count: { select: { comments: true } } },
      // The id breaks ties so pages never repeat or skip rows.
      orderBy: [{ [field]: descending ? 'desc' : 'asc' }, { id: 'asc' }],
      ...paginate(page, limit),
    }),
    prisma.ticket.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function createTicket(actor: Actor, input: CreateTicketInput) {
  const ticket = await prisma.ticket.create({ data: { ...input, creatorId: actor.id }, include: withCreator });
  bus.publish('ticket.created', actor, { ticket });
  return ticket;
}

function diff<T extends object>(before: T, input: Partial<T>): Changes {
  const changes: Changes = {};
  for (const key of Object.keys(input) as (keyof T & string)[]) {
    const to = input[key];
    if (to !== undefined && to !== before[key]) changes[key] = { from: String(before[key]), to: String(to) };
  }
  return changes;
}

export async function updateTicket(actor: Actor, id: string, input: UpdateTicketInput) {
  const before = await getTicket(actor, id);
  if (before.creatorId !== actor.id) throw forbidden('Only the ticket owner can edit its details');
  if (before.status !== 'OPEN') throw conflict('Only open tickets can be edited');

  const { title, description, category, priority } = before;
  const changes = diff<UpdateTicketInput>({ title, description, category, priority }, input);
  if (Object.keys(changes).length === 0) return before;

  // Status is part of the condition: an admin may have picked the ticket up since we read it.
  const { count } = await prisma.ticket.updateMany({ where: { id, status: 'OPEN' }, data: input });
  if (count === 0) throw conflict(CHANGED_MEANWHILE);

  const ticket = await getTicket(actor, id);
  bus.publish('ticket.updated', actor, { ticket, changes });
  return ticket;
}

export async function triageTicket(actor: Actor, id: string, input: TriageInput) {
  if (!isAdmin(actor)) throw forbidden();
  const before = await getTicket(actor, id);
  const changes = diff<Pick<TriageInput, 'priority'>>({ priority: before.priority }, { priority: input.priority });
  const nextStatus = input.status !== before.status ? input.status : undefined;

  if (nextStatus && !canMove(before.status, nextStatus)) {
    throw conflict(`A ticket cannot move from ${before.status} to ${nextStatus}`);
  }
  if (before.status === 'CLOSED' && changes.priority) throw conflict('Closed tickets cannot be changed');
  if (!nextStatus && !changes.priority) return before;

  const data: Prisma.TicketUpdateManyMutationInput = { priority: input.priority, status: nextStatus };
  if (nextStatus === 'RESOLVED') data.resolvedAt = new Date();
  if (nextStatus === 'IN_PROGRESS') data.resolvedAt = null;
  const { count } = await prisma.ticket.updateMany({ where: { id, status: before.status }, data });
  if (count === 0) throw conflict(CHANGED_MEANWHILE);

  const ticket = await getTicket(actor, id);
  if (changes.priority) bus.publish('ticket.updated', actor, { ticket, changes });
  if (nextStatus) bus.publish('ticket.status_changed', actor, { ticket, from: before.status, to: nextStatus });
  if (nextStatus === 'RESOLVED') bus.publish('ticket.resolved', actor, { ticket });
  return ticket;
}

export async function deleteTicket(actor: Actor, id: string) {
  const ticket = await getTicket(actor, id);
  if (!isAdmin(actor) && ticket.status !== 'OPEN') throw conflict('Only open tickets can be deleted');
  const { count } = await prisma.ticket.deleteMany({ where: { id, status: isAdmin(actor) ? undefined : 'OPEN' } });
  if (count === 0) throw conflict(CHANGED_MEANWHILE);
  bus.publish('ticket.deleted', actor, { ticket });
}

export async function listActivity(actor: Actor, id: string, page: number, limit: number) {
  await getTicket(actor, id);
  const where = { ticketId: id };
  const [items, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      include: { actor: { select: { id: true, name: true, role: true } } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      ...paginate(page, limit),
    }),
    prisma.activity.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}
