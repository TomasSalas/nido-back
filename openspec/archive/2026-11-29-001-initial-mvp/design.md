# Design: 001-initial-mvp

## Architecture
- Modular domain structure under `src/modules/<domain>/` separating `schema`, `repository`, `service`, `controller`, and `routes`.
- Shared infrastructure under `src/shared/` (`AppError`, `errorHandler`, `authenticate`, `password`, `jwt`, `date`).
- Environment configuration in `src/config/env.ts` validated with Zod using Node 24 native `--env-file-if-exists=.env` / `process.loadEnvFile()` (zero `dotenv`).

## Data Model
- `households`: shared couple/household space with unique 6-character `invite_code`.
- `users`: belongs to a household; password hashed with Node `crypto.scrypt` + random 16-byte salt.
- `expenses`: indexed on `(household_id, year, month)`, integer `amount_clp`, optional installment fields (`is_installment`, `current_installment`, `total_installments`), and `copied_from_id` for idempotent rollover preview.

## Rollover Algorithm
- `computeRolloverState` increments `currentInstallment + 1` when `currentInstallment < totalInstallments`, marks completed debts (`currentInstallment >= totalInstallments`) as `isFinished: true`, and excludes already-copied items.
