# Tasks: 003-refresh-tokens (Backend)

- [ ] Add `refreshTokens` table to `src/db/schema.ts` with indexes on `userId` and `tokenHash`.
- [ ] Push schema update to local Docker PostgreSQL (`pnpm db:push`) and Neon production database.
- [ ] Add opaque refresh token generator + SHA-256 hashing helpers in `src/shared/utils/jwt.ts` and shorten access JWT TTL to `15m`.
- [ ] Add refresh token repository methods in `src/modules/auth/auth.repository.ts` (`createRefreshToken`, `findValidRefreshToken`, `revokeRefreshToken`, `rotateRefreshToken`).
- [ ] Update `authService.register` and `authService.login` to issue and return `{ token, refreshToken }`.
- [ ] Implement `authService.refresh` (rotating token in transaction) and `authService.logout` (revoking token).
- [ ] Add Zod schemas (`refreshSchema`, `logoutSchema`), controller handlers, and routes `POST /api/auth/refresh` and `POST /api/auth/logout`.
- [ ] Update `openspec/specs/auth-households/spec.md` with refresh & logout scenarios.
- [ ] Verify with `pnpm typecheck`, `pnpm build`, and end-to-end smoke test (login → refresh → old token rejected → logout).
