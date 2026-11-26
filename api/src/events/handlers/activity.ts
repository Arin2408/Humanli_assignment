import type { ActivityType, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { bus } from '../bus';
import type { EventPayload, TicketEventName } from '../types';

export function registerActivityHandlers() {
  function record<K extends TicketEventName>(
    name: K,
    type: ActivityType,
    metadata: (event: EventPayload<K>) => Prisma.InputJsonObject = () => ({}),
  ) {
    bus.on(name, 'activity', async (event) => {
      await prisma.activity.create({
        data: {
          type,
          actorId: event.actor.id,
          // A deleted ticket has no row left to reference.
          ticketId: name === 'ticket.deleted' ? null : event.ticket.id,
          createdAt: event.occurredAt,
          metadata: metadata(event),
        },
      });
    });
  }

  record('ticket.created', 'TICKET_CREATED');
  record('ticket.updated', 'TICKET_UPDATED', (e) => ({ changes: e.changes }));
  record('ticket.status_changed', 'STATUS_CHANGED', (e) => ({ from: e.from, to: e.to }));
  record('ticket.resolved', 'TICKET_RESOLVED');
  record('ticket.deleted', 'TICKET_DELETED', (e) => ({ ticketId: e.ticket.id, number: e.ticket.number, title: e.ticket.title }));
  record('comment.added', 'COMMENT_ADDED', (e) => ({ commentId: e.commentId }));

  bus.on('user.role_changed', 'activity', async ({ user, from, to, actor, occurredAt }) => {
    await prisma.activity.create({
      data: { type: 'ROLE_CHANGED', actorId: actor.id, createdAt: occurredAt, metadata: { userId: user.id, from, to } },
    });
  });
}
