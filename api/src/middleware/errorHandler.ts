import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, notFound } from '../lib/errors';

export const notFoundHandler = () => {
  throw notFound('Route');
};

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    return new AppError(422, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
  const type = (err as { type?: string } | null)?.type;
  if (type === 'entity.parse.failed') return new AppError(400, 'BAD_REQUEST', 'Malformed JSON body');
  if (type === 'entity.too.large') return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
}

// Express identifies error middleware by its four parameters.
export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  const appError = toAppError(err);
  if (appError.status >= 500) console.error(err);
  res.status(appError.status).json({
    error: { code: appError.code, message: appError.message, details: appError.details },
  });
}
