import type { Role } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { signToken } from '../src/lib/token';

export const app = createApp();

type Method = 'get' | 'post' | 'patch' | 'delete';

export function call(method: Method, path: string, token?: string) {
  const req = request(app)[method](`/api/v1${path}`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

let counter = 0;
export async function makeUser(role: Role = 'USER') {
  counter += 1;
  const user = await prisma.user.create({
    data: { name: `Person ${counter}`, email: `person${counter}@test.dev`, passwordHash: 'unused', role },
  });
  return { ...user, token: signToken(user.id) };
}

export const ticketInput = { title: 'Printer is broken', description: 'It prints blank pages only.', category: 'TECHNICAL' };

export async function makeTicket(token: string, overrides: object = {}) {
  const res = await call('post', '/tickets', token).send({ ...ticketInput, ...overrides });
  if (res.status !== 201) throw new Error(JSON.stringify(res.body));
  return res.body.data as { id: string; number: number };
}

export const triage = (token: string, id: string, body: object) => call('patch', `/tickets/${id}/triage`, token).send(body);
