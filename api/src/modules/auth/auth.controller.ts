import type { Request, Response } from 'express';
import { actorOf } from '../../lib/http';
import { loginSchema, registerSchema } from './auth.schema';
import * as service from './auth.service';

export async function register(req: Request, res: Response) {
  res.status(201).json({ data: await service.register(registerSchema.parse(req.body)) });
}

export async function login(req: Request, res: Response) {
  res.json({ data: await service.login(loginSchema.parse(req.body)) });
}

export function me(req: Request, res: Response) {
  res.json({ data: actorOf(req) });
}
