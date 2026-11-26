import type { Request, Response } from 'express';
import { actorOf, idParam } from '../../lib/http';
import { changeRoleSchema, listUsersQuery } from './users.schema';
import * as service from './users.service';

export async function list(req: Request, res: Response) {
  const { items, meta } = await service.listUsers(listUsersQuery.parse(req.query));
  res.json({ data: items, meta });
}

export async function changeRole(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const { role } = changeRoleSchema.parse(req.body);
  res.json({ data: await service.changeRole(actorOf(req), id, role) });
}
