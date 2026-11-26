import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { call, makeUser } from './helpers';

const account = { name: 'Asha', email: 'Asha@Test.dev', password: 'password123' };

describe('auth', () => {
  it('registers, hashes the password and never returns it', async () => {
    const res = await call('post', '/auth/register').send(account);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email: 'asha@test.dev', role: 'USER' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    const row = await prisma.user.findUniqueOrThrow({ where: { email: 'asha@test.dev' } });
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('rejects an attempt to register as admin', async () => {
    const res = await call('post', '/auth/register').send({ ...account, role: 'ADMIN' });
    expect(res.status).toBe(422);
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejects duplicate emails regardless of case', async () => {
    await call('post', '/auth/register').send(account);
    expect((await call('post', '/auth/register').send({ ...account, email: 'ASHA@test.dev' })).status).toBe(409);
  });

  it('logs in and reads the current user', async () => {
    await call('post', '/auth/register').send(account);
    const res = await call('post', '/auth/login').send({ email: account.email, password: account.password });
    expect(res.status).toBe(200);
    expect((await call('get', '/auth/me', res.body.data.token)).body.data.email).toBe('asha@test.dev');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await call('post', '/auth/register').send(account);
    const wrong = await call('post', '/auth/login').send({ email: account.email, password: 'nope-nope' });
    const unknown = await call('post', '/auth/login').send({ email: 'x@test.dev', password: 'nope-nope' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('rejects missing, forged, unsigned and expired tokens', async () => {
    const { id } = await makeUser();
    const secret = process.env.JWT_SECRET!;
    const bad = [
      undefined,
      'garbage',
      jwt.sign({}, 'some-other-secret', { subject: id }),
      jwt.sign({}, '', { subject: id, algorithm: 'none' }),
      jwt.sign({}, secret, { subject: id, expiresIn: -1 }),
    ];
    for (const token of bad) expect((await call('get', '/auth/me', token)).status).toBe(401);
  });

  it('applies a role change to existing tokens immediately', async () => {
    const admin = await makeUser('ADMIN');
    const owner = await makeUser();
    const { body } = await call('post', '/tickets', owner.token).send({ title: 'Some title', description: 'Some description', category: 'GENERAL' });
    await prisma.user.update({ where: { id: admin.id }, data: { role: 'USER' } });
    expect((await call('get', `/tickets/${body.data.id}`, admin.token)).status).toBe(404);
  });

  it('returns structured errors for bad JSON and unknown routes', async () => {
    const bad = await call('post', '/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect([bad.status, bad.body.error.code]).toEqual([400, 'BAD_REQUEST']);
    expect((await call('get', '/nope')).status).toBe(404);
  });
});
