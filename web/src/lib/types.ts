export const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const
export const CATEGORIES = ['TECHNICAL', 'BILLING', 'ACCOUNT', 'GENERAL'] as const

export type Status = (typeof STATUSES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type Category = (typeof CATEGORIES)[number]

export interface User { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }

export interface Account extends User { createdAt: string; _count: { tickets: number } }

export interface Ticket {
  id: string
  number: number
  title: string
  description: string
  category: Category
  priority: Priority
  status: Status
  creatorId: string
  creator: { id: string; name: string; email: string }
  createdAt: string
  updatedAt: string
  _count?: { comments: number }
}

export interface Comment {
  id: string
  body: string
  createdAt: string
  author: { id: string; name: string; role: User['role'] }
}

export interface Activity {
  id: string
  type: 'TICKET_CREATED' | 'TICKET_UPDATED' | 'STATUS_CHANGED' | 'TICKET_RESOLVED' | 'TICKET_DELETED' | 'COMMENT_ADDED'
  metadata: { from?: Status; to?: Status; changes?: Record<string, { from: string; to: string }> }
  createdAt: string
  actor: { name: string }
}

export interface Notification { id: string; message: string; ticketId: string | null; readAt: string | null; createdAt: string }

export interface Stats {
  total: number
  byStatus: Record<Status, number>
  byPriority: Record<Priority, number>
  byCategory: Record<Category, number>
}

export interface PageMeta { page: number; limit: number; total: number; totalPages: number; unread?: number }

/** Mirrors the API's transition rules so the UI only offers valid moves. The API still enforces them. */
export const NEXT_STATUSES: Record<Status, Status[]> = {
  OPEN: ['IN_PROGRESS', 'RESOLVED'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
}
