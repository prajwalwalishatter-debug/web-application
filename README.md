

# Real Estate Listing Platform with Map Search (PlotPin)

An MCA Final-Year Academic Project implementing a full-stack, multi-role real estate listing and discovery platform with interactive map search, role-based access control, server-side authorization, and moderation workflows.

---

## 1. Project Overview & Architecture

- **Frontend (`/client`)**: React 18, TypeScript (Strict Mode), Vite, Tailwind CSS, React Router v6, TanStack Query v5, Leaflet & OpenStreetMap.
- **Backend (`/server`)**: Node.js, Express.js, TypeScript (Strict Mode), Helmet, CORS, Express Rate Limiting, Zod validation, Centralized Error Handling.
- **Database**: PostgreSQL with Prisma ORM (Dockerized container service with persistent volumes).
- **Workspace**: Root npm workspaces orchestrating `/client` and `/server`.

---

## 2. Directory Structure

```text
real-estate-platform/
├── client/                     # React + Vite + Tailwind frontend application
│   ├── public/                 # Static web assets
│   ├── src/                    # Source code (Components, Pages, Lib, Types)
│   ├── .env.example            # Client environment template
│   ├── package.json            # Client dependencies and build scripts
│   ├── tailwind.config.js      # Tailwind configuration
│   └── vite.config.ts          # Vite bundler configuration
├── server/                     # Express.js REST API server
│   ├── src/                    # API source code (Config, Middlewares, Routes)
│   ├── .env.example            # Server environment template
│   ├── package.json            # Server dependencies and scripts
│   └── tsconfig.json           # Server TypeScript configuration
├── docs/                       # Technical & Academic documentation
│   └── PROGRESS.md             # Phase-by-phase execution and verification record
├── docker-compose.yml          # PostgreSQL 16 container definition with health check
├── package.json                # Root npm workspace configuration
├── tsconfig.base.json          # Root shared strict TypeScript configuration
├── eslint.config.js            # Monorepo ESLint v9 configuration
├── .prettierrc                 # Code formatting configuration
├── .gitignore                  # Git ignore rules for node_modules, envs, builds
└── README.md                   # Project documentation and quickstart
```

---

## 3. Getting Started & Installation

### Prerequisites

- **Node.js**: v20+ or v22+ LTS (`node -v`)
- **npm**: v10+ (`npm -v`)
- **Docker & Docker Compose** (optional for Phase 1; required for PostgreSQL database in Phase 3)

### Installation

Run the root installation command to install dependencies across all workspace packages:

```bash
npm install
```

---

## 4. Running the Application

### How to Run (Quickstart for Windows Terminal & PowerShell)

#### Step 1: Start PostgreSQL Database
If using Docker Desktop:
```powershell
docker compose up -d
```
If Docker Desktop is not installed or stopped (Embedded Native PostgreSQL 16 fallback):
```powershell
node server/scripts/embedded-pg.mjs
```

#### Step 2: Apply Migrations & Seed Data (First Time Setup)
```powershell
npm run db:migrate:deploy && npm run db:seed
```

#### Step 3: Start Application Services
```powershell
npm run dev
```

- **Frontend SPA**: [http://localhost:5173](http://localhost:5173)
- **Map Search**: [http://localhost:5173/search](http://localhost:5173/search)
- **Backend API**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

### One-Line Management Commands

- **One-line Start**:
  ```powershell
  npm run dev
  ```
- **One-line Stop**:
  Press `Ctrl + C` in the running terminal to terminate Vite and Express. To stop Docker: `docker compose down`.
- **One-line Reseed (Safe - Keeps DB schema intact)**:
  ```powershell
  npm run db:seed
  ```
- **One-line Hard Reset (Destructive - Reapplies migrations and reseeds fresh)**:
  > [!CAUTION]
  > **DESTRUCTIVE WARNING**: The following command drops/resets database tables and deletes all newly created user records and listings. Do NOT execute without confirming a prior database backup!
  ```powershell
  npx prisma migrate reset --force --schema=server/prisma/schema.prisma
  ```

---

### Start Services Individually

```bash
# Frontend only (Vite dev server)
npm run dev:client

# Backend only (ts-node-dev auto-reloading server)
npm run dev:server
```

---

## 5. Available Scripts

| Script                 | Command                          | Description                                     |
| :--------------------- | :------------------------------- | :---------------------------------------------- |
| `npm run dev`          | `concurrently ...`               | Runs both client and server concurrently        |
| `npm run dev:client`   | `npm run dev --workspace=client` | Starts Vite frontend dev server                 |
| `npm run dev:server`   | `npm run dev --workspace=server` | Starts Express backend server                   |
| `npm run build`        | `npm run build in workspaces`    | Compiles backend TypeScript and builds Vite SPA |
| `npm run lint`         | `eslint .`                       | Runs ESLint across all monorepo files           |
| `npm run typecheck`    | `tsc --noEmit in workspaces`     | Type-checks both client and server              |
| `npm run format`       | `prettier --write .`             | Formats all source files                        |
| `npm run format:check` | `prettier --check .`             | Verifies code formatting without modifications  |

---

## 6. PostgreSQL Database (Docker Compose)

The root `docker-compose.yml` configures a PostgreSQL 16 service with persistent data volume and automated health check.

### Start PostgreSQL:

```bash
docker compose up -d
```

### Stop PostgreSQL:

```bash
docker compose down
```

### Inspect Container Health:

```bash
docker compose ps
```

_Default development credentials:_

- **Host**: `localhost`
- **Port**: `5432`
- **Database**: `real_estate_db`
- **User**: `postgres`
- **Password**: `postgres_dev_password`

---

## 7. API Endpoints (Phase 1 Baseline)

### Health Check

- **Endpoint**: `GET /api/health`
- **Response (HTTP 200)**:

```json
{
  "success": true,
  "message": "API is healthy",
  "timestamp": "2026-10-28T15:20:00.000Z"
}
```
# web-application
