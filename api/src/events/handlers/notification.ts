import { prisma } from '../../lib/prisma';
import { bus } from '../bus';

const label = 'notification';

async function notify(userIds: string[], actorId: string, ticketId: string | null, message: string) {
  // Nobody is notified about their own action.
  const recipients = userIds.filter((id) => id !== actorId);
  if (recipients.length === 0) return;
  await prisma.notification.createMany({ data: recipients.map((userId) => ({ userId, ticketId, message })) });
}

async function adminIds() {
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
  return admins.map((admin) => admin.id);
}

export function registerNotificationHandlers() {
  bus.on('ticket.created', label, async ({ ticket, actor }) =>
    notify(await adminIds(), actor.id, ticket.id, `New ticket: ${ticket.title}`),
  );
  bus.on('ticket.status_changed', label, async ({ ticket, actor, to }) =>
    notify([ticket.creatorId], actor.id, ticket.id, `"${ticket.title}" is now ${to.toLowerCase().replace('_', ' ')}`),
  );
  bus.on('user.role_changed', label, async ({ user, actor, to }) =>
    notify([user.id], actor.id, null, `${actor.name} changed your role to ${to.toLowerCase()}`),
  );
  bus.on('comment.added', label, async ({ ticket, actor }) => {
    const recipients = actor.role === 'ADMIN' ? [ticket.creatorId] : await adminIds();
    await notify(recipients, actor.id, ticket.id, `${actor.name} commented on "${ticket.title}"`);
  });
}
