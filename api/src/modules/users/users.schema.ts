import { Role } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../lib/http';

export const listUsersQuery = pageQuery.extend({
  role: z.enum(Role).optional(),
  search: z.string().trim().max(100).optional(),
});

export const changeRoleSchema = z.strictObject({ role: z.enum(Role) });

export type ListUsersQuery = z.infer<typeof listUsersQuery>;
