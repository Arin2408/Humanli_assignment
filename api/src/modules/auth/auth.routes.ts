import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authRateLimit } from '../../middleware/rateLimit';
import { env } from '../../config/env';
import * as controller from './auth.controller';

export const authRoutes = Router();

const limiter = env.NODE_ENV === 'test' ? [] : [authRateLimit()];
authRoutes.post('/register', ...limiter, controller.register);
authRoutes.post('/login', ...limiter, controller.login);
authRoutes.get('/me', authenticate, controller.me);
