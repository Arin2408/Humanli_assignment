# Mini Helpdesk: build plan

Source: `Assignment.pdf`, visible content only. Deadline: **27 Nov 2026**.

## 1. Required scope

| Area | Requirement |
|---|---|
| Stack | Node + Express (JS/TS), MongoDB or PostgreSQL, React or Next.js |
| Auth | Register, log in, JWT, roles `user` / `admin`, role-restricted features |
| User | Create, view, edit, delete and track own tickets; comment on them |
| Admin | View all tickets, filter by status and priority, change status and priority, see details and comments, reply to any ticket |
| Events | Ticket created, updated, status changed, resolved; comment added. Each drives actions (activity log, notifications) |
| Quality | REST design, layered code, validation, error handling, access control |
| Submit | GitHub repo, README, API docs or Postman, DB design explanation, live link |

Optional in the brief: search/pagination, sorting, stats dashboard, email, tests, Docker.
The brief lists the frontend both in the stack and as a bonus; treat it as required.

## 2. Stack

- **API:** Node 20, Express, TypeScript, Zod, Prisma
- **DB:** PostgreSQL (the data is relational: users, tickets, comments)
- **Web:** React + Vite + TypeScript, React Router, TanStack Query, Tailwind
- **Tests:** Vitest + Supertest against a real test database
- **Docs:** OpenAPI served at `/api/docs`, plus a Postman collection
- **Hosting (proposed):** web on Vercel, API on Render, DB on Neon

## 3. Structure

    api/src/
      modules/{auth,tickets,comments,notifications,stats}/
        *.routes.ts  *.controller.ts  *.service.ts  *.schema.ts
      events/       bus, event types, handlers (activity, notification, email)
      middleware/   authenticate, requireRole, validate, errorHandler, rateLimit
      config/  lib/  app.ts  server.ts
    api/prisma/     schema, migrations, seed
    web/src/        pages, components, api client, auth context
    docs/           DATABASE.md, postman collection

Routes -> controller (HTTP only) -> service (rules and authorization) -> Prisma.

## 4. Database

- **User:** id, name, email (unique), passwordHash, role, createdAt
- **Ticket:** id, number, title, description, category, priority, status, creatorId, resolvedAt, createdAt, updatedAt
- **Comment:** id, ticketId, authorId, body, createdAt
- **Activity:** id, ticketId (nullable), actorId, type, metadata JSON (old/new values), createdAt
- **Notification:** id, userId, ticketId (nullable), message, readAt, createdAt

Enums: category `TECHNICAL BILLING ACCOUNT GENERAL`; priority `LOW MEDIUM HIGH URGENT`;
status `OPEN IN_PROGRESS RESOLVED CLOSED`.
Indexes: Ticket(creatorId, createdAt), Ticket(status, priority), Comment(ticketId, createdAt),
Activity(ticketId, createdAt), Notification(userId, readAt).
Deleting a ticket cascades to comments; activity is kept with ticketId set null.

## 5. API (`/api/v1`)

| Method and path | Access |
|---|---|
| POST `/auth/register`, POST `/auth/login` | public |
| GET `/auth/me` | signed in |
| POST `/tickets` | user |
| GET `/tickets?status&priority&category&search&sort&page&limit` | own; admin sees all |
| GET `/tickets/:id` | owner, admin |
| PATCH `/tickets/:id` (title, description, category, priority) | owner while OPEN |
| PATCH `/tickets/:id/triage` (status, priority) | admin |
| DELETE `/tickets/:id` | owner while OPEN; admin |
| GET, POST `/tickets/:id/comments` | owner, admin |
| GET `/tickets/:id/activity` | owner, admin |
| GET `/notifications`, PATCH `/notifications/:id/read` | own |
| GET `/stats` | own; admin sees all |
| GET `/health` | public |

Errors: `{ error: { code, message, details? } }` with 400/401/403/404/409/422/429/500.

## 6. Rules to defend in the interview

- "Where appropriate" = owners edit/delete only while `OPEN`, so history is not rewritten after work starts.
- Status moves: OPEN -> IN_PROGRESS or RESOLVED; IN_PROGRESS -> RESOLVED; RESOLVED -> CLOSED or IN_PROGRESS (reopen); CLOSED is final. Invalid moves return 409.
- Commenting is blocked on CLOSED tickets.
- Another user's ticket returns 404, so ids cannot be probed.
- Registration always creates `user`; admins come from the seed script only.

## 7. Events

Services publish typed events after the write commits; handlers subscribe independently.

| Event | Actions |
|---|---|
| ticket.created | activity; notify admins |
| ticket.updated | activity with changed fields |
| ticket.status_changed | activity (old -> new); notify owner |
| ticket.resolved | activity; email owner |
| ticket.deleted | activity |
| comment.added | activity; notify the other party |

In-process EventEmitter with per-handler error isolation. Known limit: events can be lost if
the process dies mid-handling; a transactional outbox or queue is the production upgrade.

## 8. Security

bcrypt hashes; 1h JWT, secret validated at boot; role re-read from DB per request; Zod on
every body/query/param; helmet, CORS allowlist, auth rate limit, body size limit; no hashes
or stack traces in responses. Web sends the JWT as a Bearer header; no refresh tokens (documented).

## 9. Build order

1. Scaffold, config, Prisma schema, migration, seed, Docker Compose
2. Auth, middleware, error handling + tests
3. Tickets, comments, permission rules + tests
4. Events, activity, notifications + tests
5. Search, pagination, sort, stats
6. React UI: auth, ticket list, ticket detail, create/edit, admin queue, dashboard
7. OpenAPI, Postman, README, DATABASE.md
8. Deploy, smoke test the live link, push the repo

If time is short, cut in this order: email, stats charts, Docker. Keep tests and docs, which are graded.

## 10. Done when

A fresh clone runs from the README; tests pass; a user cannot reach another user's ticket
or any admin action; every event writes its action; the live link works for both demo accounts.
