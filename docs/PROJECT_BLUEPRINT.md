# Task Tracker — Project Blueprint

> **Phase 0 deliverable.** This document is the implementation blueprint for the Task Tracker web application. It defines scope, architecture, repository structure, domain model, API conventions, security rules, the phased roadmap and the architectural risks to resolve before implementation.

---

## 1. Product Scope and Application Boundaries

Task Tracker is a **production-minded web application** (not a CLI) in which each registered user gets a **private workspace**. Users can create, organise, schedule, complete, reopen and delete tasks. The product will grow to include categories, recurring tasks, reminders, a dashboard, calendar views, productivity reports and account settings.

### Boundary: Frontend (React + TypeScript + Tailwind CSS + Vite)

- Presentation and user interaction only.
- Renders routes: Dashboard, Tasks, Calendar, Categories, Recurring Tasks, Notifications, Productivity, Settings.
- Owns one centralised API client (base URL from `VITE_API_BASE_URL`, `credentials: "include"`).
- Holds transient UI state (forms, loading/empty/error states). No business rules, no tokens in web storage, no direct database access.
- Types mirror actual backend response shapes; never invents endpoints or fields.

### Boundary: Backend (Node.js + Express + TypeScript)

- Owns all business logic, validation, authorisation and data access.
- Layered as routes → controllers → services → models, with middleware, validators, serializers, types, utilities and background jobs separated.
- Enforces authentication, ownership and validation (Zod) for every request.
- Exposes the REST API with the agreed response envelope.
- Runs background jobs (recurring generation, notifications) independently of the browser.

### Boundary: Database (MongoDB + Mongoose)

- Stores all persistent data in per-feature collections with ownership indexes.
- Enforces uniqueness at the data level where it matters (e.g. per-user category names, idempotency keys for recurring occurrences).
-UTC instants for all timestamps; IANA timezone strings retained where local wall-clock semantics matter.
- Transactions used where supported; outbox pattern used for external side effects.

---

## 2. Proposed Repository Structure

A modular monolith: one repository, two independently runnable applications.

```
tasktracer/
├── docs/
│   ├── PROJECT_BLUEPRINT.md          # this document
│   └── phase-reports/                # one completion report per phase
├── prompt.md                         # executed prompt log
├── README.md
├── .gitignore
│
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example                  # placeholders only, never real secrets
│   ├── src/
│   │   ├── app.ts                    # express app assembly (no listen)
│   │   ├── server.ts                 # startup, graceful shutdown
│   │   ├── config/                   # env parsing/validation, constants
│   │   ├── routes/                   # route definitions only (thin)
│   │   ├── controllers/              # request/response handling only
│   │   ├── services/                 # ALL business logic lives here
│   │   ├── models/                   # Mongoose schemas/models
│   │   ├── middleware/               # auth, CSRF, rate limit, 404, errors
│   │   ├── validators/               # Zod schemas
│   │   ├── serializers/              # entity → API response shaping
│   │   ├── types/                    # shared backend types & express augmentation
│   │   ├── utils/                    # response envelope, errors, helpers
│   │   ├── jobs/                     # background job definitions/workers
│   │   └── providers/                # email/SMS provider interfaces + adapters
│   └── tests/                        # unit/integration tests
│
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── .env.example                  # VITE_API_BASE_URL placeholder
    ├── index.html
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx                   # router + app shell
    │   ├── api/                      # centralised API client + endpoints
    │   ├── features/                 # one folder per feature (auth, tasks, …)
    │   │   └── <feature>/            # components, hooks, types, state
    │   ├── components/               # shared UI (shell, sidebar, header, ui/)
    │   ├── routes/                   # route definitions + protected routes
    │   ├── types/                    # API response types
    │   └── utils/
    └── tests/
```

**Rules for the structure**

- Frontend and backend have separate `package.json`, scripts and processes; each starts independently.
- A controller never contains business logic; a service never touches `req`/`res`.
- Feature folders in the frontend keep feature-specific components close to their hooks/types.

---

## 3. Domain Entities and Relationships

| Entity | Purpose | Key fields (summary) | Relationships |
|---|---|---|---|
| **User** | Account + preferences | name, email (unique, lowercase), phone (string, not unique), passwordHash, accountStatus, pendingEmail, pendingPhone, verification state (hashed, expiring tokens), preferences { timezone: IANA, email/SMS notification prefs, working hours by weekday, daily/weekly goals }, timestamps | owns everything below |
| **Session** | Refresh-token store | hashed refresh token, sessionFamilyId, expiry, createdAt, usedAt (reuse detection), revokedAt | belongs to User |
| **Category** | User-defined grouping | userId, name, normalizedName, description?, colour (server-assigned, stable), timestamps; unique compound index `{ userId, normalizedName }` | belongs to User; referenced by Task |
| **Task** | Core work item | userId, categoryId? (nullable), title, description?, priority (high/medium/low, default medium), status (todo/in-progress/done), scheduleStart, scheduleEnd (UTC instants), timezone (IANA), completedAt?, previousActiveStatus?, recurringTemplateId?, timestamps | belongs to User; optional Category; optional recurring Template; generates TaskHistory rows |
| **TaskHistory** | Append-only audit log | userId, taskId, action (create/update fields/complete/reopen), changes snapshot, createdAt | belongs to Task + User |
| **RecurringTemplate** | Recurrence definition | userId, title/description/category/priority defaults, schedule anchor, recurrence rule (daily/weekly/monthly/custom interval), timezone (IANA), active?, timestamps | belongs to User; generates Task occurrences |
| **TaskOccurrence identity** | Idempotency key | unique index on `{ recurringTemplateId, occurrenceDate }` so generation never duplicates | links Task ↔ Template |
| **Notification** | Pending/sent reminders | userId, taskId?, channel (email/SMS), type (pre-start/start/overdue-daily), scheduledFor, status (queued/processing/sent/delivered/failed/cancelled), attemptCount, providerRef?, delivery timestamps, error metadata | belongs to User; references Task |
| **ProductivityStat / aggregates** | Reporting without task content | userId, period keys, counts/durations aggregated; survives task deletion without retaining task content | belongs to User |

**Relationship rules**

- Every child record carries `userId` and every query filters by the authenticated user's id (ownership enforced in the database query, never by client-supplied ids).
- Deleting a Category cascades to its Tasks, their history, generated occurrences and pending reminders (service structured so later phases extend the cascade safely).
- Deleting a RecurringTemplate stops future generation and removes generated occurrences + their history + pending reminders; deleting one occurrence never touches the template or siblings.
- Deletion of a Task clears its history and cancels pending reminders; aggregate statistics are kept in separate stats records.

---

## 4. API Conventions

- **Style:** REST, versioned paths under `/api/<resource>` (e.g. `/api/auth`, `/api/categories`, `/api/tasks`).
- **Response envelope (mandatory):** `{ status, message, data }` with optional `errors: []`. `status` is never renamed to `success`.
- **Validation:** Zod schemas in `validators/`, run on every request body/query/param on the backend. ObjectIds validated before queries.
- **Errors:** centralised error handler converts typed application/validation errors into the envelope; controllers/services never format ad-hoc responses.
- **Serializers:** entities are mapped to response shapes in `serializers/`; internal fields (passwordHash, tokens, pending secrets) are never serialised.
- **Pagination/filters:** list endpoints accept documented query params (status, priority, date range, search, page/limit).
- **Health check:** a clear JSON health endpoint using the response envelope.

### Authentication approach

- Email/password only (no social login initially).
- **Argon2id** password hashing; **`jose`** JWTs.
- Short-lived access JWT + refresh-token **rotation**; refresh tokens stored **hashed** in the `sessions` collection with family ids, reuse detection and family revocation.
- Tokens delivered via **secure HttpOnly cookies** (Secure in production, deliberate SameSite/domain/path/CORS config) with **CSRF protection**; Bearer-header auth is not accepted.
- Identity derived only from verified JWT `sub` (validated as ObjectId) plus server-side user lookup. Client-supplied `userId` in body, query or headers is ignored.
- Typed Express auth augmentation (`req.auth` optional, `getAuth(req)` helper); auth middleware mounted only on protected route groups.
- **401** = missing/invalid/expired session or unknown user; **403** = deactivated account.

### Ownership and security rules

- Every data query includes the authenticated `userId`; never trust client-supplied ids.
- All input validated server-side; secrets only in env vars with a safe `.env.example`.
- Rate limiting, security headers (helmet) and explicit CORS origin on the backend.
- Logs never contain secrets, tokens or provider credentials.

---

## 5. Phased Implementation Roadmap

Backend foundations come first; the frontend integrates progressively. Phases 0–8 are backend/blueprint; 9–12 are frontend + API integration. (This matches the restart prompt pack's numbering.)

| Phase | Deliverable | Depends on |
|---|---|---|
| **0** | Product definition + this blueprint | — |
| **1** | Repository structure, Express + Vite foundations, env config, health endpoint, README | 0 |
| **2** | MongoDB connection, env validation, shared API utilities (`{ status, message, data }`) | 1 |
| **3** | User accounts & auth: registration/verification, login/logout, refresh rotation, password/email/phone flows, deactivate/delete, sessions | 2 |
| **4** | Category CRUD, stable server colours, duplicate handling, confirmed deletion | 3 |
| **5** | Task CRUD, status transitions, history, search/filters/pagination (no overlap logic yet) | 4 |
| **6** | Timezone-aware scheduling, working-hours warnings, derived overdue, concurrency-safe overlap prevention | 5 |
| **7** | Recurring templates + idempotent occurrence generation, DST-correct wall-clock recurrence | 6 |
| **8** | Notification/background jobs: reminders, outbox pattern, retries, delivery tracking (mock provider by default) | 7 |
| **9** | Frontend foundation: React/Vite/Tailwind shell, routing placeholders, central API client, health-check connection | 1–2 |
| **10** | Auth API integration: register/login/verify/reset/logout, protected routes, session restore | 3, 9 |
| **11** | Dashboard API integration: real counts, today's/upcoming tasks, timezone-correct | 5–6, 10 |
| **12** | Task management API integration: list/detail/create/edit/status/delete/search/filter | 5–6, 10 |

**Remaining work after Phase 12 (not yet covered):**

- Frontend: category integration, calendar/scheduling UI, recurring-task UI, notifications UI, productivity/reports UI, profile/settings UI, final integration and polish.
- Backend/API: complete calendar/date-range APIs, productivity reports/goals and durable aggregate statistics, final security/performance/backup/monitoring/deployment readiness.

These must be verified against actual code — not assumed complete.

---

## 6. Architectural Risks and Decisions Required Before Implementation

1. **Overlap prevention under concurrency (Phase 6).** A simple pre-insert overlap query races under concurrent requests. Decision needed: MongoDB transaction with appropriate read/write conflict handling, a per-user lock/serialisation strategy, or a partial unique index on a conflict-free key. The chosen approach and its limitations must be documented. *Owner: Phase 6.*
2. **Email/SMS provider (Phase 3/8).** No provider-specific assumptions are made now. Decision needed only when real delivery is required; until then a clearly labelled development-safe **mock adapter** is used. Never claim delivery that did not happen.
3. **MongoDB deployment capabilities.** Transactions/`changeStreams` availability depends on the deployment (standalone vs replica set). Local development may run a single-node replica set to enable transactions; limitations documented if unavailable.
4. **Reminder/job scheduling mechanism (Phase 8).** Decision needed: in-process interval worker vs external scheduler (e.g. a dedicated worker process). Requirement: jobs survive restarts, are idempotent, and run without an open browser. Outbox pattern is mandatory because external side effects do not participate in MongoDB transactions.
5. **DST-correct recurrence (Phase 7).** Recurring local times must be computed as wall-clock times in the template's IANA zone using a proper date/time library (e.g. Luxon/Temporal-style arithmetic) — never fixed UTC offsets.
6. **CSRF mechanism shape (Phase 3/9).** Exact mechanism (double-submit cookie, origin checking, synchroniser token) to be confirmed against the implementation when auth lands; frontend must follow the backend's actual mechanism rather than assume one.
7. **Cookie vs CORS topology in development.** Frontend (Vite, e.g. :5173) and backend (e.g. :4000) run on different origins; explicit allowed origin, credentials and proxy settings must be configured and kept in sync via env vars.

---

## 7. Definition of Done for This Blueprint

- [x] Product scope and frontend/backend/database boundaries defined.
- [x] Repository structure proposed (modular monolith, two apps).
- [x] Domain entities and relationships defined.
- [x] API conventions, validation, authentication and ownership rules defined.
- [x] Phased roadmap produced (backend-first, frontend progressive).
- [x] Architectural risks and open decisions identified.
- [x] No application code generated in this phase.

**Status:** Phase 0 complete — awaiting approval before Phase 1.
