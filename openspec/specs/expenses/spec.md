# Specification: Monthly Expenses & Rollover Copy

## Purpose
Enable household members to record, update, filter, summarize, and roll over monthly expenses—including installment debts—month by month.

## Requirements

### Requirement: Monthly Expense Summary & Listing
The system SHALL return all expenses for a household in a given `(year, month)` along with aggregated summary metrics.

#### Scenario: Fetch current month summary
- **WHEN** an authenticated member requests `GET /api/expenses?year=2026&month=11`
- **THEN** the system returns the list of expenses ordered alphabetically by name, plus `summary` (`householdIncomeClp`, `availableClp`, `totalClp`, `paidClp`, `pendingClp`, `fromSavingsClp`, `fromSavingsPaidClp`, `totalCount`, `paidCount`, `pendingCount`, `installmentCount`, `installmentTotalClp`, `byCategory`, `previousMonthCount`).

### Requirement: Expense CRUD with Installment Support
The system SHALL allow creating, updating, toggling payment status, and deleting expenses belonging to the member's household.

#### Scenario: Create an installment debt already in progress
- **WHEN** a member submits `POST /api/expenses` with `name: "Crédito Banco Estado"`, `amountClp: 185000`, `isInstallment: true`, `currentInstallment: 3`, `totalInstallments: 48`, `year: 2026`, `month: 11`
- **THEN** the expense is persisted and returned with HTTP `201`.

#### Scenario: Store the client number of a fixed expense
- **WHEN** a member creates or updates an expense with `clientNumber: "1234567-8"` (optional, max 60 characters)
- **THEN** the value is persisted, returned with the expense, and carried over when the expense is copied to the next month.

#### Scenario: Zero amount
- **WHEN** a member submits an expense with `amountClp: 0`
- **THEN** the expense is accepted.

#### Scenario: Cross-household access denied
- **WHEN** a member attempts to update or delete an expense belonging to another household
- **THEN** the system responds with HTTP `404 Not Found`.

### Requirement: Copy Expenses from Previous Month
The system SHALL allow previewing and copying expenses from the immediately preceding month into a target `(year, month)`.

#### Scenario: Preview previous month rollover
- **WHEN** a member requests `GET /api/expenses/copy-preview?year=2026&month=12`
- **THEN** the system inspects `2026-11`, computes next installment numbers (`3/48` → `4/48`), marks completed installments (`48/48`) as `finished: true` and `selectedByDefault: false`, and returns the preview list.

#### Scenario: Execute copy from previous month
- **WHEN** a member submits `POST /api/expenses/copy-previous` with `{ year: 2026, month: 12, sourceExpenseIds: [...] }`
- **THEN** the system inserts the selected expenses into `2026-12` with `isPaid: false`, incremented `currentInstallment` where applicable, and returns the created expenses and count of skipped/finished items.
