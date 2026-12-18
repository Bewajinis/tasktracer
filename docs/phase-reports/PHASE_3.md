# Phase 3 — User Accounts and Authentication

**Status:** complete — awaiting approval before Phase 4
**Depends on:** Phase 2 (MongoDB connection, shared API/error utilities, env validation)
**Blueprint reference:** `docs/PROJECT_BLUEPRINT.md` §4 (API conventions, authentication approach, ownership/security rules) and §5 (roadmap)

---

## 1. Deliverable

Private per-user accounts with email/password authentication over HttpOnly cookies:

- registration + email verification, login/logout, refresh-token **rotation with reuse detection**
- password reset/change, pending email/phone change flows, account deactivation/deletion
- session storage (hashed refresh tokens, family ids, TTL expiry)
- auth middleware for protected route groups, CSRF (same-origin) enforcement, auth rate limits

## 2. Files

### New — backend

| File | Responsibility |
|---|---|
| `src/models/user.model.ts` | User entity: credentials, verification/reset token hashes + expiries, pending email/phone, account status, preferences |
| `src/models/session.model.ts` | Refresh session: hashed token, `sessionFamilyId`, `usedAt`/`revokedAt`, TTL index on `expiry` |
| `src/services/auth.service.ts` | All auth business logic (register/login/refresh/logout/verification/reset/change flows/account lifecycle) |
| `src/validators/auth.validators.ts` | Zod schemas for every auth input |
| `src/controllers/auth.controller.ts` | Request/response handling only: validate → service → cookies → envelope |
| `src/routes/auth.routes.ts` | Route definitions + middleware order (rate limit → `requireAuth` → handler) |
| `src/serializers/user.serializer.ts` | User → response shape (no `passwordHash`, tokens or pending fields) |
| `src/middleware/auth.middleware.ts` | `requireAuth`: access-cookie JWT → user lookup → active-account check → `req.auth` |
| `src/middleware/csrf.middleware.ts` | `requireSameOrigin`: Origin check for state-changing requests |
| `src/middleware/rate-limit.middleware.ts` | Fixed-window in-memory limiter factory |
| `src/utils/hash.ts` | Argon2id password hash/verify, SHA-256 token hashing, secure token generation |
| `src/utils/token.ts` | jose access/refresh JWT sign/verify; `sub`/`sid` must be ObjectIds |
| `src/utils/cookies.ts` | HttpOnly cookie set/clear driven by env |
| `src/utils/get-auth.ts` + `src/types/express.ts` | Typed `req.auth` / `getAuth()` |
| `src/providers/notification.provider.ts`, `mock-notification.provider.ts` | Provider interface + development-safe mock (logs, never delivers) |

### New — tests

`tests/auth.service.test.ts`, `auth.validators.test.ts`, `auth.middleware.test.ts`, `auth.routes.test.ts`, `auth.flow.test.ts`, `csrf.middleware.test.ts`, `rate-limit.middleware.test.ts`, `token.test.ts`, `cookies.test.ts`, `hash.test.ts`, `user.model.test.ts`, `session.model.test.ts`

### Modified

`src/app.ts` (cookie parser, CSRF, `/api/auth` mount), `src/config/env.ts` + `.env.example` (auth secrets/TTLs/cookie settings, validated), `src/types/errors.ts` (`tooManyRequests`), `tests/env.test.ts`, `vitest.config.ts` (test auth env), `package.json`/`package-lock.json` (`argon2`, `jose`, supertest), `README.md`, `prompt.md`.

## 3. API surface (`/api/auth`)

| Public | Protected (`requireAuth`) |
|---|---|
| `POST /register` (201) | `GET /me` |
| `POST /login` → sets `tt_access` + `tt_refresh` | `POST /password/change` |
| `POST /refresh` → rotates both cookies | `POST /email/change/request` |
| `POST /logout` → clears both cookies | `POST /phone/change/request` |
| `POST /verify-email`, `/resend-verification` | `POST /account/deactivate` |
| `POST /password/reset-request`, `/password/reset` | `POST /account/delete` |
| `POST /email/change/confirm`, `/phone/change/confirm` |  |

All responses use `{ status, message, data }` (optional `errors: []`).

## 4. Security behaviour

- **Passwords:** Argon2id; **tokens:** SHA-256-hashed at rest; raw tokens only leave the server via the mock provider log.
- **Session model:** refresh JWT bound to one session row; each rotation creates a new row in the same `sessionFamilyId`; replaying a consumed token (or losing the atomic claim race) revokes the whole family.
- **Identity:** derived only from the verified JWT `sub` (validated as ObjectId) plus a server-side user lookup; client-supplied ids are ignored.
- **401** = missing/invalid/expired session or unknown user · **403** = deactivated account, unverified login, CSRF rejection.
- **CSRF:** state-changing requests must send `Origin: <CORS_ORIGIN>`; `"null"` and foreign origins are rejected; safe methods unaffected.
- **Rate limits:** 15/15 min per IP on credential endpoints, 30/15 min on verification endpoints → `429` + `Retry-After`.
- Secrets remain env-only; `.env.example` has placeholders; logs never contain tokens or connection strings.

## 5. Verification

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | pass — **17 files, 176 tests** |

Coverage highlights: validators (normal/invalid input), auth middleware (401/403/identity attachment), service unit tests (normal paths, invalid input, reuse/expiry/concurrency-claim), route wiring (envelopes, cookies, auth gates), CSRF and rate-limit middleware, and three end-to-end flows running the real service/JWT/Argon2/cookie stack against a faked persistence layer.

## 6. Known limitations / open decisions

1. **Rate limiter is per-process** — needs a shared store (Redis etc.) if the API runs on multiple instances.
2. **Access JWT stays valid until expiry** (15 min) after logout/password change; refresh tokens are revoked immediately. Consider a session-version claim if instant access revocation becomes a requirement.
3. **Email/SMS delivery** is the development-safe mock provider; the real provider is a Phase 8 decision (blueprint §6.2).
4. **Account deletion** currently removes only the user and sessions — category/task/history/notification/stat cascades are added by later phases.
5. **`prompt.md`** records this phase by stage (the original copy-ready prompt for Phase 3 was not present in the log).
