# Change Proposal: 001-initial-mvp

## Summary
Bootstrap the Nido backend API with Express 5, TypeScript, Drizzle ORM, PostgreSQL Docker Compose, native Node 24 environment loading (no `dotenv`), authentication, shared households, monthly expenses with installments, and previous-month copy/rollover.

## Scope
- Docker Compose PostgreSQL 16 setup.
- Drizzle schema (`households`, `users`, `expenses`) + SQL migrations + demo seed.
- Auth module (`register`, `login`, `me`, household members & invite code).
- Expenses module (`list + summary`, `create`, `update`, `toggle paid`, `delete`, `copy-preview`, `copy-previous`).
- Clean error handling, Zod validation, CORS, healthcheck.

## Status
Implemented (verified with TypeScript build, Drizzle schema push, PostgreSQL Docker, and demo seed)
