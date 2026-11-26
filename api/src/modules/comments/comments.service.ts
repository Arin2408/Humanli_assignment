import { bus } from '../../events/bus';
import { conflict } from '../../lib/errors';
import { pageMeta, paginate } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { Actor } from '../../lib/types';
import { getTicket } from '../tickets/tickets.service';

const withAuthor = { author: { select: { id: true, name: true, role: true } } };

export async function listComments(actor: Actor, ticketId: string, page: number, limit: number) {
  await getTicket(actor, ticketId);
  const where = { ticketId };
  const [items, total] = await prisma.$transaction([
    prisma.comment.findMany({ where, include: withAuthor, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], ...paginate(page, limit) }),
    prisma.comment.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function addComment(actor: Actor, ticketId: string, body: string) {
  const ticket = await getTicket(actor, ticketId);
  if (ticket.status === 'CLOSED') throw conflict('Closed tickets cannot be commented on');
  const comment = await prisma.comment.create({ data: { body, ticketId, authorId: actor.id }, include: withAuthor });
  bus.publish('comment.added', actor, { ticket, commentId: comment.id });
  return comment;
}
