import { Category, Priority, Status } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import type { Actor } from '../../lib/types';
import { isAdmin } from '../tickets/tickets.policy';

function fill<T extends string>(keys: T[], rows: { key: T; count: number }[]) {
  const result = Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>;
  for (const row of rows) result[row.key] = row.count;
  return result;
}

export async function getStats(actor: Actor) {
  const where = isAdmin(actor) ? {} : { creatorId: actor.id };
  const [statuses, priorities, categories] = await Promise.all([
    prisma.ticket.groupBy({ by: ['status'], where, _count: true }),
    prisma.ticket.groupBy({ by: ['priority'], where, _count: true }),
    prisma.ticket.groupBy({ by: ['category'], where, _count: true }),
  ]);
  return {
    total: statuses.reduce((sum, row) => sum + row._count, 0),
    byStatus: fill(Object.values(Status), statuses.map((r) => ({ key: r.status, count: r._count }))),
    byPriority: fill(Object.values(Priority), priorities.map((r) => ({ key: r.priority, count: r._count }))),
    byCategory: fill(Object.values(Category), categories.map((r) => ({ key: r.category, count: r._count }))),
  };
}
