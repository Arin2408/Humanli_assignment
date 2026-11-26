import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { unauthorized } from './errors';

export const signToken = (userId: string) =>
  jwt.sign({}, env.JWT_SECRET, { subject: userId, algorithm: 'HS256', expiresIn: env.JWT_EXPIRES_IN_SECONDS });

/** Returns the user id, or throws 401. */
export function verifyToken(token: string): string {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return z.uuid().parse(typeof payload === 'string' ? undefined : payload.sub);
  } catch {
    throw unauthorized('Invalid or expired token');
  }
}
