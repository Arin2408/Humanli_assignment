import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { forbidden, unauthorized } from '../lib/errors';
import { verifyToken } from '../lib/token';
import '../lib/types';

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  // The role is read from the database, not the token, so a demotion applies immediately.
  const user = await prisma.user.findUnique({
    where: { id: verifyToken(token) },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) throw unauthorized('Invalid or expired token');
  req.user = user;
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
