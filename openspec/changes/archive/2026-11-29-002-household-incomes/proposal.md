# Change Proposal: 002-household-incomes

## Summary
Add monthly salary/income configuration per household member as an initial onboarding setup, and compute available monthly balance (`householdIncomeClp - totalClp`) in the monthly expense summary.

## Scope
- Add `monthly_income_clp` (integer CLP, default `0`) to `users` and `incomes_configured` (boolean, default `false`) to `households`.
- Add `PATCH /api/auth/household/incomes` to save member salaries and mark the household as configured.
- Include `householdIncomeClp` and `availableClp` in `GET /api/expenses` summary response.
- Clean seed with real household and partner accounts without fake expenses.

## Status
Archived (2026-11-29)
