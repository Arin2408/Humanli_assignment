import { Router } from 'express';
import { requireRole } from '../../middleware/authenticate';
import * as comments from '../comments/comments.controller';
import * as controller from './tickets.controller';

export const ticketRoutes = Router();

ticketRoutes.route('/').get(controller.list).post(requireRole('USER'), controller.create);
ticketRoutes.route('/:id').get(controller.get).patch(requireRole('USER'), controller.update).delete(controller.remove);
ticketRoutes.patch('/:id/triage', requireRole('ADMIN'), controller.triage);
ticketRoutes.get('/:id/activity', controller.activity);
ticketRoutes.route('/:id/comments').get(comments.list).post(comments.create);
