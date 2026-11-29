# Specification: Authentication & Households

## Purpose
Provide secure email/password authentication with rotating refresh tokens and a simple shared household space ("Nido") where partners manage shared monthly salaries and expenses.

## Requirements

### Requirement: User Registration with Household Creation or Join
The system SHALL allow a new user to register with name, email, and password, either creating a new household or joining an existing household using a valid invite code.

#### Scenario: Register creating a new household
- **WHEN** a user submits valid `name`, `email`, `password`, and `householdName`
- **THEN** the system creates the household with a unique 6-character invite code, creates the user linked to that household, persists a hashed refresh token, and returns `{ token, refreshToken, user, household, members }`.

#### Scenario: Register joining an existing household
- **WHEN** a user submits valid `name`, `email`, `password`, and a valid `inviteCode`
- **THEN** the system links the new user to the matching household and returns `{ token, refreshToken, user, household, members }`.

#### Scenario: Duplicate email rejected
- **WHEN** a user registers with an email already stored in the database
- **THEN** the system responds with HTTP `409 Conflict` and an explanatory Spanish error message.

### Requirement: User Login, Session Refresh & Logout
The system SHALL authenticate users with a short-lived access JWT (`15m`) and a rotating refresh token (`90d` stored as SHA-256 hash in `refresh_tokens`).

#### Scenario: Successful login
- **WHEN** a user submits valid credentials to `POST /api/auth/login`
- **THEN** the system returns HTTP `200` with `{ token, refreshToken, user, household, members }`.

#### Scenario: Rotate refresh token
- **WHEN** a client submits a valid, unrevoked, unexpired `refreshToken` to `POST /api/auth/refresh`
- **THEN** the system revokes the submitted token and issues a new `{ token, refreshToken }` pair inside a transaction.

#### Scenario: Replay of rotated or revoked refresh token rejected
- **WHEN** a client submits a previously rotated, revoked, or expired `refreshToken`
- **THEN** the system responds with HTTP `401 Unauthorized`.

#### Scenario: Logout revokes session
- **WHEN** a client submits `POST /api/auth/logout` with `{ refreshToken }`
- **THEN** the system revokes the stored token hash and responds with HTTP `204 No Content`.

### Requirement: Household Monthly Incomes Configuration
The system SHALL allow authenticated household members to configure and update monthly net salaries (`monthlyIncomeClp`) for members of their household.

#### Scenario: Save household salaries
- **WHEN** an authenticated member submits `PATCH /api/auth/household/incomes` with `{ incomes: [{ userId, monthlyIncomeClp }] }`
- **THEN** the system updates the salaries for matching household members, sets `households.incomes_configured = true`, and returns the updated `{ user, household, members }`.
