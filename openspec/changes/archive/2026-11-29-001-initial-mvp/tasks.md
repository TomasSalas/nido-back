# Tasks: 001-initial-mvp (Backend)

- [x] Configure Docker Compose PostgreSQL 16 and Drizzle ORM (`drizzle.config.ts`, `src/db/schema.ts`, `src/db/index.ts`).
- [x] Implement Node 24 native env loading with Zod validation (no `dotenv`).
- [x] Implement `auth` module (`register`, `login`, `me`, shared household creation/join via invite code).
- [x] Implement `expenses` module (`list + summary`, `create`, `update`, `delete`, `copy-preview`, `copy-previous`).
- [x] Add clean error handling middleware, CORS, and `/health` endpoint.
- [x] Migrate package management to `pnpm` (`pnpm-lock.yaml`, `pnpm-workspace.yaml`).
- [x] Add production `Dockerfile` and deploy to Google Cloud Run connected to Neon PostgreSQL.
- [x] Verify TypeScript build (`pnpm build`) and end-to-end API smoke tests.
