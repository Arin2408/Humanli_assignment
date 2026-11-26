import { describe, expect, it, vi } from 'vitest';
import { bus } from '../src/events/bus';
import { prisma } from '../src/lib/prisma';
import { call, makeTicket, makeUser, triage } from './helpers';

async function scene() {
  const [owner, admin] = [await makeUser(), await makeUser('ADMIN')];
  return { owner, admin, ticket: await makeTicket(owner.token) };
}

async function activityTypes() {
  await bus.drain();
  const rows = await prisma.activity.findMany({ orderBy: { createdAt: 'asc' } });
  return rows.map((row) => row.type);
}

async function messages(userId: string) {
  await bus.drain();
  const rows = await prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  return rows.map((row) => row.message);
}

describe('events', () => {
  it('logs every kind of activity', async () => {
    const { owner, admin, ticket } = await scene();
    await call('patch', `/tickets/${ticket.id}`, owner.token).send({ title: 'A better title' });
    await call('post', `/tickets/${ticket.id}/comments`, owner.token).send({ body: 'Hello' });
    await triage(admin.token, ticket.id, { status: 'RESOLVED' });
    expect((await activityTypes()).sort()).toEqual(
      ['COMMENT_ADDED', 'STATUS_CHANGED', 'TICKET_CREATED', 'TICKET_RESOLVED', 'TICKET_UPDATED'],
    );
    const updated = await prisma.activity.findFirstOrThrow({ where: { type: 'TICKET_UPDATED' } });
    expect(updated.metadata).toEqual({ changes: { title: { from: 'Printer is broken', to: 'A better title' } } });
    const page = await call('get', `/tickets/${ticket.id}/activity?limit=2&page=3`, owner.token);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toEqual({ page: 3, limit: 2, total: 5, totalPages: 3 });
  });

  it('does not emit for no-op updates', async () => {
    const { owner, admin, ticket } = await scene();
    await call('patch', `/tickets/${ticket.id}`, owner.token).send({ title: 'Printer is broken' });
    await triage(admin.token, ticket.id, { status: 'OPEN', priority: 'MEDIUM' });
    expect(await activityTypes()).toEqual(['TICKET_CREATED']);
  });

  it('keeps the audit trail after deletion', async () => {
    const { owner, ticket } = await scene();
    await bus.drain();
    await call('delete', `/tickets/${ticket.id}`, owner.token);
    expect(await activityTypes()).toEqual(['TICKET_CREATED', 'TICKET_DELETED']);
    const row = await prisma.activity.findFirstOrThrow({ where: { type: 'TICKET_DELETED' } });
    expect(row).toMatchObject({ ticketId: null, metadata: { ticketId: ticket.id, number: ticket.number } });
  });

  it('notifies the other party, never the actor', async () => {
    const { owner, admin, ticket } = await scene();
    await call('post', `/tickets/${ticket.id}/comments`, owner.token).send({ body: 'Hello' });
    await call('post', `/tickets/${ticket.id}/comments`, admin.token).send({ body: 'Hi' });
    await triage(admin.token, ticket.id, { status: 'IN_PROGRESS' });
    expect((await messages(admin.id)).sort()).toEqual(
      ['New ticket: Printer is broken', `${owner.name} commented on "Printer is broken"`].sort(),
    );
    expect((await messages(owner.id)).sort()).toEqual(
      [`${admin.name} commented on "Printer is broken"`, '"Printer is broken" is now in progress'].sort(),
    );
  });

  it('marks only own notifications as read', async () => {
    const { owner, admin } = await scene();
    await bus.drain();
    const list = await call('get', '/notifications', admin.token);
    expect(list.body.meta.unread).toBe(1);
    const path = `/notifications/${list.body.data[0].id}/read`;
    expect((await call('patch', path, owner.token)).status).toBe(404);
    expect((await call('patch', path, admin.token)).status).toBe(200);
    expect((await call('get', '/notifications', admin.token)).body.meta.unread).toBe(0);
  });

  it('isolates a failing handler', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    bus.on('ticket.created', 'broken', async () => {
      throw new Error('boom');
    });
    await scene();
    expect(await activityTypes()).toEqual(['TICKET_CREATED']);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
