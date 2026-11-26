import { Router } from 'express';
import { requireRole } from '../../middleware/authenticate';
import * as controller from './users.controller';

export const userRoutes = Router();

userRoutes.use(requireRole('ADMIN'));
userRoutes.get('/', controller.list);
userRoutes.patch('/:id/role', controller.changeRole);
