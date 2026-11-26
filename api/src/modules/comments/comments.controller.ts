import type { Request, Response } from 'express';
import { actorOf, idParam, pageQuery } from '../../lib/http';
import { createCommentSchema } from './comments.schema';
import * as service from './comments.service';

export async function list(req: Request, res: Response) {
  const { page, limit } = pageQuery.parse(req.query);
  const { items, meta } = await service.listComments(actorOf(req), idParam.parse(req.params).id, page, limit);
  res.json({ data: items, meta });
}

export async function create(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const { body } = createCommentSchema.parse(req.body);
  res.status(201).json({ data: await service.addComment(actorOf(req), id, body) });
}
