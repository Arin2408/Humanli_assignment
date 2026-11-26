import type { Request, Response } from 'express';
import { actorOf, idParam, pageQuery } from '../../lib/http';
import { createTicketSchema, listTicketsQuery, triageSchema, updateTicketSchema } from './tickets.schema';
import * as service from './tickets.service';

export async function list(req: Request, res: Response) {
  const { items, meta } = await service.listTickets(actorOf(req), listTicketsQuery.parse(req.query));
  res.json({ data: items, meta });
}

export async function create(req: Request, res: Response) {
  const ticket = await service.createTicket(actorOf(req), createTicketSchema.parse(req.body));
  res.status(201).location(`${req.baseUrl}/${ticket.id}`).json({ data: ticket });
}

export async function get(req: Request, res: Response) {
  res.json({ data: await service.getTicket(actorOf(req), idParam.parse(req.params).id) });
}

export async function update(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  res.json({ data: await service.updateTicket(actorOf(req), id, updateTicketSchema.parse(req.body)) });
}

export async function triage(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  res.json({ data: await service.triageTicket(actorOf(req), id, triageSchema.parse(req.body)) });
}

export async function remove(req: Request, res: Response) {
  await service.deleteTicket(actorOf(req), idParam.parse(req.params).id);
  res.status(204).end();
}

export async function activity(req: Request, res: Response) {
  const { page, limit } = pageQuery.parse(req.query);
  const { items, meta } = await service.listActivity(actorOf(req), idParam.parse(req.params).id, page, limit);
  res.json({ data: items, meta });
}
