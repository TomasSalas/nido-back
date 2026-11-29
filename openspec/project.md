# Nido — Backend OpenSpec Project Context

## Purpose
Backend REST API for **Nido**, a shared monthly expense manager for couples (and scalable to any household). Enables partners to manage a shared household workspace, track monthly expenses in Chilean Pesos (CLP), track debts in installments (e.g., `3/48`), and copy expenses from the previous month with automatic installment progression (`3/48` → `4/48`) and exclusion of completed debts.

## Tech Stack
- **Runtime:** Node.js 24+ (native `--env-file` / `process.loadEnvFile()`, **no `dotenv`**)
- **Language:** TypeScript (strict mode, ESM)
- **HTTP Framework:** Express 5
- **ORM:** Drizzle ORM (`drizzle-orm` + `drizzle-kit`)
- **Database:** PostgreSQL 16 (via Docker Compose)
- **Validation:** Zod
- **Authentication:** JWT (`jsonwebtoken`) + Node native `crypto.scrypt` password hashing

## Architecture Conventions (Clean Code)
- Feature-based modular architecture under `src/modules/<domain>/`:
  - `*.schema.ts` — Zod request/response validation schemas
  - `*.repository.ts` — Data access layer (Drizzle queries only)
  - `*.service.ts` — Pure business rules (no `req`/`res` coupling)
  - `*.controller.ts` — Thin HTTP adapters
  - `*.routes.ts` — Express Router registration
- Shared infrastructure under `src/shared/` (`errors/`, `middleware/`, `utils/`).
- Database schema and connection isolated under `src/db/`.
- Zero duplicated logic: month arithmetic, CLP integer validation, and authorization guards live in reusable helpers.

## Domain Rules
- **Currency:** Integer CLP (`amount_clp >= 0`, no decimals).
- **Household model:** Simple shared workspace. All members of a household have full read/write access to the household's expenses.
- **Installments:** If `isInstallment` is `true`, `currentInstallment` (`>= 1`) and `totalInstallments` (`>= currentInstallment`) are required.
- **Copy previous month:**
  - Non-installment expenses are copied to the target month with `isPaid = false`.
  - Installment expenses with `currentInstallment < totalInstallments` are copied with `currentInstallment + 1` and `isPaid = false`.
  - Installment expenses with `currentInstallment >= totalInstallments` are marked as finished and excluded by default.
  - Supports previewing candidates and selecting specific expense IDs to copy.
