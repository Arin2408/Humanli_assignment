import { notFound } from '../../lib/errors';
import { pageMeta, paginate } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { Actor } from '../../lib/types';

export async function listNotifications(actor: Actor, page: number, limit: number) {
  const where = { userId: actor.id };
  const [items, total, unread] = await prisma.$transaction([
    prisma.notification.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], ...paginate(page, limit) }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { ...where, readAt: null } }),
  ]);
  return { items, meta: { ...pageMeta(page, limit, total), unread } };
}

export async function markRead(actor: Actor, id: string) {
  const notification = await prisma.notification.findFirst({ where: { id, userId: actor.id } });
  if (!notification) throw notFound('Notification');
  if (notification.readAt) return notification;
  return prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}
