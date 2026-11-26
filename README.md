# Mini Helpdesk

A support ticket management system. Users raise tickets and track them; admins manage and resolve them.

**Live app:** https://humanli-helpdesk-web.vercel.app
**API:** https://humanli-assignment.vercel.app/api/v1 · **API docs:** https://humanli-assignment.vercel.app/api/docs

## Features

- Register and log in with JWT; roles `USER` and `ADMIN`
- Users create, edit, delete, track and comment on their own tickets
- Admins view all tickets, filter them, change status and priority, reply, and assign roles
- Events create an activity log, in-app notifications and an email when a ticket is resolved
- Search, filters, sorting, pagination and a statistics dashboard
- API tests, OpenAPI docs, Postman collection and Docker support

## Tech stack

**Backend:** Node.js, Express, TypeScript, PostgreSQL, Prisma, Zod
**Frontend:** React, Vite, TypeScript, TanStack Query, Tailwind CSS
**Testing:** Vitest, Supertest

## Setup

Requires Node.js 20+ and PostgreSQL.

```sh
createdb helpdesk_dev && createdb helpdesk_test

# API
cd api
cp .env.example .env        # set database URLs, JWT_SECRET and seed accounts
npm ci
npx prisma migrate deploy
npm run seed                # creates the first admin and a demo user
npm run dev                 # http://localhost:4000

# Web (new terminal)
cd web
cp .env.example .env
npm ci
npm run dev                 # http://localhost:5173
```

Run tests with `cd api && npm test`.
With Docker: `cp .env.example .env` (set `JWT_SECRET`), then `docker compose up --build`.

## API

Base path `/api/v1`. Full docs at `/api/docs`, or import [`docs/postman_collection.json`](docs/postman_collection.json).

| Endpoint | Access |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Public |
| `GET, POST /tickets` | Users see their own; admins see all |
| `GET, PATCH, DELETE /tickets/:id` | Owner or admin |
| `PATCH /tickets/:id/triage` | Admin: status and priority |
| `GET, POST /tickets/:id/comments` | Owner or admin |
| `GET /tickets/:id/activity` | Owner or admin |
| `GET /users`, `PATCH /users/:id/role` | Admin |
| `GET /notifications`, `GET /stats` | Signed in |

## Database

PostgreSQL with five tables: User, Ticket, Comment, Activity, Notification.
Design, relations and indexes: [`docs/DATABASE.md`](docs/DATABASE.md).

## Key decisions

- **Status flow:** `OPEN → IN_PROGRESS → RESOLVED → CLOSED`. Resolved tickets can be reopened; closed tickets are final.
- **Editing:** owners can edit or delete only while a ticket is open.
- **Privacy:** other users' tickets return 404, so IDs cannot be probed.
- **Admins:** the first admin comes from the seed script; after that, admins assign roles. Nobody can change their own role.
- **Events:** published after a change is saved and handled independently, so a failing side effect never breaks the request.
- **Security:** bcrypt passwords, role checked on every request, input validation, rate-limited login, secure headers.
