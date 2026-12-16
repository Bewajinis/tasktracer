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
