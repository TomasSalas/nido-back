# Specification: Authentication & Households

## Purpose
Provide secure email/password authentication and a simple shared household space ("Nido") where two partners manage the same monthly expenses.

## Requirements

### Requirement: User Registration with Household Creation or Join
The system SHALL allow a new user to register with name, email, and password, either creating a new household or joining an existing household using a valid invite code.

#### Scenario: Register creating a new household
- **WHEN** a user submits valid `name`, `email`, `password`, and `householdName`
- **THEN** the system creates the household with a unique 6-character invite code, creates the user linked to that household, and returns a JWT and user profile.

#### Scenario: Register joining an existing household
- **WHEN** a user submits valid `name`, `email`, `password`, and a valid `inviteCode`
- **THEN** the system links the new user to the matching household and returns a JWT and user profile.

#### Scenario: Duplicate email rejected
- **WHEN** a user registers with an email already stored in the database
- **THEN** the system responds with HTTP `409 Conflict` and an explanatory Spanish error message.

### Requirement: User Login & Session Retrieval
The system SHALL authenticate users with email and password and allow authenticated clients to fetch their current profile and household members.

#### Scenario: Successful login
- **WHEN** a user submits valid credentials to `POST /api/auth/login`
- **THEN** the system returns HTTP `200` with a signed JWT and `{ user, household }`.

#### Scenario: Invalid credentials
- **WHEN** email or password does not match
- **THEN** the system responds with HTTP `401 Unauthorized`.
