# Change Proposal: 003-refresh-tokens

## Summary
Introduce short-lived JWT access tokens paired with long-lived, rotating refresh tokens persisted in PostgreSQL (`refresh_tokens`) so partners stay signed in seamlessly across weeks/months without compromising security or requiring manual re-login.

## Motivation
- Currently, the backend issues a single 30-day JWT with no server-side revocation or rotation.
- Moving to a 15-minute access token + 90-day rotating refresh token gives:
  - Continuous session persistence (every active use extends the session another 90 days).
  - Immediate server-side revocation on logout.
  - Protection against stolen token replay via token rotation.

## Design

### Database Schema (`src/db/schema.ts`)
New table `refresh_tokens`:
- `id`: `uuid` PK
- `userId`: `uuid` FK → `users.id` (`onDelete: 'cascade'`)
- `tokenHash`: `varchar(64)` unique not null (SHA-256 hex digest of the opaque refresh token; plaintext token is never stored)
- `expiresAt`: `timestamp with time zone` not null
- `revokedAt`: `timestamp with time zone` nullable
- `createdAt`: `timestamp with time zone` default now not null
- Index on `(userId)` and `(tokenHash)`.

### Token Lifetimes
- **Access Token (JWT):** `15m` (`signAuthToken`).
- **Refresh Token (opaque 48-byte random hex):** `90d`, rotated on every `POST /api/auth/refresh`.

### API Contract
- `POST /api/auth/register` & `POST /api/auth/login`
  - Return `{ token, refreshToken, user, household, members }`.
- `POST /api/auth/refresh`
  - Body: `{ refreshToken: string }`.
  - Validates SHA-256 hash exists, is not revoked, and `expiresAt > now`.
  - Revokes the used refresh token (`revokedAt = now`), issues a new `(token, refreshToken)` pair inside a DB transaction, and returns `{ token, refreshToken }`.
  - If invalid/expired/revoked → `401 Unauthorized`.
- `POST /api/auth/logout`
  - Body: `{ refreshToken?: string }`.
  - Revokes the provided refresh token if present and returns `204 No Content`.

## Status
Implemented (verified locally + Neon table applied + pushed to Cloud Run via GitHub Actions)
