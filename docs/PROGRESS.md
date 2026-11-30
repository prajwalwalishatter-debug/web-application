# Real Estate Listing Platform with Map Search — Project Progress

## 1. Project Overview

- **Academic Context**: MCA Final-Year Project
- **Platform Name**: EstatePulse (Real Estate Listing Platform with Map Search)
- **Architecture**: Monorepo with npm workspaces (`/client`, `/server`, `/docs`)
- **Core Technologies**: React 18, TypeScript (Strict), Vite, Tailwind CSS, TanStack Query v5, Leaflet, Node.js, Express, PostgreSQL, Prisma ORM.

---

## 2. Phase 1: Monorepo Scaffold & Health Probe

### Phase 1 Objectives

1. Configure monorepo structure with npm workspaces orchestrating `client` and `server`.
2. Configure frontend with React, TypeScript (strict), Vite, Tailwind CSS, React Router, TanStack Query, and centralized API client.
3. Configure backend with Node.js, Express, TypeScript (strict), ts-node-dev, Helmet, CORS, rate limiting, and centralized error handling.
4. Implement and expose `GET /api/health` endpoint returning ISO-8601 timestamp and health status.
5. Implement frontend live health status monitor with loading, success, and error states.
6. Configure root scripts: `dev`, `dev:client`, `dev:server`, `build`, `lint`, `typecheck`, `format`, `format:check`.
7. Configure `docker-compose.yml` for PostgreSQL 16 with health check and persistent storage.
8. Establish strict TypeScript, ESLint v9, and Prettier configurations.
9. Verify all operations on Windows environment and document verified results.

---

## 3. Files Created in Phase 1

### Root Configuration

- `package.json` — Monorepo workspace configuration with cross-platform scripts (`dev`, `dev:client`, `dev:server`, `build`, `lint`, `typecheck`, `format`, `format:check`).
- `tsconfig.base.json` — Strict base TypeScript configuration (`noImplicitAny`, `strictNullChecks`, etc.).
- `eslint.config.js` — Flat ESLint v9 configuration for Node, React, and TypeScript.
- `.prettierrc` — Code style rules.
- `.gitignore` — Git ignore rules for dependencies, env files, build outputs, and OS metadata.
- `docker-compose.yml` — Containerized PostgreSQL 16 service with health check and volume.
- `README.md` — Project documentation, setup guide, script reference, and Docker instructions.

### Backend (`/server`)

- `server/package.json` — Server dependencies, ts-node-dev, and build tasks.
- `server/tsconfig.json` — Server TypeScript compiler configuration extending root base.
- `server/.env.example` — Server environment variable template.
- `server/.env` — Local development environment variables (`PORT=5000`, `CORS_ORIGIN=http://localhost:5173`).
- `server/src/config/env.config.ts` — Type-safe Zod schema validation for environment variables.
- `server/src/middlewares/error.middleware.ts` — Centralized error handler with production stack trace suppression.
- `server/src/middlewares/not-found.middleware.ts` — Standardized JSON 404 handler.
- `server/src/routes/health.routes.ts` — `GET /api/health` route definition.
- `server/src/app.ts` — Express application setup (Helmet, CORS, rate limiter, JSON parsing, routes, error handling).
- `server/src/server.ts` — HTTP server bootstrap and graceful shutdown handlers.

### Frontend (`/client`)

- `client/package.json` — Client dependencies (React 18, Vite 6, TanStack Query 5, Tailwind CSS, Lucide).
- `client/tsconfig.json` — Client TypeScript configuration (strict, bundler resolution).
- `client/tsconfig.node.json` — Vite configuration TypeScript settings.
- `client/vite.config.ts` — Vite build and dev server configuration.
- `client/tailwind.config.js` — Tailwind CSS styling theme with emerald brand palette.
- `client/postcss.config.js` — PostCSS configuration for Tailwind and Autoprefixer.
- `client/index.html` — HTML5 entry template.
- `client/.env.example` — Client environment variable template (`VITE_API_BASE_URL`).
- `client/.env` — Local client development environment variables.
- `client/src/index.css` — Tailwind CSS directives and base typography.
- `client/src/vite-env.d.ts` — Vite client types and icon typings.
- `client/src/lib/api.ts` — Centralized API client with fetch and health check helper.
- `client/src/components/Navbar.tsx` — Top navigation bar with branding and navigation items.
- `client/src/components/Footer.tsx` — Application footer with academic credits.
- `client/src/components/ApiHealthStatus.tsx` — TanStack Query health probe with loading/success/error UI states.
- `client/src/pages/HomePage.tsx` — Real estate landing page showcasing features and the health status component.
- `client/src/App.tsx` — React Router and QueryClientProvider setup.
- `client/src/main.tsx` — DOM mount entry point.
- `client/public/vite.svg` — Brand vector icon.

---

## 4. Verification Checklist & Actual Results

| Step   | Verification Task        | Expected Result                                         | Actual Result                                                                                                                      |    Status     |
| :----- | :----------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------- | :-----------: |
| Step A | `npm install`            | Clean installation across monorepo workspaces           | Completed with code 0; 438 audited packages                                                                                        |    ✅ PASS    |
| Step B | PostgreSQL Container     | PostgreSQL 16 container running and healthy             | `docker-compose.yml` authored with health check. Docker is not installed on this host; documented limitation.                      | ⚠️ DOCUMENTED |
| Step C | `npm run dev`            | Client and Server start concurrently                    | `concurrently` starts both; API responded on port 5000, Vite on port 5173                                                          |    ✅ PASS    |
| Step D | Backend Health Check     | `GET /api/health` returns HTTP 200 with JSON status     | Returned `HTTP 200` with `{"success": true, "message": "API is healthy", "timestamp": "..."}`                                      |    ✅ PASS    |
| Step E | 404 Handler              | `GET /api/nonexistent` returns HTTP 404 with JSON error | Returned `HTTP 404` with `{"success": false, "error": {"message": "Endpoint not found: GET /api/nonexistent", "statusCode": 404}}` |    ✅ PASS    |
| Step F | Frontend Live Connection | Vite dev server serves client SPA connecting to API     | Vite served `index.html` (HTTP 200) with Fast Refresh client scripts                                                               |    ✅ PASS    |
| Step G | `npm run typecheck`      | TypeScript compiler checks pass for client & server     | Both `server` and `client` compiled with 0 errors                                                                                  |    ✅ PASS    |
| Step H | `npm run lint`           | ESLint v9 passes across all files                       | 0 errors, 0 warnings                                                                                                               |    ✅ PASS    |
| Step I | `npm run format:check`   | Prettier formatting check passes                        | "All matched files use Prettier code style!"                                                                                       |    ✅ PASS    |
| Step J | `npm run build`          | Full production build of client and server              | `tsc` compiled server to `dist/`, Vite bundled client SPA in 5.09s                                                                 |    ✅ PASS    |

---

## 5. Environment & Tooling Notes

- **Node.js**: v22.11.0 (LTS) configured via portable toolchain in user path.
- **npm**: v10.9.0 configured.
- **Docker Limitation**: Docker daemon is not installed on this Windows workstation. `docker-compose.yml` is prepared for deployment or local execution once Docker Desktop is enabled.

---

## 6. Next Phase

- **Phase 2 Objectives**: Database Architecture, PostgreSQL/Prisma Schema Definition, Migrations, and Safe Development Seed Data.
- **Approval Gate**: Phase 1 is complete and awaiting user review and approval before proceeding to Phase 2.

---

## 7. Phase 2: Prisma + PostgreSQL Database Setup and Seed Data

### Phase 2 Objectives

1. Configure PostgreSQL service using Docker Compose with persistent named storage, healthcheck, and isolated network.
2. Install Prisma CLI v6.19.3, `@prisma/client`, and `bcryptjs` password hashing library.
3. Author production-ready Prisma schema at `server/prisma/schema.prisma` containing:
   - 8 models: `User`, `Listing`, `ListingImage`, `Amenity`, `ListingAmenity`, `Favorite`, `Enquiry`, `AuditLog`.
   - 6 enums: `Role`, `PropertyType`, `ListingType`, `ContactRole`, `ListingStatus`, `EnquiryStatus`.
   - Comprehensive relations, referential integrity rules (`Cascade`, `SetNull`), and composite keys.
   - 28 targeted indexes supporting spatial coordinate range filtering, multi-parameter search, status filtering, and audit log inspection.
4. Implement reusable singleton Prisma client module at `server/src/lib/prisma.ts` with global development caching to prevent connection exhaustion.
5. Author deterministic, rerun-safe Prisma seed script at `server/prisma/seed.ts` seeding:
   - 16 demo users (1 Admin, 5 Owners, 10 Seekers) with bcrypt-hashed passwords.
   - 22 distinct amenity types.
   - 210 geographically realistic property listings distributed across 3 major tech hubs (Bengaluru, Hyderabad, Pune).
   - Valid locality-specific PIN codes and precise coordinates with small deterministic offsets (~150m–400m).
   - Diverse property types (`APARTMENT`, `HOUSE`, `VILLA`, `PLOT`, `COMMERCIAL`), transaction types (`SALE`, `RENT`), and realistic INR price ranges.
   - Statuses: Approved (~75%), Pending (~8%), Draft (~6%), Rejected (~5% with detailed rejection reasons), Sold/Rented (~6%).
   - Nullable bathrooms for plots and commercial spaces.
   - 4–8 amenities per listing via `ListingAmenity`.
   - 2–3 high-resolution architecture/interior preview images per listing via `ListingImage`.
   - Output summary of development demo credentials and production execution guard.
6. Generate initial SQL migration `20261028000000_init_estatepulse/migration.sql` via `prisma migrate diff`.
7. Configure database convenience scripts in `server/package.json` and root `package.json` (`db:generate`, `db:validate`, `db:migrate`, `db:seed`, `db:studio`).
8. Add dedicated database readiness check endpoint `GET /api/health/db` while preserving `GET /api/health` returning HTTP 200.

---

### Files Created and Modified in Phase 2

#### Root Configuration

- `docker-compose.yml` — Updated with `estatepulse_network` bridge network, persistent volume `postgres_data`, and PostgreSQL 16 Alpine service with `pg_isready` healthcheck.
- `.env` & `.env.example` — Added root environment variables (`DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`).
- `package.json` — Added monorepo database scripts: `db:generate`, `db:validate`, `db:migrate`, `db:migrate:deploy`, `db:seed`, `db:studio`.

#### Server (`/server`)

- `server/.env` & `server/.env.example` — Added `DATABASE_URL` pointing to local PostgreSQL instance.
- `server/package.json` — Added `@prisma/client`, `bcryptjs`, and devDependencies `prisma`, `@types/bcryptjs`, `ts-node`; configured `"prisma": { "seed": "ts-node prisma/seed.ts" }`.
- `server/src/config/env.config.ts` — Updated Zod environment schema with `DATABASE_URL` validation.
- `server/prisma/schema.prisma` — Authoritative Prisma schema with 8 models, 6 enums, relations, and indexes.
- `server/prisma/seed.ts` — Deterministic, rerun-safe database seed script.
- `server/prisma/migrations/20261028000000_init_estatepulse/migration.sql` — Initial database DDL migration script.
- `server/src/lib/prisma.ts` — Singleton Prisma client factory with development connection caching.
- `server/src/routes/health.routes.ts` — Preserved `GET /api/health` (HTTP 200) and added `GET /api/health/db` connectivity probe.

---

### Phase 2 Verification Checklist & Results

| Step    | Verification Task             | Expected Result                                                   | Actual Result                                                                                              |    Status     |
| :------ | :---------------------------- | :---------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- | :-----------: |
| Step 1  | Install Prisma & Dependencies | Prisma v6.19.3, `@prisma/client`, `bcryptjs`, `ts-node` installed | Cleanly installed with code 0 across workspaces                                                            |    ✅ PASS    |
| Step 2  | Schema Validation             | `npx prisma validate` confirms syntax and relationships           | "The schema at server\prisma\schema.prisma is valid 🚀"                                                    |    ✅ PASS    |
| Step 3  | Prisma Client Generation      | `npx prisma generate` creates TypeScript types                    | "✔ Generated Prisma Client (v6.19.3) to .\node_modules\@prisma\client"                                     |    ✅ PASS    |
| Step 4  | Initial Migration SQL         | Generate initial migration DDL script                             | Created `server/prisma/migrations/20261028000000_init_estatepulse/migration.sql` via `prisma migrate diff` |    ✅ PASS    |
| Step 5  | TypeScript Typecheck          | `npm run typecheck` across monorepo                               | 0 compiler errors across client and server                                                                 |    ✅ PASS    |
| Step 6  | ESLint v9 Check               | `npm run lint` across monorepo                                    | 0 errors, 0 warnings across all files                                                                      |    ✅ PASS    |
| Step 7  | Prettier Format Check         | `npm run format:check`                                            | "All matched files use Prettier code style!"                                                               |    ✅ PASS    |
| Step 8  | Full Production Build         | `npm run build` compiles server and bundles client                | Server compiled to `dist/`, Vite bundled client in 5.03s                                                   |    ✅ PASS    |
| Step 9  | API Health Endpoint           | `GET /api/health` returns HTTP 200                                | Returned `HTTP 200` with `{"success": true, "message": "API is healthy", ...}`                             |    ✅ PASS    |
| Step 10 | DB Readiness Endpoint         | `GET /api/health/db` probes PostgreSQL connection                 | Cleanly returns `HTTP 503` with `{success: false, database: "disconnected"}` when database is offline      |    ✅ PASS    |
| Step 11 | Docker / DB Runtime           | PostgreSQL 16 container running and seeded                        | Docker daemon not installed on Windows host; configuration complete and documented                         | ⚠️ DOCUMENTED |

---

### Demo Account Credentials (Development Only)

> [!WARNING]
> These credentials are generated by `server/prisma/seed.ts` for local development and demonstration only. Never deploy or use these credentials in production environments.

- **Development Password (All Demo Users):** `EstatePulseDev2026!`
- **Administrator:** `admin@estatepulse.com`
- **Property Owners:**
  - `owner1@estatepulse.com` (Rajesh Sharma)
  - `owner2@estatepulse.com` (Priya Venkatesh)
  - `owner3@estatepulse.com` (Sunil Kulkarni)
  - `owner4@estatepulse.com` (Anita Reddy)
  - `owner5@estatepulse.com` (Vikram Deshmukh)
- **Property Seekers:**
  - `seeker1@estatepulse.com` through `seeker10@estatepulse.com`

---

### Commands to Run PostgreSQL and Seed (Once Docker is Started)

```powershell
# 1. Start PostgreSQL container in background
docker compose up -d postgres

# 2. Verify PostgreSQL container health
docker compose ps

# 3. Apply Prisma migrations
npm run db:migrate

# 4. Execute deterministic seed script
npm run db:seed

# 5. Launch Prisma Studio database GUI (Optional)
npm run db:studio
```

---

## 8. Phase 3: Authentication and Role-Based Access Control (RBAC)

### Phase 3 Objectives

1. Implement complete backend authentication endpoints (`/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me`).
2. Design hybrid token strategy: short-lived JWT access tokens (15 minutes) kept in client memory, and opaque 40-byte cryptographically random refresh tokens stored as SHA-256 hashes in `refresh_sessions` table.
3. Deliver refresh tokens strictly via secure `HttpOnly` cookies (`Path=/api/auth`).
4. Implement atomic refresh token rotation and session hijacking reuse detection.
5. Author reusable server middleware: `requireAuth`, `requireRole`, and `requireOwnership`.
6. Enforce account suspension checks (`isBlocked`) across login, refresh, and bearer requests.
7. Implement dedicated brute-force rate limiting (15 attempts / 15 minutes) on sensitive auth endpoints.
8. Deliver responsive, accessible frontend login (`/login`) and registration (`/register`) pages matching the Emerald brand design.
9. Deliver `AuthContext` with automatic session restoration on application mount, preventing session loss on page refresh.
10. Update `Navbar` with role-aware user menu displaying user name, role badge, protected dashboard links, and logout action.
11. Add client route guards (`ProtectedRoute`, `UnauthorizedPage`, `NotFoundPage`) protecting `/owner/*`, `/admin/*`, and `/my-enquiries`.
12. Author and verify a comprehensive automated test suite covering 20 authentication and RBAC requirements.

---

### Files Created and Modified in Phase 3

#### Backend (`/server`)

- `server/prisma/schema.prisma` — Added `RefreshSession` model with relations and indexing; regenerated Prisma Client.
- `server/prisma/migrations/20261029000000_add_refresh_sessions/migration.sql` — Incremental DDL migration for refresh sessions.
- `server/src/utils/token.utils.ts` — JWT access token generation/verification, opaque refresh token generator, SHA-256 hashing.
- `server/src/utils/cookie.utils.ts` — Secure `HttpOnly` cookie helpers for refresh token management.
- `server/src/validations/auth.validation.ts` — Zod schemas for user registration (forbidding `ADMIN` role) and login.
- `server/src/middlewares/auth.middleware.ts` — `requireAuth`, `requireRole`, and `requireOwnership` middleware.
- `server/src/routes/auth.routes.ts` — Complete auth routes with rate limiting and token rotation.
- `server/src/routes/rbac-test.routes.ts` — Protected owner, admin, and resource ownership verification endpoints.
- `server/src/app.ts` — Integrated `cookie-parser`, registered `/api/auth` and `/api/test` routers.
- `server/src/config/env.config.ts` — Added Zod validation for JWT secrets, token expiry, and cookie configuration.
- `server/tests/auth.test.ts` — Comprehensive 20-test automated suite verifying authentication, RBAC, and ownership.
- `server/package.json` — Added `jsonwebtoken`, `cookie-parser`, `@types/jsonwebtoken`, `@types/cookie-parser`, `supertest`, and test runner script.

#### Frontend (`/client`)

- `client/src/lib/api.ts` — Enhanced API client with in-memory access token storage, in-flight refresh deduplication, and automatic 401 retry.
- `client/src/context/AuthContext.tsx` — Global React AuthProvider with session restoration on mount and typed auth operations.
- `client/src/pages/LoginPage.tsx` — Responsive login page with validation, show/hide password, and error banners.
- `client/src/pages/RegisterPage.tsx` — Registration page supporting Seeker/Owner account selection with validation.
- `client/src/pages/UnauthorizedPage.tsx` — Access-denied page for role-restricted navigation attempts.
- `client/src/pages/OwnerDashboardPage.tsx` — Owner dashboard landing for verified owners.
- `client/src/pages/AdminDashboardPage.tsx` — Administrator control center placeholder.
- `client/src/pages/MyEnquiriesPage.tsx` — Seeker enquiry management page.
- `client/src/components/ProtectedRoute.tsx` — Client route guard with loading state and role filtering.
- `client/src/components/Navbar.tsx` — Role-aware user dropdown menu, dynamic List Property logic, and logout.
- `client/src/App.tsx` — Configured protected routes under React Router.
- `client/src/vite-env.d.ts` — Updated Lucide icon type declarations.

#### Documentation

- `docs/API.md` — Detailed REST API specification for health, registration, login, refresh, logout, and `/me`.
- `docs/SECURITY.md` — Architecture review covering token design, rotation, cookies, RBAC, and password security.
- `docs/PROGRESS.md` — Appended Phase 3 execution and verification records.

---

### Phase 3 Verification Checklist & Results

| Step    | Verification Task          | Expected Result                                       | Actual Result                                                                  | Status  |
| :------ | :------------------------- | :---------------------------------------------------- | :----------------------------------------------------------------------------- | :-----: |
| Step 1  | Automated Auth Tests       | 20 unit/integration tests for auth & RBAC             | `20 passed, 0 failed` (duration: 548ms)                                        | ✅ PASS |
| Step 2  | Admin Registration Guard   | Registering `ADMIN` role is blocked                   | Returns `HTTP 400` with validation error                                       | ✅ PASS |
| Step 3  | Duplicate Email Prevention | Duplicate email rejected                              | Returns `HTTP 409 Conflict`                                                    | ✅ PASS |
| Step 4  | Blocked User Login         | Suspended accounts cannot log in                      | Returns `HTTP 403 Forbidden`                                                   | ✅ PASS |
| Step 5  | Token Security             | Passwords and refresh tokens excluded from JSON       | No password hashes or refresh tokens in response bodies                        | ✅ PASS |
| Step 6  | Seeker to Owner RBAC       | Seeker cannot access owner endpoints                  | Returns `HTTP 403 Forbidden`                                                   | ✅ PASS |
| Step 7  | Seeker to Admin RBAC       | Seeker cannot access admin endpoints                  | Returns `HTTP 403 Forbidden`                                                   | ✅ PASS |
| Step 8  | Owner to Admin RBAC        | Owner cannot access admin endpoints                   | Returns `HTTP 403 Forbidden`                                                   | ✅ PASS |
| Step 9  | Ownership Guard            | Non-admin owners cannot mutate other owners' listings | Returns `HTTP 403 Forbidden`                                                   | ✅ PASS |
| Step 10 | Logout Session Revocation  | Logout clears refresh cookie and revokes session      | Returns `HTTP 200` with cleared cookie header                                  | ✅ PASS |
| Step 11 | TypeScript Typecheck       | `npm run typecheck` across monorepo                   | 0 compiler errors across client and server                                     | ✅ PASS |
| Step 12 | ESLint v9 Check            | `npm run lint` across monorepo                        | 0 errors, 0 warnings across all files                                          | ✅ PASS |
| Step 13 | Prettier Format Check      | `npm run format:check`                                | "All matched files use Prettier code style!"                                   | ✅ PASS |
| Step 14 | Full Production Build      | `npm run build` compiles server and bundles client    | Server compiled to `dist/`, Vite bundled client in 4.78s                       | ✅ PASS |
| Step 15 | Health Endpoint            | `GET /api/health` returns HTTP 200                    | Returned `HTTP 200` with `{"success": true, "message": "API is healthy", ...}` | ✅ PASS |

---

## 9. Phase 4: Listings API, Search Filters, Map Markers, Locations, and Image Uploads

### Phase 4 Objectives

1. Author pure, deterministic query-builder function `buildListingWhere(filters, options)` with zero database calls, network access, or side effects in `server/src/features/listings/listing-query-builder.ts`.
2. Implement comprehensive search filter logic:
   - Keyword query `q`: City/locality case-insensitive substring search, OR exact 6-digit PIN code search when string is exactly 6 digits.
   - Price range: inclusive `minPrice` / `maxPrice` (non-negative, `minPrice <= maxPrice`).
   - Property types: `APARTMENT`, `HOUSE`, `VILLA`, `PLOT`, `COMMERCIAL` (single or multi-select).
   - Listing types: `SALE`, `RENT`.
   - Bedrooms: exact count (`1`, `2`, `3`) or `'4+'` (four or more), preserving null bedrooms for plots and commercial properties.
   - Area: `minArea` / `maxArea` (`builtUpAreaSqft`, inclusive).
   - Amenities: **strict AND semantics across selected amenities** (must satisfy all selected amenities).
   - Bounding box: `bbox=minLat,minLng,maxLat,maxLng` with coordinate range checks (`[-90, 90]`, `[-180, 180]`, `min <= max`).
   - Sorting: `newest`, `price_asc`, `price_desc`, `area`, always paired with stable secondary sort key `id: 'asc'`.
   - Pagination: `page` (default 1), `pageSize` (default 20, max 50).
3. Implement `GET /api/listings` with pagination and contact privacy masking (`contactPhone: null`, `contactEmail: null` for visitors; revealed for authenticated users).
4. Implement `GET /api/listings/map` with lightweight marker payload (`id`, `lat`, `lng`, `price`, `listingType`, `propertyType`), strictly capped at 500 markers with `isTruncated` indicator.
5. Implement `GET /api/listings/:id` with public approved visibility guard, atomic `viewCount` increment, and contact privacy protection.
6. Implement owner mutation endpoints with moderation lifecycle:
   - `POST /api/listings`: Owner-only listing creation, sets `status: 'PENDING'`, generates safe `propertyCode` (`PRP-XXXXXX`).
   - `PUT /api/listings/:id`: Owner-only edit, ownership verification, resets `status: 'PENDING'` for re-moderation, clears `rejectionReason`.
   - `DELETE /api/listings/:id`: Owner-only deletion with ownership verification.
7. Implement `POST /api/listings/:id/images`: Owner-only image upload with buffer magic bytes verification (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF...WEBP`), 5MB size limit, random UUID filenames, and cross-origin resource sharing policy for static `/uploads`.
8. Implement `GET /api/locations/suggest?q=`: Autocomplete for city, locality, and PIN code with distinct, normalized suggestions.
9. Deliver comprehensive automated test suites:
   - Pure query builder unit tests (16 individual filter tests + 10 combination tests + 7 invalid input tests = 33 tests).
   - Listings API integration tests (11 tests covering public search, privacy masking, map capping, owner moderation flow, and magic byte validation).
   - Unified test runner executing all 64 unit and integration tests across auth, listings, locations, and query builder.

---

### Files Created and Modified in Phase 4

#### Backend Core & Routes (`/server`)

- `server/src/features/listings/listing-query-builder.ts` — Pure deterministic query builder, order-by generator, and bounded pagination calculator.
- `server/src/validations/listing.validation.ts` — Zod schemas for listing filter queries, creation, updates, and location autocomplete.
- `server/src/services/image-storage.service.ts` — Image storage interface with `LocalImageStorage` implementation verifying binary magic bytes (JPEG/PNG/WebP) and persisting to `uploads/listings/<listingId>/`.
- `server/src/middlewares/auth.middleware.ts` — Added `optionalAuth` middleware allowing optional Bearer token inspection for contact unmasking.
- `server/src/routes/listing.routes.ts` — Complete listings router (`GET /`, `GET /map`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/images`).
- `server/src/routes/location.routes.ts` — Fast location autocomplete endpoint (`GET /suggest?q=`).
- `server/src/app.ts` — Mounted static `/uploads` route with Helmet `crossOriginResourcePolicy: { policy: 'cross-origin' }`, registered `/api/listings` and `/api/locations`.
- `server/package.json` — Added `multer`, `@types/multer`, updated test script to `ts-node -r dotenv/config tests/run-all.ts`.

#### Tests (`/server/tests`)

- `server/tests/query-builder.test.ts` — 33 unit tests for filter generation, combinations, and Zod input validation.
- `server/tests/listings-api.test.ts` — 11 integration tests verifying search, contact masking, map capping, owner moderation flow, and magic byte validation.
- `server/tests/run-all.ts` — Unified sequential test runner orchestrating all test suites.

#### Documentation (`/docs`)

- `docs/API.md` — Appended comprehensive REST specifications for Listings API and Location Autocomplete API.
- `docs/PROGRESS.md` — Appended Phase 4 execution and verification records.

---

### Phase 4 Verification Checklist & Results

| Step    | Verification Task              | Expected Result                                                             | Actual Result                                                                  | Status  |
| :------ | :----------------------------- | :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------- | :-----: |
| Step 1  | Query Builder Unit Tests       | 33 tests for individual filters, 10 combinations, and validation edge cases | `33 passed, 0 failed` in `server/tests/query-builder.test.ts`                  | ✅ PASS |
| Step 2  | Listings API Integration Tests | 11 integration tests for endpoints, privacy masking, and uploads            | `11 passed, 0 failed` in `server/tests/listings-api.test.ts`                   | ✅ PASS |
| Step 3  | Auth & RBAC Regression Tests   | 20 existing authentication and RBAC tests remain intact                     | `20 passed, 0 failed` in `server/tests/auth.test.ts`                           | ✅ PASS |
| Step 4  | Unified Test Runner            | `npm test` runs all 64 automated tests across all suites                    | `64 passed, 0 failed` across 3 test suites                                     | ✅ PASS |
| Step 5  | Contact Privacy Protection     | Unauthenticated search & detail views mask contact phone and email          | Confirmed `contactPhone: null`, `contactEmail: null` for visitors              | ✅ PASS |
| Step 6  | Map Marker Capping             | Map marker endpoint strictly capped at 500 records                          | Returns max 500 markers with `isTruncated` boolean indicator                   | ✅ PASS |
| Step 7  | Moderation Workflow Guard      | Creation and update reset listing status to `PENDING`                       | Verified `status: ListingStatus.PENDING` and `rejectionReason: null` on update | ✅ PASS |
| Step 8  | Binary Magic Byte Validation   | Non-image binaries disguised as images are rejected                         | Rejects disguised `.sh` scripts (`HTTP 400`); accepts genuine JPEG/PNG/WebP    | ✅ PASS |
| Step 9  | TypeScript Typecheck           | `npm run typecheck` across client and server                                | 0 compiler errors across monorepo                                              | ✅ PASS |
| Step 10 | ESLint v9 Check                | `npm run lint` across monorepo                                              | 0 errors, 0 warnings across all files                                          | ✅ PASS |
| Step 11 | Prettier Format Check          | `npm run format:check`                                                      | "All matched files use Prettier code style!"                                   | ✅ PASS |
| Step 12 | Full Production Build          | `npm run build` compiles server and bundles client                          | Server compiled to `dist/`, Vite bundled client SPA in 5.62s                   | ✅ PASS |
| Step 13 | Live Server Health Check       | `GET /api/health` returns HTTP 200                                          | Returned `HTTP 200` with `{"success": true, "message": "API is healthy", ...}` | ✅ PASS |

---

## 10. Phase 5: Home Page Search Integration & Map Search

### Phase 5 Objectives

1. Integrate live location autocomplete on Home Page with exact placeholder: `Search by city, locality or PIN code`.
2. Connect autocomplete to `GET /locations/suggest?q=...` with 280ms debounce, keyboard navigation (Arrow Up/Down, Enter, Escape), loading indicator, empty state, and stale response cancellation.
3. Configure Home Page navigation:
   - Submitting non-empty query navigates to `/search?q=<encoded-query>`.
   - Clicking **Explore Map** navigates to `/search?q=<encoded-query>` if input is populated, or `/search` if empty.
   - Navbar **Map Search** link navigates to `/search`.
4. Build full responsive `/search` page:
   - **Desktop Layout:** Two-panel design with scrollable property cards on the left and full-height interactive Leaflet map on the right.
   - **Mobile Layout:** Toggle button between List and Map views, ensuring single-map performance and dynamic `invalidateSize()` handling.
5. Search Filters Integration:
   - URL-synchronized state for `q`, `listingType`, `propertyType`, `bedrooms`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, and `sort`.
   - Support for direct navigation to `/search?q=Koramangala`, `/search?q=560034`.
   - 6-digit PIN codes preserved as strings.
   - Reset filters action.
6. Leaflet & OpenStreetMap Integration:
   - OpenStreetMap tiles with attribution.
   - INR-formatted price pills on markers (`formatMapBadgePrice`: e.g. `₹45L`, `₹1.5Cr`, `₹25K/mo`).
   - Distinct emerald SALE vs teal RENT styling.
   - Marker clustering via `leaflet.markercluster` to handle dense areas.
   - "Use my location" geolocation control with graceful permission denial error handling.
   - Automatic debounced bounding box search (`bbox=minLat,minLng,maxLat,maxLng`) via `moveend` event.
   - 500-marker truncation alert banner.
7. Card-to-Marker & Marker-to-Card Interactions:
   - Hovering card highlights corresponding map marker.
   - Clicking map marker opens property preview popup, scrolls corresponding card into view, and applies a temporary emerald highlight ring.
   - Property cards link to real listing detail page at `/property/:id`.
   - Safe rendering of `PLOT` and `COMMERCIAL` listings with null bedrooms/bathrooms and placeholder fallback for missing images.
8. Property Detail Page (`/property/:id`):
   - Full specification grid, image gallery, description, amenities list, and contact details unmasking.
9. Automated Test Suite Expansion:
   - Authored `server/tests/search-page.test.ts` (13 tests) covering placeholder verification, navigation routing, URL sync, 6-digit PIN string preservation, price formatting, geolocation error handling, mobile toggling, and cluster capping.
   - Unified test runner now executes **77 automated tests** across all 4 test suites with 0 failures.

---

### Files Created and Modified in Phase 5

#### Client (`/client`)

- `client/src/types/listing.types.ts` — Comprehensive TypeScript interfaces for listings, map markers, filters, pagination, and autocomplete suggestions.
- `client/src/utils/formatters.ts` — Formatter utilities for INR prices (`formatDisplayPrice`, `formatMapBadgePrice`), area (`formatArea`), and property type labels (`formatPropertyType`).
- `client/src/components/LocationSearchBar.tsx` — Reusable autocomplete search component with debouncing, stale request cancellation, keyboard navigation, and type badges.
- `client/src/components/PropertyCard.tsx` — Responsive property card with price badges, specs, image error fallback, and marker hover interaction.
- `client/src/components/PropertyCardSkeleton.tsx` — Shimmer loading skeleton for property cards.
- `client/src/components/SearchFilters.tsx` — Comprehensive filter bar supporting transaction types, property types, bedrooms, price range, area range, and sorting.
- `client/src/components/LeafletMap.tsx` — Full-featured interactive Leaflet map with custom HTML price pills, clustering, popups, bounds tracking, and geolocation.
- `client/src/pages/SearchPage.tsx` — Desktop two-panel and mobile toggle `/search` page integrating cards, map, filters, and URL query synchronization.
- `client/src/pages/PropertyDetailPage.tsx` — Detailed property view page at `/property/:id`.
- `client/src/pages/HomePage.tsx` — Updated hero search bar with autocomplete, exact placeholder, and Explore Map routing.
- `client/src/components/Navbar.tsx` — Updated Map Search link to point to `/search`.
- `client/src/App.tsx` — Registered `/search` and `/property/:id` routes.
- `client/src/index.css` — Custom styles for Leaflet price pills and emerald/teal marker clusters.
- `client/src/vite-env.d.ts` — Declared new Lucide icon types.
- `client/package.json` — Added `leaflet`, `leaflet.markercluster`, `@types/leaflet`, `@types/leaflet.markercluster`.

#### Server & Tests (`/server`)

- `server/tests/search-page.test.ts` — 13 unit/integration tests for search, navigation, formatters, and geolocation.
- `server/tests/run-all.ts` — Updated test runner to include `tests/search-page.test.ts`.

#### Documentation (`/docs`)

- `docs/PROGRESS.md` — Appended Phase 5 implementation and verification records.

---

### Phase 5 Verification Checklist & Results

| Step    | Verification Task              | Expected Result                                                      | Actual Result                                                  | Status  |
| :------ | :----------------------------- | :------------------------------------------------------------------- | :------------------------------------------------------------- | :-----: |
| Step 1  | Search Page Tests              | 13 tests for placeholder, navigation, formatters, PIN string, bounds | `13 passed, 0 failed` in `server/tests/search-page.test.ts`    | ✅ PASS |
| Step 2  | Full Test Suite Regression     | All 4 test suites execute cleanly                                    | **77 passed, 0 failed** across 4 suites                        | ✅ PASS |
| Step 3  | Search Placeholder Exact Match | Placeholder reads `Search by city, locality or PIN code`             | Verified exact match in `HomePage.tsx` and `LocationSearchBar` | ✅ PASS |
| Step 4  | Navbar Link Update             | Map Search link navigates to `/search`                               | Verified `to="/search"` in `Navbar.tsx`                        | ✅ PASS |
| Step 5  | Two-Panel Layout               | Results list on left, Leaflet map on right                           | Verified responsive layout in `SearchPage.tsx`                 | ✅ PASS |
| Step 6  | Mobile View Toggle             | List/Map toggle switches views without duplicate maps                | Verified mobile toggle state and layout                        | ✅ PASS |
| Step 7  | Leaflet Marker Clustering      | Markers clustered with custom price pills                            | `L.markerClusterGroup` with emerald/teal price pills           | ✅ PASS |
| Step 8  | Geolocation Control            | "Use my location" button with error resilience                       | Verified geolocation handler and error messages                | ✅ PASS |
| Step 9  | TypeScript Typecheck           | `npm run typecheck` across client and server                         | 0 compiler errors across monorepo                              | ✅ PASS |
| Step 10 | ESLint v9 Check                | `npm run lint` across monorepo                                       | 0 errors, 0 warnings across all files                          | ✅ PASS |
| Step 11 | Prettier Format Check          | `npm run format:check`                                               | "All matched files use Prettier code style!"                   | ✅ PASS |
| Step 12 | Production Build               | `npm run build` compiles server and Vite client bundle               | Server compiled to `dist/`, Vite bundled client SPA in 5.35s   | ✅ PASS |
| Step 13 | Live Health Probe              | `GET /api/health` returns HTTP 200                                   | Returned `HTTP 200` with `{"success": true, ...}`              | ✅ PASS |
| Step 14 | Client HTTP Probe              | `GET http://localhost:5173/search` returns HTTP 200                  | Returned `HTTP 200`                                            | ✅ PASS |

---

## 7. Phase 6: Search Filter Panel & Canonical URL State

### Phase 6 Objectives

1. Build a fully responsive filter panel on `/search` preserving the existing EstatePulse emerald theme, navbar, and design language.
2. Segmented Buy/Rent toggle (`listingType=SALE` vs `listingType=RENT`), dynamically adjusting budget presets and clearing incompatible price ranges.
3. Budget filtering with reusable INR parser (`parseInrAmount`) and compact INR formatter (`formatInrCompact`), supporting presets (Buy: Under ₹25L to ₹2Cr+; Rent: Under ₹10K to ₹1L+) and custom inputs with validation (`min <= max`).
4. Multi-select property types (`APARTMENT`, `HOUSE`, `VILLA`, `PLOT`, `COMMERCIAL`).
5. Bedroom filter (1, 2, 3, 4+ BHK) dynamically disabled and cleared from state/URL when selected property types are strictly `PLOT` and/or `COMMERCIAL`. Enabled when residential types are present.
6. Built-up area min/max range in sq ft with non-negative and `min <= max` validation.
7. Live Amenities checklist dynamically fetched from database API (`GET /api/amenities`) with search filter and strict AND matching semantics.
8. Sort ordering (`newest`, `price_asc`, `price_desc`, `area`).
9. Canonical Search State (`SearchState`):
   - Single pure TypeScript state definition in `client/src/features/search/search-state.ts`.
   - Pure functions: `parseSearchStateFromUrl`, `serializeSearchStateToUrl`, `normalizeSearchState`, `buildListingsRequestParams`, `buildMapRequestParams`, `getActiveFilterChips`, `areBedroomsApplicable`.
10. Active Filter Chips row with individual `x` removal callbacks updating only the specific filter.
11. "Clear all" action resetting optional filters, amenities, bedrooms, budgets, area, non-default sort, resetting `listingType` to `SALE`, while strictly **preserving search keyword `q` and map viewport**.
12. Leaflet Map Viewport Synchronization (`LeafletMap.tsx`):
    - Initial viewport restoration from URL parameters (`minLat`, `minLng`, `maxLat`, `maxLng`, `zoom`).
    - Debounced `moveend` emitting `onViewportChange(viewport)` with `replace: true` URL updates to prevent history clutter.
    - Programmatic movement guard preventing feedback loops.
13. Centralized Custom Hook (`usePropertySearch.ts`):
    - Coordinated TanStack Query hooks with `placeholderData: (prev) => prev` eliminating UI flicker.
    - Cached amenities catalog (`staleTime: 10m`).
14. Backend Amenities Catalog Endpoint:
    - Implemented `GET /api/amenities` returning `{ success: true, data: { amenities } }` with graceful fallback to standard 22 catalog amenities.
15. Automated Testing Expansion:
    - Authored `server/tests/search-filters.test.ts` (25 tests) covering all 20 individual filter scenarios, chip removal, backend amenities endpoint, and frontend component integrity.
    - Unified test runner now executes **95 automated tests** across 5 suites with 0 failures.

---

### Files Created and Modified in Phase 6

#### Client (`/client`)

- `client/src/features/search/search-state.ts` — Canonical search state interfaces, budget presets, INR parser/formatter, normalization logic, URL serializer/parser, request query builders, and active filter chip generator.
- `client/src/features/search/usePropertySearch.ts` — Centralized custom React hook managing listings, map markers, and amenities catalog TanStack queries with flicker elimination.
- `client/src/components/SearchFilters.tsx` — Complete responsive filter panel with segmented Buy/Rent, BHK buttons, budget presets, custom INR inputs, property types, area range, live amenities search checklist, sort dropdown, active chips, and Clear All action.
- `client/src/components/LeafletMap.tsx` — Enhanced Leaflet map with `initialBounds`, `initialZoom`, `onViewportChange` callback on debounced `moveend`, and programmatic movement guards.
- `client/src/pages/SearchPage.tsx` — Refactored to use canonical `SearchState`, `usePropertySearch`, accurate result count formatting (`128 properties found` / `1 property found` / `No properties found`), and viewport URL synchronization.

#### Server & Tests (`/server`)

- `server/src/routes/amenity.routes.ts` — Implemented `GET /api/amenities` with database querying and 22-item catalog fallback.
- `server/src/app.ts` — Registered `/api/amenities` route.
- `server/tests/search-filters.test.ts` — 25 unit/integration tests covering all 20 filter scenarios, chip handlers, backend amenities API, and architecture integrity.
- `server/tests/run-all.ts` — Registered `tests/search-filters.test.ts` in the unified runner.

#### Documentation (`/docs`)

- `docs/API.md` — Added Section 5 documenting `GET /api/amenities` endpoint, caching rules, and response structure.
- `docs/PROGRESS.md` — Appended Phase 6 implementation and verification records.

---

### Phase 6 Verification Checklist & Results

| Step    | Verification Task                 | Expected Result                                                          | Actual Result                                                  | Status  |
| :------ | :-------------------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------- | :-----: |
| Step 1  | 20 Filter Test Scenarios          | All 20 mandatory filter tests pass                                       | `20 passed, 0 failed` in `server/tests/search-filters.test.ts` | ✅ PASS |
| Step 2  | Backend Amenities API Test        | `GET /api/amenities` returns HTTP 200 with catalog                       | `1 passed, 0 failed` in `server/tests/search-filters.test.ts`  | ✅ PASS |
| Step 3  | Filter Chips & Handlers Test      | Active chips generated with proper removal callbacks                     | `1 passed, 0 failed` in `server/tests/search-filters.test.ts`  | ✅ PASS |
| Step 4  | Frontend Architecture Integrity   | SearchFilters, LeafletMap, SearchPage match requirements                 | `3 passed, 0 failed` in `server/tests/search-filters.test.ts`  | ✅ PASS |
| Step 5  | Unified Test Suite Regression     | All 5 test suites execute cleanly                                        | **95 passed, 0 failed** across 5 suites                        | ✅ PASS |
| Step 6  | Buy / Rent Toggle                 | Segmented control switches SALE/RENT and updates budget presets          | Verified `listingType` state, presets, and URL sync            | ✅ PASS |
| Step 7  | Bedroom Applicability Enforcement | Bedrooms disabled for PLOT / COMMERCIAL, enabled for residential         | Verified `areBedroomsApplicable` logic and UI disabled state   | ✅ PASS |
| Step 8  | INR Parser & Formatter            | Correctly handles `45L`, `1.5Cr`, `25k`, thousands, lakhs, crores        | Verified `parseInrAmount` and `formatInrCompact`               | ✅ PASS |
| Step 9  | Result Count Formatting           | `128 properties found` / `1 property found` / `No properties found`      | Verified dynamic pluralization and empty handling              | ✅ PASS |
| Step 10 | Clear All Filter Preservation     | Resets optional filters & listingType=SALE, preserves `q` and map bounds | Verified in `handleClearAll` and unit test Scenario 19         | ✅ PASS |
| Step 11 | TypeScript Typecheck              | `npm run typecheck` across client and server                             | 0 compiler errors across monorepo                              | ✅ PASS |
| Step 12 | ESLint v9 Check                   | `npm run lint` across monorepo                                           | 0 errors, 0 warnings across all files                          | ✅ PASS |
| Step 13 | Prettier Format Check             | `npm run format:check`                                                   | "All matched files use Prettier code style!"                   | ✅ PASS |
| Step 14 | Production Build                  | `npm run build` compiles server and Vite client bundle                   | Server compiled to `dist/`, Vite bundled client SPA in 6.19s   | ✅ PASS |

---

## 8. Phase 7: Property Details, Submission Wizard & My Listings Dashboard

### Phase 7 Objectives & Implementation Summary

1. **Property Details Page (`/property/:id`)**:
   - Displays all property fields: `PRP-XXXXXX` property code, title, propertyType, listingType, formatted INR price (`formatDisplayPrice`), nullable beds/baths/builtUpAreaSqft safely handled for Plot/Commercial, description, full structured address, exact GPS coordinates, formatted posted date, and atomic view count.
   - **Image Gallery & Modal Lightbox**: Cover photo hero banner with thumbnail side grid; fullscreen modal lightbox with prev/next/close, image counter (`1 of 5`), keyboard navigation (`Escape`, `ArrowLeft`, `ArrowRight`), and fallback image on broken URLs. Zero internal filesystem paths leaked.
   - **Amenities**: Catalog displayed with corresponding Lucide icons (Waves, Dumbbell, Shield, Zap, Car, Wifi, Video, Smile, etc.).
   - **Exact-Location Mini Map**: Embedded Leaflet/OSM mini-map centered at exact DB coordinates, custom bouncing pin marker, OpenStreetMap attribution, direct external links to Google Maps and OpenStreetMap.
   - **Similar Listings**: Queries `/api/listings/:id/similar` (same locality/city/type, approved only, excludes current listing).
   - **Favorite Action**: Optimistic toggle via `/api/favorites/:id` with automatic rollback on error; redirects unauthenticated visitors to `/login` with return path.
   - **Share Action**: Native Web Share API (`navigator.share`) with fallback clipboard copy and visual confirmation feedback.
   - **Contact Privacy Card**: Strict server- and UI-enforced privacy guard. Unauthenticated visitors see "Log in to view contact" linking to `/login` with return state; authenticated users see representative name, role, phone (`tel:`), and email (`mailto:`). Zero contact phone/email leaked to visitors in API payloads.

2. **Multi-Step Property Submission Wizard (`/list-property`, `/owner/listings/create`)**:
   - Navbar "List Property" button connects to wizard for `OWNER` / `ADMIN`, redirects unauthenticated visitors to `/login` with return path, blocks `SEEKER` with `/unauthorized`.
   - 7 Steps with progress bar, step indicators, back/continue navigation, inline error validation, and form state preservation:
     - **Step 1: Basic Info** (title, propertyType, listingType, price in INR with compact preview).
     - **Step 2: Property Details** (bedrooms, bathrooms, built-up area in sqft, description; bedrooms/bathrooms disabled for Plot/Commercial).
     - **Step 3: Location & Draggable Pin** (address, locality, city, state, PIN code; Leaflet map with draggable pin; India bounds `6.0° - 38.0° N`, `68.0° - 98.0° E`; reverse geocoding via `/api/locations/reverse-geocode` with debounce and cancellation without clobbering manual input).
     - **Step 4: Amenities** (live catalog fetched from `/api/amenities` with search filter and multi-select).
     - **Step 5: Photos** (drag-and-drop + file picker, 5MB limit, JPG/PNG/WebP, cover photo selector, reordering, removal).
     - **Step 6: Contact Details** (prefilled from user profile, contactRole, phone, email, privacy reminder).
     - **Step 7: Review & Submit** (summary cards with Edit jump links, submit spinner, status set to `PENDING`, server-derived `ownerId`, uploads images sequentially, redirects to `/my-listings`).

3. **Edit Listing Workflow (`/owner/listings/:id/edit`)**:
   - Prefills all 7 wizard steps from `GET /api/listings/:id`.
   - Preserves existing images with options to add new photos, reorder, or delete existing photos.
   - Ownership checked on backend; mutations reset status to `PENDING` for administrative re-moderation.

4. **My Listings Dashboard (`/my-listings`)**:
   - Fetches owner listings via `GET /api/listings/my/listings`.
   - Filter tabs: `All`, `Approved`, `Pending`, `Rejected`, `Sold / Rented`.
   - Status badges: `APPROVED` (Green), `PENDING` (Amber), `REJECTED` (Red with saved `rejectionReason`), `SOLD_OR_RENTED` (Blue/Slate: "Marked Sold" for SALE, "Marked Rented" for RENT).
   - Actions: View Details (`/property/:id`), Edit (`/owner/listings/:id/edit`), Mark Sold / Rented (modal confirmation, calls `PATCH /api/listings/:id/status`), Delete (modal confirmation, calls `DELETE /api/listings/:id` with image file cleanup).

5. **Backend Endpoints & Multi-Owner Security**:
   - Implemented `GET /api/listings/my/listings`, `GET /api/listings/:id/similar`, `PATCH /api/listings/:id/status`, `DELETE /api/listings/:id/images/:imageId`, `PUT /api/listings/:id/images/reorder`, `GET /api/locations/reverse-geocode`, `GET/POST/DELETE /api/favorites/*`.
   - India geographic coordinates validation (lat: 6.0–38.0, lng: 68.0–98.0).
   - Multi-owner security boundaries: Owner 1 cannot edit/delete/mark sold/reorder images on Owner 2's listing (`HTTP 403 Forbidden`). Seekers cannot mutate listings (403). Mass-assignment cannot bypass moderation or hijack ownership.

6. **Automated Test Suite Expansion**:
   - Authored `server/tests/property-workflow.test.ts` (50 automated tests).
   - Unified test runner now executes **145 automated tests** across 6 test suites with 0 failures!

---

### Files Created and Modified in Phase 7

#### Client (`/client`)

- `client/src/pages/PropertyDetailPage.tsx` — Complete property details page with image gallery, modal lightbox, amenity icons, Leaflet mini-map, similar listings, favorite toggle, share button, and server-enforced contact privacy card.
- `client/src/pages/ListPropertyPage.tsx` — 7-step property submission and edit wizard with draggable Leaflet marker, reverse geocoding, live amenities catalog, image dropzone, review step, and submission spinner.
- `client/src/pages/MyListingsPage.tsx` — Owner listings management dashboard with status filter tabs, status badges (`APPROVED`, `PENDING`, `REJECTED`, `SOLD_OR_RENTED`), Mark Sold / Rented modal, and Delete confirmation modal.
- `client/src/components/Navbar.tsx` — Updated "List Property" button handler with authentication and role-based routing (`/list-property` for owners, `/unauthorized` for seekers, `/login` with return path for visitors). Added "My Listings" and "List New Property" links to owner dropdown.
- `client/src/App.tsx` — Registered routes for `/property/:id`, `/list-property`, `/owner/listings/create`, `/owner/listings/:id/edit`, and `/my-listings`.
- `client/src/types/listing.types.ts` — Added `'SOLD_OR_RENTED'` status, `rejectionReason`, `owner`, `updatedAt`, and flexible `AmenityItem`.
- `client/src/lib/api.ts` — Added `patch` method and updated request handlers so that `FormData` payloads omit manual `Content-Type` headers and are not JSON-stringified.
- `client/src/vite-env.d.ts` — Added Lucide icon typings for amenity and gallery icons.

#### Server & Tests (`/server`)

- `server/src/validations/listing.validation.ts` — Updated `latitude` (6.0 to 38.0) and `longitude` (68.0 to 98.0) to enforce strict India geographic bounds.
- `server/src/routes/location.routes.ts` — Added `GET /api/locations/reverse-geocode` with India bounds validation, 1-hour cache, and OpenStreetMap Nominatim lookup.
- `server/src/routes/listing.routes.ts` — Added `GET /api/listings/my/listings`, `GET /api/listings/:id/similar`, `PATCH /api/listings/:id/status`, `DELETE /api/listings/:id/images/:imageId`, `PUT /api/listings/:id/images/reorder`.
- `server/src/routes/favorite.routes.ts` — Created favorites route (`GET /:listingId/status`, `POST /:listingId`, `DELETE /:listingId`, `GET /`).
- `server/src/app.ts` — Mounted `/api/favorites` route.
- `server/tests/property-workflow.test.ts` — 50 comprehensive unit/integration tests covering details, wizard, dashboard, and 2-owner security boundary isolation.
- `server/tests/run-all.ts` — Registered `tests/property-workflow.test.ts` in the unified runner.

#### Documentation (`/docs`)

- `docs/API.md` — Documented all new listing endpoints, reverse geocoding, favorites API, India boundary constraints, and contact privacy rules.
- `docs/PROGRESS.md` — Recorded Phase 7 implementation milestone and verified results.

---

### Phase 7 Verification Checklist & Results

| Step    | Verification Task                     | Expected Result                                                             | Actual Result                                                                | Status  |
| :------ | :------------------------------------ | :-------------------------------------------------------------------------- | :--------------------------------------------------------------------------- | :-----: |
| Step 1  | Property Details Endpoints            | GET /api/listings/:id, privacy masking, atomic viewCount, 404 on unapproved | `7 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 2  | Similar Listings Endpoint             | Matches locality/city/type, excludes current, approved only                 | `3 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 3  | Favorites Endpoints                   | Status check, idempotent add, delete, auth required                         | `5 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 4  | Property Submission Wizard (Create)   | 401 unauth, 403 seeker, 201 owner with PENDING status & India geo bounds    | `6 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 5  | Edit Listing Workflow                 | Ownership check, 403 for other owners, status resets to PENDING             | `4 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 6  | My Listings Dashboard                 | Returns owner's listings only, status tabs, pagination                      | `4 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 7  | Status Updates & Moderation           | Owner can mark SOLD_OR_RENTED, CANNOT self-approve (403), Admin approval    | `5 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 8  | Delete Listing & Images Security      | Owner A cannot delete/reorder Owner B items (403), file cleanup on delete   | `6 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 9  | Location Reverse Geocoding API        | India bounds check (400 for out-of-bounds), graceful caching fallback       | `3 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 10 | Frontend Contracts & Component Verify | Lightbox, Leaflet pin, reverse geocode, tabs, modals, Navbar routes         | `5 passed, 0 failed` in `server/tests/property-workflow.test.ts`             | ✅ PASS |
| Step 11 | Full Test Suite Regression            | All 6 test suites execute cleanly                                           | **145 passed, 0 failed** across 6 suites                                     | ✅ PASS |
| Step 12 | TypeScript Typecheck                  | `npm run typecheck` across client and server                                | 0 compiler errors across monorepo                                            | ✅ PASS |
| Step 13 | ESLint v9 Check                       | `npm run lint` across monorepo                                              | 0 errors, 0 warnings across all files                                        | ✅ PASS |
| Step 14 | Prettier Format Check                 | `npm run format:check`                                                      | "All matched files use Prettier code style!"                                 | ✅ PASS |
| Step 15 | Production Build                      | `npm run build` compiles server and Vite client bundle                      | Server compiled to `dist/`, Vite bundled client SPA in 5.21s with gzip sizes | ✅ PASS |

---

## 9. Phase 8: Home Page Cleanup, Featured Properties & Admin System Health

### Phase 8 Objectives & Implementation Summary

1. **Remove Backend Health Monitor from Public View**:
   - Removed `<ApiHealthStatus />` from the public home page (`HomePage.tsx`).
   - Kept working health-check functionality intact on `GET /api/health` and `GET /api/health/db`.
   - Moved the live health monitor to an admin-only diagnostics page at `/admin/system`.

2. **Accurate Map Search Copy**:
   - Inspected home page hero section and eliminated the unsupported claim _"view neighborhood boundaries"_.
   - Replaced with accurate description: **"Explore properties by location with interactive map search."**
   - Preserved hero layout, search bar, button styling, colors, and responsive design.

3. **Featured Properties Section**:
   - Replaced the health monitor area with a dynamic **Featured Properties** section.
   - Fetches real approved listings via `GET /api/listings?pageSize=6&sort=newest` using TanStack Query (`staleTime: 5m`).
   - Displays up to 6 properties using the canonical `PropertyCard` component, showing cover images, title, price, locality/city, listing type, property type, and specs.
   - Each card links directly to `/property/:id`.
   - Added a **"View all properties"** link navigating to `/search`.
   - Resilient UI states: 6x `PropertyCardSkeleton` during loading, graceful empty state when no listings exist, and error state with retry action.

4. **Browse by City Section**:
   - Added a dedicated **Browse by City** section featuring India's top tech metros: **Bengaluru**, **Hyderabad**, and **Pune**.
   - Each city card routes to `/search?q=<city>` using `encodeURIComponent` (`/search?q=Bengaluru`, `/search?q=Hyderabad`, `/search?q=Pune`).
   - Clean, keyboard-navigable cards showing state tags and descriptions without fabricated property counts.

5. **Admin System Diagnostics (`/admin/system` & `/api/admin/system`)**:
   - Created `client/src/pages/AdminSystemPage.tsx` restricted exclusively to `ADMIN` users via `ProtectedRoute`.
   - Reuses `ApiHealthStatus` to show API health status, last check time, and error details.
   - Added host process diagnostics: database engine readiness, uptime, heap memory usage, and runtime environment.
   - Added **System Health** navigation card in `client/src/pages/AdminDashboardPage.tsx` pointing to `/admin/system`.
   - Implemented backend endpoint `GET /api/admin/system` enforced by `requireAuth` and `requireRole(Role.ADMIN)` (`HTTP 401` for anonymous visitors, `HTTP 403` for `SEEKER` and `OWNER`).

6. **Automated Test Expansion**:
   - Authored `server/tests/homepage-cleanup.test.ts` (13 tests) covering health endpoints, admin system authorization, copy accuracy, featured properties, city links, and protected routing.
   - Unified test suite now runs **158 automated tests** across 7 suites with 0 failures!

---

### Files Created and Modified in Phase 8

#### Client (`/client`)

- `client/src/pages/HomePage.tsx` — Removed `ApiHealthStatus`, updated hero copy to remove neighborhood boundaries claim, added Featured Properties section querying real listings API, and added Browse by City section.
- `client/src/pages/AdminSystemPage.tsx` — Created admin-only system health and diagnostics page with embedded `ApiHealthStatus`, process uptime, memory metrics, and database status.
- `client/src/pages/AdminDashboardPage.tsx` — Added System Health card linking directly to `/admin/system`.
- `client/src/App.tsx` — Registered `/admin/system` route wrapped in `<ProtectedRoute roles={['ADMIN']}>`.
- `client/src/vite-env.d.ts` — Added ambient declarations for Lucide icons `Database` and `Cpu`.

#### Server & Tests (`/server`)

- `server/src/routes/admin.routes.ts` — Created admin routes with `GET /api/admin/system` protected by `requireAuth` and `requireRole(Role.ADMIN)`.
- `server/src/app.ts` — Mounted `/api/admin` router.
- `server/tests/property-workflow.test.ts` — Hardened type assertions for test runner compatibility.
- `server/tests/homepage-cleanup.test.ts` — 13 automated tests verifying health regression, admin authorization, home page cleanup, copy accuracy, and admin routing.
- `server/tests/run-all.ts` — Registered `tests/homepage-cleanup.test.ts`.

#### Documentation (`/docs`)

- `docs/API.md` — Documented `GET /api/admin/system` under System Health Probes & Administration.
- `docs/PROGRESS.md` — Recorded Phase 8 milestone and verified test metrics.

---

### Phase 8 Verification Checklist & Results

| Step    | Verification Task                    | Expected Result                                                           | Actual Result                                                                | Status  |
| :------ | :----------------------------------- | :------------------------------------------------------------------------ | :--------------------------------------------------------------------------- | :-----: |
| Step 1  | Public Home Page Health Monitor      | Public home page no longer imports or renders ApiHealthStatus             | Verified in `HomePage.tsx` & `tests/homepage-cleanup.test.ts`                | ✅ PASS |
| Step 2  | Copy Accuracy & Hero Cleanup         | "view neighborhood boundaries" removed; accurate map search wording added | Verified exact phrasing in `HomePage.tsx` & test suite                       | ✅ PASS |
| Step 3  | Featured Properties Integration      | Fetches from `/listings?pageSize=6&sort=newest`, links to `/property/:id` | Verified TanStack Query, `PropertyCard`, skeletons, and empty/error states   | ✅ PASS |
| Step 4  | View All Properties Action           | "View all properties" links directly to `/search`                         | Verified `<Link to="/search">` in `HomePage.tsx`                             | ✅ PASS |
| Step 5  | Browse by City Links                 | Bengaluru, Hyderabad, Pune link to `/search?q=<city>` with URL encoding   | Verified `encodeURIComponent` links in `HomePage.tsx`                        | ✅ PASS |
| Step 6  | Backend Admin Endpoint Authorization | Anonymous 401, Seeker 403, Owner 403, Admin 200 on `/api/admin/system`    | `4 passed, 0 failed` in `server/tests/homepage-cleanup.test.ts`              | ✅ PASS |
| Step 7  | Frontend Admin Route Protection      | `/admin/system` protected with `roles={['ADMIN']}` in React Router        | Verified in `App.tsx` & `tests/homepage-cleanup.test.ts`                     | ✅ PASS |
| Step 8  | Admin Dashboard Link                 | Admin dashboard contains a System Health card linking to `/admin/system`  | Verified in `AdminDashboardPage.tsx`                                         | ✅ PASS |
| Step 9  | Existing Health Check Regression     | `GET /api/health` and `GET /api/health/db` continue to return HTTP 200    | Verified in `server/tests/homepage-cleanup.test.ts`                          | ✅ PASS |
| Step 10 | Unified Test Runner Regression       | All 7 test suites pass without errors                                     | **158 passed, 0 failed** across 7 suites                                     | ✅ PASS |
| Step 11 | TypeScript Typecheck                 | `npm run typecheck` across client and server workspaces                   | 0 compiler errors across monorepo                                            | ✅ PASS |
| Step 12 | ESLint v9 Check                      | `npm run lint` across monorepo                                            | 0 errors, 0 warnings across all files                                        | ✅ PASS |
| Step 13 | Prettier Format Check                | `npm run format:check`                                                    | "All matched files use Prettier code style!"                                 | ✅ PASS |
| Step 14 | Production Build                     | `npm run build` compiles server and Vite client bundle                    | Server compiled to `dist/`, Vite bundled client SPA in 5.66s with gzip sizes | ✅ PASS |

---

## 9. Phase 9: End-to-End Debug and Fix: Listings API + Blank Map

### 1. Root Cause Analysis

1. **Network Root Cause (`Failed to fetch`)**:
   - The Vite client was configured with `VITE_API_BASE_URL` rather than `VITE_API_URL`, and the API client had no URL normalization logic to guard against duplicate `/api/api` paths or missing `/api` prefixes.
   - The dev servers were initially run inside the standard Windows sandbox without port elevation, isolating localhost sockets from host browser access.
2. **Database Root Cause (`PrismaClientInitializationError`)**:
   - Docker Desktop is not installed on this Windows workstation (`The term 'docker' is not recognized`). Port 5432 had no active PostgreSQL database process accepting connections, causing Prisma to throw connection errors on listing endpoints.
   - `server/prisma/seed.ts` contained TypeScript strict-null-checks compiler errors (`TS2322`, `TS18048`, `TS2345`) that blocked the seed script from executing.
3. **Interactive Map Root Cause (Blank Map)**:
   - In Leaflet, initializing inside a flexible layout without calling `map.invalidateSize()` leaves the internal map canvas at 0x0 dimensions, preventing OpenStreetMap tiles from rendering.
   - Leaflet default marker icon asset paths were not mapped to Vite's bundled images, leading to broken icon image URLs in Vite builds.
   - Prisma Decimal fields for latitude, longitude, and price were serialized as strings rather than numbers, causing strict coordinate validation to skip markers.

---

### 2. Database Architecture & Verification

- **PostgreSQL Runtime**: Deployed native PostgreSQL 16 cluster via `embedded-postgres` listening on `127.0.0.1:5432`.
- **Automatic Development Bootstrap**: Hardened `server/src/server.ts` to probe port 5432 on startup; if offline in development, it automatically boots embedded PostgreSQL before starting Express.
- **Prisma Migrations Applied**:
  - `20261028000000_init_estatepulse`
  - `20261029000000_add_refresh_sessions`
- **Database Listing Counts**:
  - **Total Listings**: `210`
  - **APPROVED Listings**: `171`
- **Idempotency**: Re-running `npm run db:seed` verified 100% idempotent; counts remained strictly at 210 total and 171 approved.

---

### 3. API Endpoints & Live Verification

#### `GET /api/listings`

- **HTTP Status**: `HTTP/1.1 200 OK`
- **Content-Type**: `application/json; charset=utf-8`
- **Response Evidence**:
  ```json
  {
    "success": true,
    "data": {
      "listings": [
        {
          "id": "cmvsn4dp7015rv3uwawhyt1x1",
          "propertyCode": "PRP-000210",
          "title": "3 BHK Apartment for Rent in Hebbal",
          "propertyType": "APARTMENT",
          "listingType": "RENT",
          "price": 52000,
          "bedrooms": 3,
          "bathrooms": 2,
          "builtUpAreaSqft": "1800",
          "locality": "Hebbal",
          "city": "Bengaluru",
          "state": "Karnataka",
          "pinCode": "560024",
          "latitude": 13.0336,
          "longitude": 77.5892,
          "contactName": "Rajesh Sharma",
          "contactRole": "OWNER",
          "contactPhone": null,
          "contactEmail": null,
          "status": "APPROVED",
          "viewCount": 85
        }
      ],
      "pagination": { "page": 1, "pageSize": 20, "totalCount": 171, "totalPages": 9 }
    }
  }
  ```

#### `GET /api/listings/map`

- **HTTP Status**: `HTTP/1.1 200 OK`
- **Response Evidence**:
  ```json
  {
    "success": true,
    "data": {
      "markers": [
        {
          "id": "cmvsn4amp0013v3uw8umm7ntc",
          "propertyCode": "PRP-000001",
          "title": "3 BHK House for Sale in Kondapur",
          "price": 13000000,
          "listingType": "SALE",
          "propertyType": "HOUSE",
          "latitude": 17.4633,
          "longitude": 78.3526
        }
      ],
      "totalFound": 171,
      "isTruncated": false,
      "cap": 500
    }
  }
  ```

#### CORS Preflight (`OPTIONS /api/listings`)

- **HTTP Status**: `HTTP/1.1 204 No Content`
- **Access-Control-Allow-Origin**: `http://localhost:5173`
- **Access-Control-Allow-Credentials**: `true`
- **Access-Control-Allow-Methods**: `GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS`
- **Access-Control-Allow-Headers**: `Content-Type,Authorization,X-Requested-With,Accept`

---

### 4. Configuration & Client Fixes

- **`VITE_API_URL` Support**: Updated `client/.env` and `client/.env.example` with `VITE_API_URL=http://localhost:5000/api` (with fallback to `VITE_API_BASE_URL`).
- **URL Normalization**: Created `normalizeApiUrl(baseUrl, endpoint)` in `client/src/lib/api.ts` to prevent duplicate `/api/api` paths or omitted `/api` prefixes.
- **Typed Error Classification**:
  - `NetworkError`: Clear message when backend is offline without exposing stack traces.
  - `HttpError`: Exposes status codes and server-provided error messages.
  - `InvalidResponseError`: Handles malformed JSON payloads.
  - `RequestAbortError`: Excluded from user-facing error banners to avoid flash errors on abort/navigation.
- **Leaflet Map Lifecycle**:
  - Configured Vite asset imports for Leaflet default marker icons (`markerIcon2x`, `markerIcon`, `markerShadow`).
  - Added `ResizeObserver` and `map.invalidateSize()` after mount, on container resize, and when toggling mobile view.
  - Set explicit `min-h-[400px]` across container hierarchy.
  - Coordinated numeric Decimal conversions for coordinates and price.

---

### 5. Files Changed

- `client/.env` — Added `VITE_API_URL`.
- `client/.env.example` — Added `VITE_API_URL`.
- `client/src/lib/api.ts` — Added URL normalization, typed error classes (`NetworkError`, `HttpError`, `InvalidResponseError`, `RequestAbortError`), and safe dev logging.
- `client/src/components/LeafletMap.tsx` — Added default marker asset resolution, `ResizeObserver`, `map.invalidateSize()`, coordinate range validation, and `min-h-[400px]`.
- `client/src/pages/SearchPage.tsx` — Updated error handling to suppress abort errors, display friendly network error messages, and support mobile view visibility synchronization.
- `server/package.json` — Added `embedded-postgres` devDependency.
- `server/scripts/embedded-pg.mjs` — Embedded PostgreSQL service bootstrap script.
- `server/src/server.ts` — Port 5432 readiness check and embedded PostgreSQL auto-spawn.
- `server/src/app.ts` — CORS preflight and allowed headers configuration.
- `server/src/routes/listing.routes.ts` — Decimal to number conversions for latitude, longitude, and price.
- `server/prisma/seed.ts` — Fixed TypeScript strict-null-checks errors.
- `server/tests/listings-debug-and-map.test.ts` — 15 automated regression tests.
- `server/tests/run-all.ts` — Registered `listings-debug-and-map.test.ts`.
- `docs/PROGRESS.md` — Updated with complete Phase 9 diagnostic and verification report.

---

### 6. Verification Checklist & Results

| Step    | Verification Task                    | Expected Result                                                  | Actual Result                                                         | Status  |
| :------ | :----------------------------------- | :--------------------------------------------------------------- | :-------------------------------------------------------------------- | :-----: |
| Step 1  | PostgreSQL Connectivity              | PostgreSQL 16 accepts connections on 127.0.0.1:5432              | Connected on port 5432; migrations deployed                           | ✅ PASS |
| Step 2  | Database Seed Idempotency            | Exactly 210 listings seeded, 171 approved, rerun-safe            | Verified via direct Prisma count: 210 total, 171 approved             | ✅ PASS |
| Step 3  | Listings Endpoint (`GET /listings`)  | HTTP 200, 20 items/page, 171 total, masked contacts for visitors | Verified via curl.exe; HTTP 200 with full pagination metadata         | ✅ PASS |
| Step 4  | Map Endpoint (`GET /listings/map`)   | HTTP 200, 171 markers, cap 500, numeric coordinates & price      | Verified via curl.exe; HTTP 200 with valid latitude, longitude, price | ✅ PASS |
| Step 5  | CORS Preflight (`OPTIONS /listings`) | HTTP 204 with matching origin `http://localhost:5173`            | Verified via curl.exe; HTTP 204 with credentials & methods            | ✅ PASS |
| Step 6  | API Base URL Normalization           | Avoids duplicate `/api/api` and handles missing `/api`           | Verified in `tests/listings-debug-and-map.test.ts`                    | ✅ PASS |
| Step 7  | Error Classification                 | NetworkError, HttpError, InvalidResponseError, RequestAbortError | Verified in `tests/listings-debug-and-map.test.ts`                    | ✅ PASS |
| Step 8  | Map Marker Coordinate Validation     | Rejects NaN, strings, out-of-bounds coordinates                  | Verified in `tests/listings-debug-and-map.test.ts`                    | ✅ PASS |
| Step 9  | Unified Test Runner Regression       | All 8 test suites pass without errors                            | **173 passed, 0 failed** across 8 suites                              | ✅ PASS |
| Step 10 | TypeScript Typecheck                 | `npm run typecheck` across client and server                     | 0 compiler errors across monorepo                                     | ✅ PASS |
| Step 11 | ESLint v9 Check                      | `npm run lint` across monorepo                                   | 0 errors, 0 warnings across all files                                 | ✅ PASS |
| Step 12 | Prettier Format Check                | `npm run format:check`                                           | "All matched files use Prettier code style!"                          | ✅ PASS |
| Step 13 | Production Build                     | `npm run build` compiles server and bundles client               | Server compiled to `dist/`, Vite bundled client SPA in 4.43s          | ✅ PASS |
| Step 14 | Dev Server Execution                 | Client on :5173 and Server on :5000 running outside sandbox      | Both active and responding via curl                                   | ✅ PASS |

---

## 11. Phase 10: Home Page Interactivity, City Bounding, & Navigation Audit

### 1. Objectives & Scope

1. **Live City Cards**: Implement `GET /locations/cities` endpoint providing real-time count of APPROVED listings and center coordinates for Bengaluru, Hyderabad, and Pune. Make entire cards interactive with keyboard focus, hover states, and route directly to `/search?city=...` with auto-centered viewport.
2. **Feature Highlights Cards**: Wire "Dynamic Map Bounds" to `/search`, "Direct Enquiries" to context-aware destinations (`/search` for visitors, `/my-enquiries` for seekers), and "Admin Moderation & RBAC" with an "Open admin panel" shortcut for authenticated admins.
3. **Footer Clean-up & Wiring**: Replace development placeholder labels with production links (Map Search, List Property, Sign In, Register, About) and updated copyright line `© 2026 EstatePulse, MCA Project`.
4. **Navbar & Hero Interactivity**: Verify routing for "Map Search", "List Property", "Sign In", and "Explore Map", ensuring role-aware redirects.
5. **New Pages**: Created dedicated `/about` page and verified 404 / unauthorized handlers.
6. **Browser Verification & Screenshot Proof**: Captured screenshots verifying home page cards, city search results with clusters, and the About page.

---

### 2. Verification Checklist & Results

| Step | Verification Task | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| Step 1 | City Summary API (`GET /locations/cities`) | HTTP 200, returns counts: Bengaluru: 65, Hyderabad: 64, Pune: 42 | Verified via curl.exe; HTTP 200 with accurate live counts | ✅ PASS |
| Step 2 | City Card Click Navigation | Navigates to `/search?city=Bengaluru` with viewport fitted to city | Verified via CDP browser; loads 65 properties and 4 clusters | ✅ PASS |
| Step 3 | Feature Cards | Dynamic Map Bounds links to `/search`; Direct Enquiries routes contextually | Verified in DOM audit | ✅ PASS |
| Step 4 | Footer Links & Dev Label Removal | Placeholders removed; Map Search, List Property, Sign In, Register, About working | Verified in DOM audit and screenshot | ✅ PASS |
| Step 5 | About Page | Renders `/about` with academic MCA project architecture & specs | Verified at `/about`; screenshot captured | ✅ PASS |
| Step 6 | Regression Test Suite | Full suite passes cleanly (`npm test`) | 173/173 tests passed across all 8 suites | ✅ PASS |
| Step 7 | Strict Typecheck | `npm run typecheck` across client & server | 0 errors | ✅ PASS |


## Phase 10 — All-India Search & 36 States/UTs Expansion

| Step | Milestone | Execution Detail | Outcome | Status |
|---|---|---|---|---|
| Step 1 | Reference Data | Added `india-states.json` & helpers with all 28 states and 8 union territories | 36 states/UTs with bboxes, centroids, aliases | ✅ PASS |
| Step 2 | Database Expansion | Seeded 741 approved listings across 87 additional cities while preserving Bengaluru, Hyderabad & Pune | 912 total approved listings across 90 cities | ✅ PASS |
| Step 3 | Database Indexing | Added indexes on `state`, `(state, city)`, `(state, status)` and trigram GIN indexes | Fast querying across states, cities, and localities | ✅ PASS |
| Step 4 | Locations API | Implemented `/locations/states`, `/locations/cities`, and grouped typo-tolerant `/locations/suggest` | 100% compliant with alias resolution | ✅ PASS |
| Step 5 | Map at Country Scale | Added zoom-based server-side grid clustering (cap 500) and India bounds constraint | Fast nationwide clustering and map zooming | ✅ PASS |
| Step 6 | State & City UI | Added State and dependent City dropdowns to filters, URL sync, and "Browse by State" home grid | Intuitive navigation to any state/UT | ✅ PASS |
| Step 7 | Full Verification | Ran complete test suite (9 test files, 150+ unit/integration tests) and end-to-end probes | All test suites passing, servers active | ✅ PASS |

---

## Phase 11 — Property Booking and Reservation Module

### Phase 11 Objectives
1. Implement full-stack Property Booking & Reservation Module supporting `SEEKER`, `OWNER`, and `ADMIN` workflows.
2. PostgreSQL Schema & Migration:
   - Added enums `AvailabilityStatus` (`AVAILABLE`, `BOOKED`, `SOLD_OR_RENTED`), `BookingType` (`SALE_TOKEN`, `RENT_RESERVATION`), `BookingStatus` (`PENDING_OWNER`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED`), and `PaymentStatus` (`PENDING`, `MOCK_PAID`, `REFUNDED`).
   - Extended `Listing` with `availabilityStatus`, `bookedAt`, `bookingAmount`, `bookings Booking[]`.
   - Created `Booking` model with fields, foreign keys, indexes, and PostgreSQL partial unique index:
     `CREATE UNIQUE INDEX "unique_active_listing_booking" ON "bookings" ("listingId") WHERE "status" IN ('PENDING_OWNER', 'CONFIRMED');`
3. Backend Concurrency Protection & Transaction Integrity:
   - `SELECT ... FOR UPDATE` row-level PostgreSQL locking inside Prisma transactions.
   - 10 simultaneous requests benchmark verified: exactly 1 booking succeeds (HTTP 201) and 9 receive HTTP 409 Conflict.
4. Transactional Audit Logging & Email Notifications:
   - Automated notification emails and audit log entries generated for all state transitions (Created, Confirmed, Rejected, Cancelled, Completed).
5. Comprehensive Endpoints:
   - `POST /api/bookings`: Seeker booking creation with token/deposit payment simulation.
   - `GET /api/bookings/mine`: Seeker's own reservations.
   - `GET /api/bookings/received`: Owner's received reservations.
   - `GET /api/admin/bookings`: Admin platform-wide oversight.
   - `PATCH /api/bookings/:id/confirm`: Owner confirmation.
   - `PATCH /api/bookings/:id/reject`: Owner rejection (releases property, refunds token).
   - `PATCH /api/bookings/:id/cancel`: Seeker/Admin cancellation (releases property).
   - `PATCH /api/bookings/:id/complete`: Owner deal finalization (marks property `SOLD_OR_RENTED`).
6. Frontend Experience:
   - `BookingModal.tsx`: Step-by-step reservation with lease duration / token breakdown and mock payment gateway.
   - `PropertyDetailPage.tsx`: Availability status badges, dedicated reservation card, disabled state for owners/admins, and public contact privacy.
   - `MyBookingsPage.tsx`: Seeker reservation tracking with cancellation modal.
   - `MyListingsPage.tsx`: Owner tab switcher (`My Listings` vs `Received Bookings`) with confirm, reject, and complete actions.
   - `AdminBookingsPage.tsx`: Superadmin reservation dashboard with search, status filters, and admin cancel override.
   - `LeafletMap.tsx` & `PropertyCard.tsx`: Reserved (`🔒`) and Sold/Rented marker pills and badges.
   - `SearchFilters.tsx`: "Show Booked / Reserved Properties" toggle.
7. Verification & Quality Assurance:
   - All 10 backend test suites and 182 tests passing (0 failures).
   - Full client production build and TypeScript compilation passing cleanly with 0 errors.

| Step | Milestone | Execution Detail | Outcome | Status |
|---|---|---|---|---|
| Step 1 | Prisma Schema & Migration | Enums, Listing extensions, Booking model, partial unique index | Deployed via `prisma migrate deploy` | ✅ PASS |
| Step 2 | Backend Routes & Services | Booking endpoints, row locking, audit logs, email dispatch | Endpoints mounted and tested | ✅ PASS |
| Step 3 | Concurrency Benchmark | 10 simultaneous booking requests to a single property | Exactly 1 succeeded (201), 9 got 409 Conflict | ✅ PASS |
| Step 4 | Seeker Booking UI | `BookingModal.tsx` and reservation card in `PropertyDetailPage.tsx` | Validated and functional | ✅ PASS |
| Step 5 | Seeker Bookings Dashboard | `MyBookingsPage.tsx` with cancel reservation modal | Verified with clean UI | ✅ PASS |
| Step 6 | Owner Dashboard Tab | "Received Bookings" tab in `MyListingsPage.tsx` with confirm/reject/complete | Tested and operational | ✅ PASS |
| Step 7 | Admin Management | `AdminBookingsPage.tsx` with search, filter, and cancel override | Tested and operational | ✅ PASS |
| Step 8 | Full Test Suite Regression | Ran `server/tests/run-all.ts` covering 10 test files | 182/182 tests passing | ✅ PASS |
| Step 9 | Client Production Build | `tsc && vite build` | 0 errors; production bundle built cleanly | ✅ PASS |

