import rateLimit from 'express-rate-limit';
import { AppError } from '../lib/errors';

/** Slows down password guessing on the public auth endpoints. */
export const authRateLimit = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, 'RATE_LIMITED', 'Too many attempts, try again later')),
  });
