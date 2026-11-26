import type { Prisma, Role } from '@prisma/client';
import { bus } from '../../events/bus';
import { conflict, forbidden, notFound } from '../../lib/errors';
import { pageMeta, paginate } from '../../lib/http';
import { prisma } from '../../lib/prisma';
import type { Actor } from '../../lib/types';
import type { ListUsersQuery } from './users.schema';

// An explicit list, so the password hash can never leak.
const publicFields = { id: true, name: true, email: true, role: true, createdAt: true } satisfies Prisma.UserSelect;

export async function listUsers({ page, limit, role, search }: ListUsersQuery) {
  const where: Prisma.UserWhereInput = { role };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: { ...publicFields, _count: { select: { tickets: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...paginate(page, limit),
    }),
    prisma.user.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function changeRole(actor: Actor, id: string, role: Role) {
  if (id === actor.id) throw conflict('You cannot change your own role');

  const { user, from } = await prisma.$transaction(async (tx) => {
    // Locking the admin rows serialises role changes. Without it, two admins could demote
    // each other at the same moment and leave the system with no admin.
    const admins = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "User" WHERE role = 'ADMIN' ORDER BY id FOR UPDATE`;
    if (!admins.some((admin) => admin.id === actor.id)) throw forbidden();

    const before = await tx.user.findUnique({ where: { id }, select: publicFields });
    if (!before) throw notFound('User');
    if (before.role === role) return { user: before, from: role };
    return { user: await tx.user.update({ where: { id }, data: { role }, select: publicFields }), from: before.role };
  });

  if (from !== role) bus.publish('user.role_changed', actor, { user: { id, name: user.name }, from, to: role });
  return user;
}
