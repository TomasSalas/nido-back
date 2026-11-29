# Design: 002-household-incomes

## Schema Changes
- `households.incomes_configured`: boolean default `false` to gate initial salary setup once per household.
- `users.monthly_income_clp`: integer CLP default `0` representing each member's monthly net salary.

## Service & API Design
- `PATCH /api/auth/household/incomes` validates `{ incomes: [{ userId, monthlyIncomeClp }] }`, filters strictly to members of `req.auth.householdId`, updates all salaries + sets `incomes_configured = true` atomically in a Drizzle transaction, and returns the updated session (`{ user, household, members }`).
- `expensesService.listPeriod` sums `members.monthlyIncomeClp` into `summary.householdIncomeClp` and computes `summary.availableClp = householdIncomeClp - totalClp`.
