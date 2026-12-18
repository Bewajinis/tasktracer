# Task Tracker

A production-minded task management web application: private per-user workspaces for creating, organising, scheduling, completing, reopening and deleting tasks — with categories, recurring tasks, reminders, a dashboard, calendar views and productivity reports planned.

**Architecture:** modular monolith — one repository, two independently runnable applications.

| App | Stack |
|---|---|
| `frontend/` | React, TypeScript, Tailwind CSS, Vite |
| `backend/` | Node.js, Express, TypeScript, MongoDB (Mongoose), Zod, REST |

Full design and roadmap: [`docs/PROJECT_BLUEPRINT.md`](docs/PROJECT_BLUEPRINT.md). Executed phase prompts: [`prompt.md`](prompt.md).

## Prerequisites

- Node.js 20+ (tested on Node 26)
- npm 10+
- MongoDB (local or Atlas) — required from Phase 2 onward

## Installation

```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

Copy the environment templates and adjust local values (never commit real secrets):

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

## Development

Run each application in its own terminal — they are independent.

```bash
# Terminal 1 — backend (default http://localhost:4000)
cd backend
npm run dev

# Terminal 2 — frontend (default http://localhost:5173)
cd frontend
npm run dev
```

Health check: `GET http://localhost:4000/api/health`

## Scripts

| Command | Location | Purpose |
|---|---|---|
| `npm run dev` | backend | Start backend with hot reload (tsx watch) |
| `npm run dev` | frontend | Start Vite dev server |
| `npm run build` | backend | Type-check and compile to `dist/` |
| `npm run build` | frontend | Type-check and produce production build |
| `npm start` | backend | Run the compiled backend (`dist/`) |
| `npm run typecheck` | both | Strict TypeScript check, no emit |
| `npm run lint` | both | ESLint (no `any`) |
| `npm test` | backend | Vitest test suite |

## Project structure

```
tasktracer/
├── docs/PROJECT_BLUEPRINT.md   # architecture, domain model, roadmap
├── docs/phase-reports/         # one completion report per phase
├── prompt.md                   # executed phase prompt log
├── backend/
│   └── src/
│       ├── config/             # validated environment config
│       ├── routes/             # route definitions (thin)
│       ├── controllers/        # request/response handling
│       ├── services/           # business logic
│       ├── models/             # Mongoose models
│       ├── middleware/         # auth, 404, error handling
│       ├── validators/         # Zod schemas
│       ├── serializers/        # entity → API response shaping
│       ├── types/              # shared types
│       ├── utils/              # response envelope, helpers
│       ├── jobs/               # background jobs
│       ├── providers/          # email/SMS provider adapters
│       ├── app.ts              # Express app assembly
│       └── server.ts           # startup + graceful shutdown
└── frontend/
    └── src/
        ├── api/                # centralised API client
        ├── features/           # feature folders (auth, tasks, …)
        ├── components/         # shared UI
        ├── routes/             # routing + protected routes
        └── types/              # API response types
```

## Security rules

- Secrets live only in environment variables; `.env.example` files contain placeholders.
- Every API response uses the envelope `{ status, message, data }` (optional `errors: []`).
- All input is validated on the backend; ownership is enforced in database queries.

## Authentication

Auth is email/password with **Argon2id** hashing and **jose** JWTs, delivered only as
**HttpOnly cookies** (never in a response body and never in web storage):

- `tt_access` — short-lived access JWT (default `15m`), read by `requireAuth` on protected routes.
- `tt_refresh` — refresh JWT bound to one `sessions` row (default `30d`), stored **hashed** with a
  `sessionFamilyId`; every refresh rotates it onto a new session row and a replayed token revokes
  the whole family (theft detection).
- Login requires a **verified email address**; verification/reset tokens are single-use, hashed at
  rest and delivered by the (mock, development-safe) notification provider.

API surface (`backend/src/routes/auth.routes.ts`):

| Public | Protected (`requireAuth`) |
|---|---|
| `POST /api/auth/register`, `/login`, `/refresh`, `/logout` | `GET /api/auth/me` |
| `POST /api/auth/verify-email`, `/resend-verification` | `POST /api/auth/password/change` |
| `POST /api/auth/password/reset-request`, `/password/reset` | `POST /api/auth/email/change/request`, `/email/change/confirm` |
| `POST /api/auth/email/change/confirm`, `/phone/change/confirm` | `POST /api/auth/phone/change/request`, `/phone/change/confirm` |
|  | `POST /api/auth/account/deactivate`, `/account/delete` |

Request protection:

- **CSRF:** state-changing requests must carry the configured `CORS_ORIGIN` as their `Origin`
  (safe methods are unaffected; `SameSite` cookies are the second layer).
- **Rate limits:** 15 requests / 15 min per IP on credential endpoints (login, password reset,
  change/deactivate/delete) and 30 / 15 min on verification endpoints; over-limit responses are
  `429` with `Retry-After`.

