import type { Request } from 'express';
import { z } from 'zod';
import type { Actor } from './types';
import { unauthorized } from './errors';

export function actorOf(req: Request): Actor {
  if (!req.user) throw unauthorized();
  return req.user;
}

export const idParam = z.object({ id: z.uuid() });

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const paginate = (page: number, limit: number) => ({ skip: (page - 1) * limit, take: limit });

export const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
