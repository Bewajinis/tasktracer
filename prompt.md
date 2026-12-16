# Task Tracker — Executed Prompt Log

This file records every copy-ready prompt executed during the rebuild, in order. Each entry corresponds to a phase from `Task_Tracker_Project_Restart_Prompt_Pack.docx`.

- [x] Phase 0 — Product Definition and Project Blueprint (executed)
- [x] Phase 1 — Repository and Backend Foundation (executed)
- [x] Phase 2 — Database Connection and Shared API Foundation (executed)
- [ ] Phase 3 — User Accounts and Authentication (pending)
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
