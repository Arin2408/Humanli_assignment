import { describe, expect, it } from 'vitest';
import { bus } from '../src/events/bus';
import { prisma } from '../src/lib/prisma';
import { call, makeUser } from './helpers';

const setRole = (token: string, id: string, role: string) => call('patch', `/users/${id}/role`, token).send({ role });

describe('user management', () => {
  it('is closed to users and guests', async () => {
    const [user, other] = [await makeUser(), await makeUser()];
    expect((await call('get', '/users')).status).toBe(401);
    expect((await call('get', '/users', user.token)).status).toBe(403);
    expect((await setRole(user.token, user.id, 'ADMIN')).status).toBe(403);
    expect((await setRole(user.token, other.id, 'ADMIN')).status).toBe(403);
  });

  it('lists, filters and searches without exposing hashes', async () => {
    const [admin, user] = [await makeUser('ADMIN'), await makeUser()];
    const all = await call('get', '/users', admin.token);
    expect(all.body.meta.total).toBe(2);
    expect(JSON.stringify(all.body)).not.toContain('passwordHash');
    expect((await call('get', '/users?role=ADMIN', admin.token)).body.data.map((u: { id: string }) => u.id)).toEqual([admin.id]);
    expect((await call('get', `/users?search=${user.email}`, admin.token)).body.data[0].id).toBe(user.id);
  });

  it('changes a role at once, logs it and notifies the person', async () => {
    const [admin, user] = [await makeUser('ADMIN'), await makeUser()];
    expect((await setRole(admin.token, user.id, 'ADMIN')).body.data.role).toBe('ADMIN');
    expect((await call('get', '/users', user.token)).status).toBe(200);
    await bus.drain();
    expect(await prisma.activity.findFirst({ where: { type: 'ROLE_CHANGED' } })).toMatchObject({
      actorId: admin.id,
      ticketId: null,
      metadata: { userId: user.id, from: 'USER', to: 'ADMIN' },
    });
    expect(await prisma.notification.count({ where: { userId: user.id } })).toBe(1);
  });

  it('ignores no-op changes and rejects bad input', async () => {
    const [admin, user] = [await makeUser('ADMIN'), await makeUser()];
    expect((await setRole(admin.token, user.id, 'USER')).status).toBe(200);
    await bus.drain();
    expect(await prisma.activity.count()).toBe(0);
    expect((await setRole(admin.token, user.id, 'ROOT')).status).toBe(422);
    expect((await setRole(admin.token, '00000000-0000-4000-8000-000000000000', 'ADMIN')).status).toBe(404);
  });

  it('never leaves the system without an admin', async () => {
    const [a, b] = [await makeUser('ADMIN'), await makeUser('ADMIN')];
    expect((await setRole(a.token, a.id, 'USER')).status).toBe(409);
    const results = await Promise.all([setRole(a.token, b.id, 'USER'), setRole(b.token, a.id, 'USER')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 403]);
    expect(await prisma.user.count({ where: { role: 'ADMIN' } })).toBe(1);
  });
});
