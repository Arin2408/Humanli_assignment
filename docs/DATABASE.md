# Database design

PostgreSQL, managed by Prisma. Schema: `api/prisma/schema.prisma`.

```mermaid
erDiagram
  User ||--o{ Ticket : creates
  User ||--o{ Comment : writes
  User ||--o{ Activity : performs
  User ||--o{ Notification : receives
  Ticket ||--o{ Comment : has
  Ticket |o--o{ Activity : logs
  Ticket |o--o{ Notification : concerns
  User { uuid id PK
    string email UK
    string passwordHash
    Role role }
  Ticket { uuid id PK
    int number UK
    string title
    Category category
    Priority priority
    Status status
    uuid creatorId FK
    datetime resolvedAt }
  Comment { uuid id PK
    uuid ticketId FK
    uuid authorId FK
    string body }
  Activity { uuid id PK
    uuid ticketId FK
    uuid actorId FK
    ActivityType type
    json metadata }
  Notification { uuid id PK
    uuid userId FK
    uuid ticketId FK
    string message
    datetime readAt }
```

## Decisions

- **PostgreSQL over MongoDB:** users, tickets and comments are relational; foreign keys guarantee every comment has a real ticket and author.
- **UUID key plus `number`:** UUIDs are not guessable in URLs; `number` is the readable reference.
- **Enums** make invalid status, priority, category and role values impossible. Declaration order gives a correct sort (LOW to URGENT).
- **Activity metadata is JSON** because each event type carries different data (`from`/`to`, changed fields).
- **Activity.ticketId is nullable:** it is cleared when a ticket is deleted, and empty for account events such as `ROLE_CHANGED`.
- **Emails are stored lowercase** and unique.

## Deletes

| Relation | On delete | Reason |
|---|---|---|
| Ticket to Comment | Cascade | Comments mean nothing without the ticket |
| Ticket to Activity | Set null | The audit trail must survive |
| Ticket to Notification | Set null | The message is still readable |
| User to Ticket, Comment, Activity | Restrict | History must keep its author |

## Indexes

| Index | Query |
|---|---|
| Ticket(creatorId, createdAt) | A user's tickets, newest first |
| Ticket(status, priority) | Admin filters |
| Comment(ticketId, createdAt) | Comments on a ticket |
| Activity(ticketId, createdAt) | Log of a ticket |
| Notification(userId, readAt) | Unread count |

Text search uses `ILIKE`, which is fine at this size. A trigram index would be the next step.
