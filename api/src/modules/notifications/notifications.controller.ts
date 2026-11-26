import type { Request, Response } from 'express';
import { actorOf, idParam, pageQuery } from '../../lib/http';
import * as service from './notifications.service';

export async function list(req: Request, res: Response) {
  const { page, limit } = pageQuery.parse(req.query);
  const { items, meta } = await service.listNotifications(actorOf(req), page, limit);
  res.json({ data: items, meta });
}

export async function markRead(req: Request, res: Response) {
  res.json({ data: await service.markRead(actorOf(req), idParam.parse(req.params).id) });
}
