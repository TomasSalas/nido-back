# Specification: Household Savings

## Purpose
Track one shared savings balance per household and how it changes month by month.

## Requirements

### Requirement: Savings Balance
The system SHALL compute the balance from paid expenses and manual movements; it is never stored.

#### Scenario: Paid expenses move the balance
- **WHEN** an expense with category `ahorro` is paid
- **THEN** its amount is added to the balance in the month of the expense.
- **WHEN** an expense with `paidFrom: "ahorros"` is paid
- **THEN** its amount is subtracted from the balance in the month of the expense.
- Pending expenses do not change the balance.

#### Scenario: Fetch overview
- **WHEN** a member requests `GET /api/savings`
- **THEN** the system returns `balanceClp`, `months` (contiguous, with `inClp`, `outClp` and closing `balanceClp`) and `entries` (newest first).

### Requirement: Manual Movements
The system SHALL allow creating (`POST /api/savings`) and deleting (`DELETE /api/savings/:id`) movements of type `initial`, `deposit`, `withdrawal` or `interest` with a positive amount. Movements of another household respond with HTTP `404`.

### Requirement: Payment Source
Every expense SHALL have `paidFrom` (`sueldo` by default, or `ahorros`). Expenses paid from savings SHALL NOT reduce `availableClp` nor count in `byCategory`. Expenses with category `ahorro` are always `sueldo`.
