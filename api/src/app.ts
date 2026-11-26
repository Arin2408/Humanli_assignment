import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import cors from 'cors';
import express, { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import { env } from './config/env';
import { registerEventHandlers } from './events';
import { prisma } from './lib/prisma';
import { authenticate } from './middleware/authenticate';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './modules/auth/auth.routes';
import { notificationRoutes } from './modules/notifications/notifications.routes';
import { stats } from './modules/stats/stats.controller';
import { userRoutes } from './modules/users/users.routes';
import { ticketRoutes } from './modules/tickets/tickets.routes';

export function createApp() {
  registerEventHandlers();
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json({ limit: '50kb' }));

  const openapi = parse(readFileSync(join(__dirname, '..', 'openapi.yaml'), 'utf8'));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));

  const v1 = Router();
  v1.get('/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ data: { status: 'ok' } });
  });
  v1.use('/auth', authRoutes);
  v1.use('/tickets', authenticate, ticketRoutes);
  v1.use('/notifications', authenticate, notificationRoutes);
  v1.use('/users', authenticate, userRoutes);
  v1.get('/stats', authenticate, stats);
  app.use('/api/v1', v1);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

// Vercel uses this file as the function entry and serves its default export.
// Locally, src/server.ts calls createApp() and listens on a port instead.
export default createApp();
