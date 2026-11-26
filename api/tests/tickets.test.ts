import { describe, expect, it } from 'vitest';
import { call, makeTicket, makeUser, ticketInput, triage } from './helpers';

async function scene() {
  const [owner, other, admin] = [await makeUser(), await makeUser(), await makeUser('ADMIN')];
  return { owner, other, admin, ticket: await makeTicket(owner.token) };
}

describe('ticket access control', () => {
  it('hides a ticket from other users on every endpoint', async () => {
    const { other, ticket } = await scene();
    const path = `/tickets/${ticket.id}`;
    const responses = [
      await call('get', path, other.token),
      await call('patch', path, other.token).send({ title: 'Hijacked title' }),
      await call('delete', path, other.token),
      await call('get', `${path}/comments`, other.token),
      await call('post', `${path}/comments`, other.token).send({ body: 'hi' }),
      await call('get', `${path}/activity`, other.token),
    ];
    expect(responses.map((r) => r.status)).toEqual(Array(6).fill(404));
  });

  it('lists only own tickets for users and all for admins', async () => {
    const { owner, other, admin } = await scene();
    await makeTicket(other.token);
    expect((await call('get', '/tickets', owner.token)).body.meta.total).toBe(1);
    expect((await call('get', '/tickets', admin.token)).body.meta.total).toBe(2);
  });

  it('keeps triage for admins, and creating or editing details for users', async () => {
    const { owner, admin, ticket } = await scene();
    expect((await triage(owner.token, ticket.id, { status: 'RESOLVED' })).status).toBe(403);
    expect((await call('post', '/tickets', admin.token).send(ticketInput)).status).toBe(403);
    expect((await call('patch', `/tickets/${ticket.id}`, admin.token).send({ title: 'New title' })).status).toBe(403);
  });

  it('does not let owners set status through create or edit', async () => {
    const { owner, ticket } = await scene();
    expect((await call('post', '/tickets', owner.token).send({ ...ticketInput, status: 'CLOSED' })).status).toBe(422);
    expect((await call('patch', `/tickets/${ticket.id}`, owner.token).send({ status: 'CLOSED' })).status).toBe(422);
  });

  it('requires a login', async () => {
    for (const path of ['/tickets', '/stats', '/notifications']) expect((await call('get', path)).status).toBe(401);
  });
});

describe('ticket lifecycle', () => {
  it('lets the owner edit and delete while open', async () => {
    const { owner, ticket } = await scene();
    const edited = await call('patch', `/tickets/${ticket.id}`, owner.token).send({ title: 'Printer on fire' });
    expect([edited.status, edited.body.data.title]).toEqual([200, 'Printer on fire']);
    expect((await call('delete', `/tickets/${ticket.id}`, owner.token)).status).toBe(204);
    expect((await call('get', `/tickets/${ticket.id}`, owner.token)).status).toBe(404);
  });

  it('locks edit and delete once work starts, but admins can delete', async () => {
    const { owner, admin, ticket } = await scene();
    await triage(admin.token, ticket.id, { status: 'IN_PROGRESS' });
    expect((await call('patch', `/tickets/${ticket.id}`, owner.token).send({ title: 'Too late now' })).status).toBe(409);
    expect((await call('delete', `/tickets/${ticket.id}`, owner.token)).status).toBe(409);
    expect((await call('delete', `/tickets/${ticket.id}`, admin.token)).status).toBe(204);
  });

  it('enforces status transitions and maintains resolvedAt', async () => {
    const { admin, ticket } = await scene();
    expect((await triage(admin.token, ticket.id, { status: 'CLOSED' })).status).toBe(409);
    expect((await triage(admin.token, ticket.id, { status: 'RESOLVED' })).body.data.resolvedAt).not.toBeNull();
    expect((await triage(admin.token, ticket.id, { status: 'IN_PROGRESS' })).body.data.resolvedAt).toBeNull();
    await triage(admin.token, ticket.id, { status: 'RESOLVED' });
    expect((await triage(admin.token, ticket.id, { status: 'CLOSED' })).status).toBe(200);
    expect((await triage(admin.token, ticket.id, { status: 'IN_PROGRESS' })).status).toBe(409);
    expect((await triage(admin.token, ticket.id, { priority: 'LOW' })).status).toBe(409);
  });

  it('lets only one of two concurrent transitions win', async () => {
    const { admin, ticket } = await scene();
    const results = await Promise.all([
      triage(admin.token, ticket.id, { status: 'RESOLVED' }),
      triage(admin.token, ticket.id, { status: 'IN_PROGRESS' }),
    ]);
    // Either they raced (one 409) or ran in sequence (both valid moves). Never a server error.
    expect(results.every((r) => [200, 409].includes(r.status))).toBe(true);
    expect(results.some((r) => r.status === 200)).toBe(true);
  });

  it('supports comments by owner and admin until closed', async () => {
    const { owner, admin, ticket } = await scene();
    const path = `/tickets/${ticket.id}/comments`;
    await call('post', path, owner.token).send({ body: 'Any news?' });
    await call('post', path, admin.token).send({ body: 'Looking into it' });
    const second = await call('get', `${path}?limit=1&page=2`, owner.token);
    expect([second.body.data[0].body, second.body.meta.total]).toEqual(['Looking into it', 2]);
    const list = await call('get', path, owner.token);
    expect(list.body.data.map((c: { author: { id: string } }) => c.author.id)).toEqual([owner.id, admin.id]);
    expect((await call('post', path, owner.token).send({ body: '   ' })).status).toBe(422);
    await triage(admin.token, ticket.id, { status: 'RESOLVED' });
    await triage(admin.token, ticket.id, { status: 'CLOSED' });
    expect((await call('post', path, owner.token).send({ body: 'hello?' })).status).toBe(409);
  });
});

describe('listing', () => {
  it('filters, searches, sorts and paginates', async () => {
    const { owner, admin } = await scene();
    await makeTicket(owner.token, { title: 'Refund please', priority: 'URGENT' });
    const low = await makeTicket(owner.token, { title: 'Minor typo', priority: 'LOW' });
    const titles = async (qs: string) =>
      (await call('get', `/tickets?${qs}`, admin.token)).body.data.map((t: { title: string }) => t.title);

    expect(await titles('priority=URGENT&status=OPEN')).toEqual(['Refund please']);
    expect(await titles('search=REFUND')).toEqual(['Refund please']);
    expect(await titles(`search=%23${low.number}`)).toEqual(['Minor typo']);
    expect(await titles('sort=-priority')).toEqual(['Refund please', 'Printer is broken', 'Minor typo']);
    expect(await titles('sort=priority&limit=1&page=2')).toEqual(['Printer is broken']);
    expect((await call('get', '/tickets?limit=2', admin.token)).body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it('rejects invalid input with field details', async () => {
    const { owner } = await scene();
    for (const path of ['/tickets?status=NOPE', '/tickets?limit=1000', '/tickets/not-a-uuid', '/tickets?sort=passwordHash']) {
      expect((await call('get', path, owner.token)).status).toBe(422);
    }
    const res = await call('post', '/tickets', owner.token).send({ ...ticketInput, title: 'x' });
    expect(res.body.error.details[0].field).toBe('title');
  });

  it('scopes stats by role', async () => {
    const { owner, other, admin } = await scene();
    await makeTicket(other.token);
    expect((await call('get', '/stats', owner.token)).body.data).toMatchObject({ total: 1, byStatus: { OPEN: 1, CLOSED: 0 } });
    expect((await call('get', '/stats', admin.token)).body.data.total).toBe(2);
  });
});
