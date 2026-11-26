import { Router } from 'express';
import * as controller from './notifications.controller';

export const notificationRoutes = Router();

notificationRoutes.get('/', controller.list);
notificationRoutes.patch('/:id/read', controller.markRead);
