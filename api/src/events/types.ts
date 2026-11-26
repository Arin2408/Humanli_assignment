import type { Priority, Role, Status, Category } from '@prisma/client';
import type { Actor } from '../lib/types';

export interface TicketSnapshot {
  id: string;
  number: number;
  title: string;
  status: Status;
  priority: Priority;
  category: Category;
  creatorId: string;
}

export type Changes = Record<string, { from: string; to: string }>;

export interface EventMap {
  'ticket.created': { ticket: TicketSnapshot };
  'ticket.updated': { ticket: TicketSnapshot; changes: Changes };
  'ticket.status_changed': { ticket: TicketSnapshot; from: Status; to: Status };
  'ticket.resolved': { ticket: TicketSnapshot };
  'ticket.deleted': { ticket: TicketSnapshot };
  'user.role_changed': { user: { id: string; name: string }; from: Role; to: Role };
  'comment.added': { ticket: TicketSnapshot; commentId: string };
}

export type EventName = keyof EventMap;
export type TicketEventName = Exclude<EventName, 'user.role_changed'>;
export type EventPayload<K extends EventName> = EventMap[K] & { actor: Actor; occurredAt: Date };
export type Handler<K extends EventName> = (event: EventPayload<K>) => Promise<void>;
