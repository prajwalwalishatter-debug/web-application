# EstatePulse — Security Architecture & Authentication Review

## 1. Authentication Architecture

EstatePulse implements a hybrid authentication model optimized for Single Page Applications (SPAs):

- **Short-Lived Access Tokens:** Signed JWTs with a 15-minute expiration (`HS256`), transmitted via standard `Authorization: Bearer <token>` headers. Access tokens are held exclusively in volatile React component state and never persisted in `localStorage` or `sessionStorage` to mitigate Cross-Site Scripting (XSS) exfiltration risks.
- **Opaque Refresh Tokens:** 40-byte cryptographically secure random values generated with Node.js `crypto.randomBytes(40).toString('hex')`.
- **Database Token Hashes:** Refresh tokens are never stored in plaintext. Only their cryptographic SHA-256 hashes are recorded in the `refresh_sessions` database table.

---

## 2. Refresh Token Rotation & Token Reuse Detection

To safeguard against replay attacks and token interception:

1. **Single-Use Rotation:** Every successful call to `POST /api/auth/refresh` immediately marks the incoming token as `isRevoked: true` and links it to the newly generated token hash in an atomic transaction.
2. **Reuse Detection (Theft Alert):** If a request arrives with a refresh token that has already been revoked or replaced, the system interprets this as an indicator of session hijacking. The server immediately invalidates **all** active refresh sessions belonging to that user and clears the client's cookie.
3. **Session Revocation on Logout:** Calling `POST /api/auth/logout` sets `isRevoked: true` on the database session and instructs the browser to delete the cookie.

---

## 3. Cookie Configuration

Refresh tokens are delivered exclusively via HTTP cookies configured as:

- **`HttpOnly: true`**: JavaScript cannot read the cookie, mitigating client-side theft via XSS vulnerabilities.
- **`Secure: true`**: In production, cookies are transmitted strictly across encrypted HTTPS connections.
- **`SameSite: Lax`** (Development) / **`SameSite: None`** (Production cross-domain): Restricts automatic cookie dispatch on cross-site subrequests.
- **`Path: /api/auth`**: Scopes cookie transmission strictly to authentication endpoints, preventing the cookie from being sent on static asset or listing queries.

---

## 4. Role-Based Access Control (RBAC) & Ownership Protection

- **Role Validation:** Middleware checks (`requireRole('OWNER')`, `requireRole('ADMIN')`) verify permissions authoritatively against database records, ensuring that account role changes take immediate effect.
- **Ownership Verification:** The `requireOwnership` middleware guarantees that non-admin property owners can only mutate or delete properties whose `ownerId` matches their authenticated user ID.
- **Account Suspension:** Suspended users (`isBlocked: true`) are rejected with `HTTP 403` at login, token refresh, and during all bearer-authenticated requests.

---

## 5. Password & Rate-Limiting Security

- **Password Hashing:** Passwords are salted and hashed with `bcryptjs` (10 rounds). Plaintext passwords and hashes are strictly excluded from JSON response payloads.
- **Rate Limiting:** Dedicated rate limiters guard `POST /api/auth/register` and `POST /api/auth/login` (15 requests per 15 minutes per IP address) to prevent brute-force credential stuffing.
