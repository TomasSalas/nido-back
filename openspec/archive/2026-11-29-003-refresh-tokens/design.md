# Design: 003-refresh-tokens

## Security & Token Lifecycle
- **Access Token:** signed JWT (`15m` TTL) verified statelessly by `authenticate` middleware.
- **Refresh Token:** 48-byte cryptographically random hex string (`90d` TTL). Only its SHA-256 digest (`token_hash`) is persisted in `refresh_tokens`.
- **Rotation:** `POST /api/auth/refresh` looks up an unrevoked, unexpired hash, then in a single PostgreSQL transaction marks the old row `revoked_at = now()` and inserts a brand-new refresh token row. Any replay of the rotated token returns `401 Unauthorized`.
- **Logout:** `POST /api/auth/logout` marks the matching `token_hash` as revoked (`204 No Content`).
