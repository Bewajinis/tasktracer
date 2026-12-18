# Task Tracker — Executed Prompt Log

This file records every copy-ready prompt executed during the rebuild, in order. Each entry corresponds to a phase from `Task_Tracker_Project_Restart_Prompt_Pack.docx`.

- [x] Phase 0 — Product Definition and Project Blueprint (executed)
- [x] Phase 1 — Repository and Backend Foundation (executed)
- [x] Phase 2 — Database Connection and Shared API Foundation (executed)
- [x] Phase 3 — User Accounts and Authentication (executed)
- [ ] Phase 4 — Category Management (pending)
- [ ] Phase 5 — Task Management Backend (pending)
- [ ] Phase 6 — Scheduling and Conflict Management (pending)
- [ ] Phase 7 — Recurring Tasks (pending)
- [ ] Phase 8 — Notifications and Background Jobs (pending)
- [ ] Phase 9 — Frontend Foundation and Initial API Connection (pending)
- [ ] Phase 10 — Authentication API Integration (pending)
- [ ] Phase 11 — Dashboard API Integration (pending)
- [ ] Phase 12 — Task Management API Integration (pending)

---

## PHASE 0 — PRODUCT DEFINITION AND PROJECT BLUEPRINT

**Purpose:** Establish the product scope, architecture, development rules and phased plan before implementation.

### COPY-READY PROMPT

You are helping me build a production-minded Task Tracker web application. Work in the existing project folder and follow the requirements below.

**PRODUCT REQUIREMENTS**
- This is a web application, not a command-line application.
- Each registered user has a private workspace. Users must only access their own records.
- Users can create, organise, schedule, complete, reopen and delete tasks.
- The application will eventually include categories, recurring tasks, reminders, a dashboard, calendar views, productivity reports and account settings.
- Build incrementally. Complete only the requested phase, report what changed and what was tested, then stop and wait for my approval.

**TECHNOLOGY**
- Frontend: React, TypeScript, Tailwind CSS and Vite.
- Backend: Node.js, Express and TypeScript.
- Database: MongoDB with Mongoose.
- Validation: Zod.
- API style: REST.
- Architecture: modular monolith with separate frontend and backend applications.

**ENGINEERING RULES**
- Use strict TypeScript. Avoid `any`, unsafe type assertions and unnecessary dependencies.
- Keep routes, controllers, services, models, middleware, validators, serializers, types, utilities and background jobs separated where appropriate.
- Keep business logic in services, not controllers or route files.
- Reuse shared validation, error handling and API response utilities.
- Do not duplicate existing functionality or introduce unnecessary abstractions.
- Validate all client input on the backend.
- Enforce ownership in database queries; never trust a userId supplied by the client.
- Keep secrets in environment variables and provide a safe `.env.example`, never commit real credentials.
- Add focused tests for normal cases, invalid input, authorization, edge cases and concurrency where relevant.
- Inspect the existing code before changing it. Preserve working behaviour and established conventions.
- Do not invent endpoint names, response properties, or data fields when an implementation already exists.
- Complete one phase only. Do not proceed automatically. Report files changed, commands run, tests and outstanding issues, then stop for approval.

**PHASE 0 TASK**
1. Review this product and technology brief and turn it into a concise implementation blueprint.
2. Define the application boundaries and the responsibilities of frontend, backend and database.
3. Propose a clean repository structure for a frontend and backend in one project.
4. Define the main domain entities and their relationships: users, sessions, categories, tasks, task history, recurring templates/occurrences, notifications and productivity statistics.
5. Define the API conventions, validation approach, authentication approach and ownership/security rules.
6. Produce a phased implementation roadmap that keeps backend foundations ahead of dependent features and integrates the frontend progressively.
7. Identify architectural risks and decisions that must be made before implementation. Do not make provider-specific assumptions for email or SMS.
8. Do not build the whole application in this phase. Do not generate large amounts of implementation code.
9. Save the blueprint in project documentation (for example, `docs/PROJECT_BLUEPRINT.md`) and explain the proposed folder structure.
10. Stop and wait for approval.

---

## PHASE 1 — REPOSITORY AND BACKEND FOUNDATION

**Purpose:** Create the initial web-app repository structure and a reliable backend foundation.

### COPY-READY PROMPT

You are helping me build a production-minded Task Tracker web application. Work in the existing project folder and follow the requirements below.

**PRODUCT REQUIREMENTS**
- This is a web application, not a command-line application.
- Each registered user has a private workspace. Users must only access their own records.
- Users can create, organise, schedule, complete, reopen and delete tasks.
- The application will eventually include categories, recurring tasks, reminders, a dashboard, calendar views, productivity reports and account settings.
- Build incrementally. Complete only the requested phase, report what changed and what was tested, then stop and wait for my approval.

**TECHNOLOGY**
- Frontend: React, TypeScript, Tailwind CSS and Vite.
- Backend: Node.js, Express and TypeScript.
- Database: MongoDB with Mongoose.
- Validation: Zod.
- API style: REST.
- Architecture: modular monolith with separate frontend and backend applications.

**ENGINEERING RULES**
- Use strict TypeScript. Avoid `any`, unsafe type assertions and unnecessary dependencies.
- Keep routes, controllers, services, models, middleware, validators, serializers, types, utilities and background jobs separated where appropriate.
- Keep business logic in services, not controllers or route files.
- Reuse shared validation, error handling and API response utilities.
- Do not duplicate existing functionality or introduce unnecessary abstractions.
- Validate all client input on the backend.
- Enforce ownership in database queries; never trust a userId supplied by the client.
- Keep secrets in environment variables and provide a safe `.env.example`, never commit real credentials.
- Add focused tests for normal cases, invalid input, authorization, edge cases and concurrency where relevant.
- Inspect the existing code before changing it. Preserve working behaviour and established conventions.
- Do not invent endpoint names, response properties, or data fields when an implementation already exists.
- Complete one phase only. Do not proceed automatically. Report files changed, commands run, tests and outstanding issues, then stop for approval.

**PHASE 1 TASK**
1. Inspect the project folder. If it is empty, create the project structure; if files already exist, preserve and improve them without overwriting useful work.
2. Set up a separate Vite React TypeScript frontend and an Express TypeScript backend.
3. Configure strict TypeScript, development scripts, build scripts and lint/test scripts appropriate to the selected setup.
4. Establish backend folders for routes, controllers, services, models, middleware, validators, serializers, types, utilities and configuration.
5. Add centralised environment configuration and startup validation. Provide `.env.example` with placeholders only.
6. Add Express JSON parsing, security headers, CORS with an explicit configurable frontend origin, centralised 404 handling and centralised error handling.
7. Add a health-check endpoint that returns a clear JSON response using the project's agreed response envelope where appropriate.
8. Configure graceful startup and shutdown without logging secrets.
9. Keep frontend and backend independently runnable.
10. Add a README with installation and development commands.
11. Do not implement authentication, tasks or business features yet.
12. Run the relevant type checks and builds. Report files and commands, then stop.

---

## PHASE 2 — DATABASE CONNECTION AND SHARED API FOUNDATION

**Purpose:** Connect MongoDB safely and establish reusable database and API conventions.

### COPY-READY PROMPT

You are helping me build a production-minded Task Tracker web application. Work in the existing project folder and follow the requirements below.

**PRODUCT REQUIREMENTS**
- This is a web application, not a command-line application.
- Each registered user has a private workspace. Users must only access their own records.
- Users can create, organise, schedule, complete, reopen and delete tasks.
- The application will eventually include categories, recurring tasks, reminders, a dashboard, calendar views, productivity reports and account settings.
- Build incrementally. Complete only the requested phase, report what changed and what was tested, then stop and wait for my approval.

**TECHNOLOGY**
- Frontend: React, TypeScript, Tailwind CSS and Vite.
- Backend: Node.js, Express and TypeScript.
- Database: MongoDB with Mongoose.
- Validation: Zod.
- API style: REST.
- Architecture: modular monolith with separate frontend and backend applications.

**ENGINEERING RULES**
- Use strict TypeScript. Avoid `any`, unsafe type assertions and unnecessary dependencies.
- Keep routes, controllers, services, models, middleware, validators, serializers, types, utilities and background jobs separated where appropriate.
- Keep business logic in services, not controllers or route files.
- Reuse shared validation, error handling and API response utilities.
- Do not duplicate existing functionality or introduce unnecessary abstractions.
- Validate all client input on the backend.
- Enforce ownership in database queries; never trust a userId supplied by the client.
- Keep secrets in environment variables and provide a safe `.env.example`, never commit real credentials.
- Add focused tests for normal cases, invalid input, authorization, edge cases and concurrency where relevant.
- Inspect the existing code before changing it. Preserve working behaviour and established conventions.
- Do not invent endpoint names, response properties, or data fields when an implementation already exists.
- Complete one phase only. Do not proceed automatically. Report files changed, commands run, tests and outstanding issues, then stop for approval.

**PHASE 2 TASK**
1. Inspect the existing backend foundation and dependencies before making changes.
2. Configure a Mongoose connection using an environment variable such as `MONGODB_URI`; never hardcode credentials.
3. Validate required environment variables at startup and fail clearly if configuration is missing.
4. Implement database connection lifecycle handling and safe shutdown.
5. Establish shared TypeScript types and utilities for API responses, validation errors and application errors.
6. Use the agreed API response envelope: `{ status, message, data }`, with optional `errors: []`. Do not rename `status` to `success`.
7. Ensure controllers and services can return consistent success and error responses through the centralised error handler.
8. Add a minimal database connectivity check or health detail without exposing credentials or internal secrets.
9. Add tests for configuration validation and relevant shared utilities.
10. Do not create the user, task or category feature models yet unless required for a minimal connection test.
11. Run type checks and tests. Report the database setup and stop for approval.

---

## PHASE 3 — USER ACCOUNTS AND AUTHENTICATION

**Purpose:** Build user accounts and authentication on the Phase 2 foundation: registration/verification, login/logout, refresh-token rotation, password/email/phone flows, deactivation/deletion and session storage.

**Note:** The copy-ready prompt for this phase was not present in this log when execution began, so no verbatim prompt is recorded here. Work proceeded in three user-approved stages against the Phase 3 deliverable in `docs/PROJECT_BLUEPRINT.md` §5, using the same engineering rules as Phases 0–2. Completion details: `docs/phase-reports/PHASE_3.md`.

### EXECUTED STAGES

**Stage 1 — stabilise the existing auth foundation**
- Fixed token-confirmation flows (`verifyEmail`, `resetPassword`, `confirmEmailChange`, `confirmPhoneChange`) that read documents with `.lean()` and then called `.save()`; replaced with `findOne(...).lean()` + `findByIdAndUpdate` (`$set`/`$unset`).
- Aligned the email-change conflict lookup with `.lean()` and updated `tests/auth.service.test.ts` to the corrected persistence approach. Baseline restored: typecheck, lint and the full suite passed.

**Stage 2 — auth HTTP API surface**
- Added `src/serializers/user.serializer.ts`, `src/controllers/auth.controller.ts`, `src/routes/auth.routes.ts`; mounted `app.use("/api/auth", authRouter)` in `src/app.ts`.
- Added `getCurrentUser()` to the auth service (backs `GET /api/auth/me`) and removed an unsafe cast in `login()`.
- 16 endpoints: register, login, refresh, logout, verify-email, resend-verification, password reset request/reset, password change, email/phone change request+confirm, account deactivate/delete, me.
- Added `tests/auth.routes.test.ts` (validation, envelopes, cookie set/clear, 401s).

**Stage 3 — correctness and hardening**
- **Refresh rotation bug fixed:** the new refresh token was signed with the consumed session id while a new session row was created, so the second refresh falsely triggered reuse detection and revoked the family. `issueSession()` now generates the session id first and binds the token to the new row; the consumed session is claimed atomically (`updateOne` with `usedAt: null, revokedAt: null`) so only one concurrent refresh can rotate it, and a lost claim revokes the family. `logout()` shares `revokeSessionFamily()`.
- **CSRF:** `src/middleware/csrf.middleware.ts` (`requireSameOrigin`) mounted globally — safe methods pass, state-changing requests must send the configured `CORS_ORIGIN` as `Origin` (including rejecting `"null"`).
- **Rate limiting:** `src/middleware/rate-limit.middleware.ts` (fixed-window in-memory factory) + `AppError.tooManyRequests` (429 `RATE_LIMITED`). 15/15 min per IP on credential endpoints, 30/15 min on verification endpoints, `Retry-After` on rejection.
- **Login requires a verified email** (403 otherwise), matching `register()`'s contract.
- **Token claims validated:** `sub`/`sid` must be 24-hex ObjectIds (blueprint §4) or verification fails with 401.
- Added end-to-end coverage: `tests/auth.flow.test.ts` (register → verify → login → me → refresh → reuse detection → logout; password reset + session revocation; deactivation), `tests/csrf.middleware.test.ts`, `tests/rate-limit.middleware.test.ts`, plus refresh/unverified-login/claim-loss and non-ObjectId token tests.
- README gained an *Authentication* section (cookie model, endpoint table, CSRF and rate-limit rules).

### VERIFICATION

- `npm run typecheck` — pass
- `npm run lint` — pass
- `npm test` — pass, **17 files / 176 tests**

### OUTSTANDING / OPEN DECISIONS

- Rate limiter is per-process; a shared store is required if the API runs on multiple instances.
- Access JWT remains valid until expiry (15 min) after logout/password change; refresh tokens are revoked immediately.
- Email/SMS delivery is still the development-safe mock provider (Phase 8 decides the real provider).
- Account deletion currently removes only the user and sessions; category/task/notification/stat cascades arrive with later phases.
