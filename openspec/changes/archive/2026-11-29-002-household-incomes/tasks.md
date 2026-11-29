# Tasks: 002-household-incomes (Backend)

- [x] Add `incomes_configured` to `households` and `monthly_income_clp` to `users` in `src/db/schema.ts`.
- [x] Push schema changes to local Docker PostgreSQL and Neon production database.
- [x] Add `updateHouseholdIncomesSchema`, transactional repository update, service method, controller, and `PATCH /api/auth/household/incomes` route.
- [x] Enrich `GET /api/expenses` monthly summary with `householdIncomeClp` and `availableClp`.
- [x] Clean `src/db/seed.ts` to seed household and users without demo expenses.
- [x] Verify with `pnpm build` and live API checks.
