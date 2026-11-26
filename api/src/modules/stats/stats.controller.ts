import type { Request, Response } from 'express';
import { actorOf } from '../../lib/http';
import { getStats } from './stats.service';

export async function stats(req: Request, res: Response) {
  res.json({ data: await getStats(actorOf(req)) });
}
