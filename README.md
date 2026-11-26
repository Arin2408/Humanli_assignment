# Mini Helpdesk

A support ticket management system. Users raise tickets and follow them to resolution; administrators triage, reply to and resolve them. Important actions emit events that drive an activity log, in-app notifications and email.

Built with Node.js, Express, TypeScript, PostgreSQL and React.

**Live app:** _link added after deployment_
**API documentation:** `/api/docs` on the API host (Swagger UI)

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [API overview](#api-overview)
- [Database design](#database-design)
- [Event handling](#event-handling)
- [Security](#security)
- [Implementation decisions](#implementation-decisions)
- [Testing](#testing)
- [Running with Docker](#running-with-docker)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)

---

## Features

### Authentication and roles
- Register and log in with JWT authentication
- Two roles, `USER` and `ADMIN`, enforced on every API request
- Public registration always creates a `USER`; admins assign roles from the Users page

### Users can
- Create, view, edit and delete their own tickets (edit and delete while the ticket is open)
- Track ticket status and see the full activity history
- Comment on their tickets

### Administrators can
- View all tickets from all users
- Filter by status, priority and category; search; sort
- Change ticket status and priority
- Reply to any ticket and delete any ticket
- Manage accounts: promote users to admin or remove admin access

### Also included
- Event-driven activity log, in-app notifications and email on resolution
- Search, filtering, sorting and pagination on every list
- Dashboard with ticket statistics
- Responsive interface for desktop and mobile
- 32 automated API tests
- OpenAPI documentation and a Postman collection
- Docker support

---

## Tech stack

| Layer | Technology |
|---|---|
| API | Node.js 20, Express 5, TypeScript |
| Validation | Zod |
| Database | PostgreSQL, Prisma ORM |
| Auth | JSON Web Tokens (HS256), bcrypt |
| Frontend | React 19, Vite, TypeScript |
| Data fetching | TanStack Query |
| Styling | Tailwind CSS 4, Lucide icons |
| Testing | Vitest, Supertest |
| Docs | OpenAPI 3 (Swagger UI), Postman |

---

## Architecture

```
            HTTP request
                 |
   Router  ->  Middleware  ->  Controller  ->  Service  ->  Prisma  ->  PostgreSQL
           (auth, role)    (parse input)  (rules and           |
                                            permissions)       |
                                                 |             |
                                          publishes event      |
                                                 v             |
                                            Event bus          |
                                     /        |         \      |
                              Activity   Notification   Email  |
                                log       handler     handler  |
                                 \___________|______________/
```

- **Controllers** handle HTTP only: they validate input with Zod and shape the response.
- **Services** hold the business rules and authorization. They receive the caller explicitly, so every rule is testable without HTTP.
- **The event bus** runs side effects after the database write succeeds, so the request is never slowed down or broken by them.
- Each domain (`auth`, `tickets`, `comments`, `users`, `notifications`, `stats`) has its own folder with routes, controller, service and schema.

---

## Project structure

```
.
├── api/                      Express API
│   ├── prisma/
│   │   ├── schema.prisma     Database schema
│   │   ├── migrations/       SQL migrations
│   │   └── seed.ts           Creates the first admin and demo data
│   ├── src/
│   │   ├── config/           Environment validation
│   │   ├── events/           Event bus, event types and handlers
│   │   ├── lib/              Prisma client, errors, tokens, helpers
│   │   ├── middleware/       Authentication, roles, rate limit, errors
│   │   ├── modules/          auth, tickets, comments, users, notifications, stats
│   │   ├── app.ts            Express app
│   │   └── server.ts         Entry point
│   ├── tests/                API tests
│   ├── openapi.yaml          API specification
│   └── Dockerfile
├── web/                      React frontend
│   └── src/
│       ├── components/       Layout, forms, dialogs, pagination, UI parts
│       ├── pages/            Login, dashboard, tickets, ticket detail, users
│       └── lib/              API client, auth, types, formatting
├── docs/
│   ├── DATABASE.md           Database design
│   └── postman_collection.json
├── docker-compose.yml
└── render.yaml               Render deployment blueprint
```

---

## Getting started

### Prerequisites
- Node.js 20 or newer
- PostgreSQL 14 or newer

### 1. Clone and create the databases

```sh
git clone https://github.com/Arin2408/Humanli_assignment.git
cd Humanli_assignment

createdb helpdesk_dev
createdb helpdesk_test
```

### 2. Start the API

```sh
cd api
cp .env.example .env
```

Open `api/.env` and set at least:
- `DATABASE_URL` and `TEST_DATABASE_URL` with your PostgreSQL user and password
- `JWT_SECRET` (generate with `openssl rand -hex 32`)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`

Then:

```sh
npm ci
npx prisma migrate deploy   # create the tables
npm run seed                # create the admin, a demo user and sample tickets
npm run dev                 # http://localhost:4000
```

### 3. Start the web app

In a second terminal:

```sh
cd web
cp .env.example .env
npm ci
npm run dev                 # http://localhost:5173
```

### 4. Log in

Open http://localhost:5173 and log in with the admin or user account from your seed settings. New users can also register from the login page.

---

## Environment variables

### API (`api/.env`)

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development`, `test` or `production` |
| `PORT` | No | API port, default `4000` |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `TEST_DATABASE_URL` | For tests | Separate database, name must end in `_test`; wiped on every test run |
| `JWT_SECRET` | Yes | At least 32 characters; the API refuses to start otherwise |
| `JWT_EXPIRES_IN_SECONDS` | No | Token lifetime, default `3600` |
| `CORS_ORIGINS` | No | Comma-separated allowed browser origins |
| `TRUST_PROXY` | No | Number of proxies in front of the API (`1` on Render) |
| `SMTP_URL` | No | SMTP server for email; when empty, emails are skipped |
| `MAIL_FROM` | No | Sender address for email |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | For seeding | First administrator account |
| `SEED_USER_EMAIL`, `SEED_USER_PASSWORD` | For seeding | Demo user account |

### Web (`web/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base URL including `/api/v1` |

### Docker (`.env` in the project root)

| Variable | Description |
|---|---|
| `JWT_SECRET` | Secret for the API container |

Every folder has a `.env.example` to copy from. Real `.env` files are git-ignored.

---

## Scripts

### API (`api/`)

| Command | Description |
|---|---|
| `npm run dev` | Start with auto-reload |
| `npm run build` | Generate the Prisma client and compile TypeScript |
| `npm start` | Run the compiled build |
| `npm test` | Run the test suite |
| `npm run typecheck` | Type-check without building |
| `npm run migrate` | Create and apply a new migration (development) |
| `npm run deploy` | Apply pending migrations (production) |
| `npm run seed` | Create or update the admin and demo user |

### Web (`web/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run ESLint |

---

## API overview

Base path: `/api/v1`. Send the token as `Authorization: Bearer <token>`.
Full specification: [`api/openapi.yaml`](api/openapi.yaml), served at `/api/docs`.
Postman collection: [`docs/postman_collection.json`](docs/postman_collection.json).

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a user account |
| POST | `/auth/login` | Public | Log in and receive a token |
| GET | `/auth/me` | Signed in | Current user |
| GET | `/tickets` | Signed in | List tickets (own for users, all for admins) |
| POST | `/tickets` | User | Create a ticket |
| GET | `/tickets/:id` | Owner, admin | Ticket details |
| PATCH | `/tickets/:id` | Owner | Edit title, description, category, priority while open |
| PATCH | `/tickets/:id/triage` | Admin | Change status or priority |
| DELETE | `/tickets/:id` | Owner while open, admin | Delete a ticket |
| GET | `/tickets/:id/comments` | Owner, admin | List comments |
| POST | `/tickets/:id/comments` | Owner, admin | Add a comment |
| GET | `/tickets/:id/activity` | Owner, admin | Activity log |
| GET | `/users` | Admin | List accounts |
| PATCH | `/users/:id/role` | Admin | Assign a role |
| GET | `/notifications` | Signed in | Own notifications with unread count |
| PATCH | `/notifications/:id/read` | Signed in | Mark a notification as read |
| GET | `/stats` | Signed in | Ticket counts by status, priority and category |
| GET | `/health` | Public | Health check |

**List query parameters:** `page`, `limit` (max 100). Tickets also accept `status`, `priority`, `category`, `search` and `sort` (`createdAt`, `updatedAt`, `priority`, `status`; prefix `-` for descending). Users accept `role` and `search`.

**Response format:**

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```

**Error format:**

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [ { "field": "title", "message": "Too small: expected string to have >=2 characters" } ] } }
```

| Status | Meaning |
|---|---|
| 400 | Malformed JSON |
| 401 | Missing, invalid or expired token |
| 403 | Signed in but not allowed |
| 404 | Not found, or belongs to another user |
| 409 | Conflicts with the current state (for example an invalid status change) |
| 422 | Validation failed |
| 429 | Too many login attempts |

---

## Database design

PostgreSQL with five tables: **User**, **Ticket**, **Comment**, **Activity** and **Notification**.

```
User 1──* Ticket 1──* Comment
  │          │
  │          └──* Activity, Notification
  └──* Comment, Activity, Notification
```

- Status, priority, category and role are database enums, so invalid values cannot be stored.
- Deleting a ticket deletes its comments but keeps its activity log, so the audit trail survives.
- Indexes match the main queries: a user's tickets by date, admin filters by status and priority, comments and activity by ticket, unread notifications by user.

The full explanation, entity diagram, delete rules and index list are in [`docs/DATABASE.md`](docs/DATABASE.md).

---

## Event handling

Services publish an event after a change is saved. Independent handlers react to it.

| Event | Trigger | Actions |
|---|---|---|
| `ticket.created` | A user submits a ticket | Activity log; notify admins |
| `ticket.updated` | Details or priority change | Activity log with old and new values |
| `ticket.status_changed` | An admin changes the status | Activity log; notify the ticket owner |
| `ticket.resolved` | Status becomes `RESOLVED` | Activity log; email the ticket owner |
| `ticket.deleted` | A ticket is deleted | Activity log (kept after deletion) |
| `comment.added` | A user or admin comments | Activity log; notify the other side |
| `user.role_changed` | An admin changes a role | Activity log; notify the person |

- Nobody is notified about their own action.
- Each handler is isolated: if one fails, the error is logged and the others still run.
- Handlers run after the response is sent, so they never slow down or fail the request.

---

## Security

- Passwords hashed with bcrypt (cost 12); passwords over 72 bytes are rejected rather than silently truncated
- JWT signed with HS256 only; the secret is validated at startup
- The user's role is read from the database on every request, so role changes apply immediately
- Users get `404` for other people's tickets, so ticket IDs cannot be probed
- Login returns the same error for an unknown email and a wrong password, with similar timing
- Strict validation on every body, query and URL parameter; unknown fields such as `role` on registration are rejected
- Helmet security headers, CORS allow-list, 50 KB body limit
- Rate limit on login and registration (30 attempts per 15 minutes)
- No password hashes or stack traces in any response
- Status changes are guarded against concurrent updates; role changes lock admin rows so the system always keeps at least one admin

---

## Implementation decisions

- **PostgreSQL over MongoDB:** users, tickets and comments are relational, and foreign keys guarantee every comment has a real ticket and author.
- **Edit and delete "where appropriate":** owners can edit or delete only while a ticket is `OPEN`, so the history is not rewritten once support starts work. Admins can delete at any time.
- **Status workflow:**

  ```
  OPEN ──> IN_PROGRESS ──> RESOLVED ──> CLOSED
    └───────────────────────^   │
                 IN_PROGRESS <──┘ (reopen)
  ```

  Invalid transitions return `409`. Closed tickets are final and cannot be commented on.
- **Admin accounts:** the first admin is created by the seed script. After that, only an admin can promote another account, and nobody can change their own role.
- **One login page:** the role decides what each person sees after logging in.
- **Concurrency:** updates include the expected status in the `WHERE` clause; if someone else changed the ticket first, the request gets `409` instead of overwriting it.
- **UUIDs in URLs** are not guessable; each ticket also has an internal sequential number used for search.

---

## Testing

```sh
cd api
npm test
```

32 integration tests run against a real PostgreSQL test database and cover:
- Registration, login, token validation (missing, forged, unsigned, expired)
- Access control: users cannot read or change other users' tickets
- Role enforcement for every admin action
- Status workflow and concurrent updates
- Comments, search, filters, sorting and pagination
- Every event and its side effects, including handler failure isolation
- Role management, including the last-admin guarantee

The Postman collection can also be run end to end with Newman:

```sh
npx newman run docs/postman_collection.json \
  --env-var email=new-user@example.com --env-var password=Password123 \
  --env-var adminEmail=<admin email> --env-var adminPassword=<admin password>
```

---

## Running with Docker

```sh
cp .env.example .env        # then set JWT_SECRET
docker compose up --build
```

- Web app: http://localhost:8080
- API: http://localhost:4000

Migrations run automatically when the API container starts. To create the admin account, run the seed once with the Docker database URL:

```sh
cd api
DATABASE_URL=postgresql://helpdesk:helpdesk@localhost:5432/helpdesk npm run seed
```

(The compose file does not publish the database port by default; add `ports: ['5432:5432']` to the `db` service if you need it.)

---

## Deployment

The app is deployed as three parts:

| Part | Service |
|---|---|
| Database | Neon (PostgreSQL) |
| API | Render (Docker, `render.yaml` blueprint) |
| Web app | Vercel |

1. **Database:** create a PostgreSQL database on Neon and copy its connection string.
2. **API on Render:** create a Blueprint from `render.yaml`. Set `DATABASE_URL` and `CORS_ORIGINS` (the web app URL). `JWT_SECRET` is generated automatically, and migrations run on every start.
3. **Web on Vercel:** import the repository with root directory `web` and set `VITE_API_URL` to `https://<api-host>/api/v1`.
4. **Seed once:** run `npm run seed` locally with the production `DATABASE_URL` and a strong admin password.

---

## Known limitations

- **Events are in-process.** If the server stops while a handler is running, that event's side effects can be lost. A transactional outbox with a message queue would make them durable.
- **Tokens are stored in `localStorage`** and there are no refresh tokens; sessions last one hour. httpOnly cookies would be stronger against XSS.
- **The rate limiter is per process.** Several API instances would need a shared store such as Redis.
- **Tickets are not assigned to a specific admin;** every admin sees and can handle every ticket.
- **Text search uses `ILIKE`,** which is fine at this scale; a trigram index would be the next step.
