# Change Proposal: 003-refresh-tokens

## Summary
Introduce short-lived JWT access tokens (`15m`) paired with long-lived, rotating opaque refresh tokens (`90d`) persisted as SHA-256 hashes in PostgreSQL (`refresh_tokens`) so partners stay signed in seamlessly without sacrificing security or revocation.

## Scope
- `refresh_tokens` table with indexes and cascade delete on `users`.
- Token rotation in `POST /api/auth/refresh` and revocation in `POST /api/auth/logout`.
- Updated `register` and `login` responses returning `{ token, refreshToken, user, household, members }`.

## Status
Archived (2026-11-29)
