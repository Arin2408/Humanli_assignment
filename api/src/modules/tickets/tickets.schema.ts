import { Category, Priority, Status } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../lib/http';

const fields = z.strictObject({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(Category),
  priority: z.enum(Priority),
});

const notEmpty = (value: object) => Object.keys(value).length > 0;

export const createTicketSchema = fields.partial({ priority: true });
export const updateTicketSchema = fields.partial().refine(notEmpty, 'Provide at least one field to update');
export const triageSchema = z
  .strictObject({ status: z.enum(Status), priority: z.enum(Priority) })
  .partial()
  .refine(notEmpty, 'Provide a status or priority');

export const listTicketsQuery = pageQuery.extend({
  status: z.enum(Status).optional(),
  priority: z.enum(Priority).optional(),
  category: z.enum(Category).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z
    .enum(['createdAt', '-createdAt', 'updatedAt', '-updatedAt', 'priority', '-priority', 'status', '-status'])
    .default('-createdAt'),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type TriageInput = z.infer<typeof triageSchema>;
export type ListTicketsQuery = z.infer<typeof listTicketsQuery>;
