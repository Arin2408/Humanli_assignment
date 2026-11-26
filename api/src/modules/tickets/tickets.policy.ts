import type { Status, Ticket } from '@prisma/client';
import type { Actor } from '../../lib/types';

export const isAdmin = (actor: Actor) => actor.role === 'ADMIN';

export const canView = (actor: Actor, ticket: Pick<Ticket, 'creatorId'>) =>
  isAdmin(actor) || ticket.creatorId === actor.id;

const transitions: Record<Status, readonly Status[]> = {
  OPEN: ['IN_PROGRESS', 'RESOLVED'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
};

export const canMove = (from: Status, to: Status) => transitions[from].includes(to);
