# WORKLY

**Better work. Together.**

WORKLY is a full-stack collaborative project and task management web application built with **React**, **TypeScript**, **Tailwind CSS**, **Java 21**, **Spring Boot**, and **PostgreSQL 16**. It helps teams organize group projects, manage project membership securely, track tasks across a workflow board, monitor personal workloads, and collaborate through task comments.

> **Status:** Complete local MVP verified end-to-end across automated backend tests, live PostgreSQL 16 integration, security audits, and multi-viewport browser QA. WORKLY is not deployed or hosted; it is configured for local execution.

---

## Table of Contents

- [Main Features Implemented](#main-features-implemented)
- [Technology Stack](#technology-stack)
- [Architecture & Repository Structure](#architecture--repository-structure)
- [Prerequisites](#prerequisites)
- [Manual Local Setup](#manual-local-setup)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Database Setup (Repository Root)](#2-database-setup-repository-root)
  - [3. Environment Configuration](#3-environment-configuration)
  - [4. Backend Startup (`backend/`)](#4-backend-startup-backend)
  - [5. Frontend Startup (`frontend/`)](#5-frontend-startup-frontend)
- [Local URLs & Relevant Configuration](#local-urls--relevant-configuration)
- [Test & Build Commands](#test--build-commands)
- [Troubleshooting](#troubleshooting)
- [Authentication & Security Overview](#authentication--security-overview)
- [Current MVP Limitations](#current-mvp-limitations)
- [Additional Documentation](#additional-documentation)

---

## Main Features Implemented

- **Authentication & Session Management**:
  - Account registration (`POST /api/auth/register`), sign-in (`POST /api/auth/login`), sign-out (`POST /api/auth/logout`), session hydration (`GET /api/auth/me`), and CSRF token initialization (`GET /api/auth/csrf`).
  - Passwords hashed with BCrypt; JWT stored strictly in an `HttpOnly` cookie (never in `localStorage` or `sessionStorage`).
- **Personal Dashboard (`/dashboard`)**:
  - Summary metrics for accessible projects and assigned tasks grouped by status (`TO_DO`, `IN_PROGRESS`, `COMPLETED`).
  - Recent projects overview and assigned task previews with direct navigation.
- **Projects & Owner-Controlled Membership (`/projects`, `/projects/:projectId`, `/projects/:projectId/team`, `/projects/:projectId/settings`)**:
  - Create, list, view, edit, and permanently delete projects. Project creators automatically become the project `OWNER`.
  - Add registered WORKLY users to a project by **exact email address** (`POST /api/projects/{projectId}/members`) without exposing a public user directory.
  - Owner-only member removal (`DELETE /api/projects/{projectId}/members/{userId}`), which atomically unassigns the removed member's tasks before deleting membership while preserving tasks and comments.
  - Owner-only **Project Settings** with edit form and confirmation-gated **Delete Project** action (cascading project memberships, tasks, and comments).
- **Project Task Board & Task Details (`/projects/:projectId/board`)**:
  - Three workflow columns (`TO_DO`, `IN_PROGRESS`, `COMPLETED`) with status, priority (`LOW`, `MEDIUM`, `HIGH`), assignee, due date, and comment counts.
  - Create tasks, inspect details in a slide-over drawer (`?task=:taskId` deep linking), edit full details (`PUT`), update partial fields including explicitly clearing due date or assignee (`PATCH`), and update status (`PATCH /api/tasks/{taskId}/status`).
  - Role-enforced deletion: `OWNER` can delete any task in the project; `MEMBER` can delete only tasks they created.
- **Task Discussions**:
  - Chronological task comments (`GET /api/tasks/{taskId}/comments`, `POST /api/tasks/{taskId}/comments`) and deletion (`DELETE /api/comments/{commentId}`) restricted to the comment author or project `OWNER`.
- **My Work (`/my-work`)**:
  - Cross-project list of tasks assigned to the signed-in user (`GET /api/tasks/assigned`) with server-backed filters for **status**, **priority**, and **due date**, plus **sorting**, pagination, and responsive table/card layouts.
- **User Profile & Settings (`/profile`, `/settings`)**:
  - View registered email (read-only) and update display name and job title (`GET /api/users/me`, `PUT /api/users/me`), with immediate synchronization across the application shell.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19 (`^19.1.0`), TypeScript (`~5.8.3`), Vite (`7.3.8` via `@vitejs/plugin-react`), Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`react-router-dom` `^7.5.2`) |
| **Backend** | Java 21, Spring Boot `3.5.16` (Web, Security, Data JPA, Validation, Actuator), JJWT `0.12.6` |
| **Database** | PostgreSQL 16+ (5 relational tables in `database/schema.sql`, validated by Hibernate `ddl-auto: validate`) |
| **Tooling** | Apache Maven, npm, ESLint `^9.25.1` |

---

## Architecture & Repository Structure

WORKLY follows a clean three-tier REST architecture:

1. **React SPA (`frontend/`)**: Communicates with the backend over JSON REST (`credentials: 'include'`) and attaches the `X-XSRF-TOKEN` header on mutating requests.
2. **Spring Boot API (`backend/`)**: Enforces stateless cookie-based JWT authentication, CSRF protection, request validation, transactional service boundaries, and project/task/comment authorization.
3. **PostgreSQL 16+ (`database/`)**: Single relational source of truth with explicit foreign keys, composite assignment constraints (`fk_tasks_project_assignee`), check constraints, and indexes.

```text
Workly/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/workly/backend/
│       │   │   ├── comment/        # Comment entity, repository, service, controller, DTOs
│       │   │   ├── common/         # Shared pagination wrapper (PagedResponse)
│       │   │   ├── config/         # CORS & JWT configuration properties
│       │   │   ├── dashboard/      # Dashboard & My Work endpoints and aggregation
│       │   │   ├── exception/      # GlobalExceptionHandler & ApiErrorResponse
│       │   │   ├── project/        # Project & ProjectMember entities, services, controllers
│       │   │   ├── security/       # SecurityConfig, JwtService, JwtAuthenticationFilter, CsrfController
│       │   │   ├── task/           # Task entity, status/priority enums, service, controller
│       │   │   └── user/           # User entity, auth & profile services/controllers
│       │   └── resources/
│       │       ├── application.yml
│       │       └── application-example.yml
│       └── test/                   # Automated JUnit / Spring MockMvc tests (isolated test profile)
├── database/
│   └── schema.sql                  # Authoritative PostgreSQL 16+ DDL schema
├── docs/                           # Requirements, UX design system, DB design & API specs
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── app/                    # Application root providers
│       ├── components/             # Shared UI primitives & WORKLY domain components
│       ├── features/               # Auth, Dashboard, My Work, Projects, Tasks, Profile, Settings
│       ├── hooks/                  # Shared hooks
│       ├── layouts/                # PublicLayout & authenticated AppLayout shell
│       ├── lib/                    # Environment config & class-name utilities
│       ├── routes/                 # Route definitions & auth route guards
│       ├── services/               # Typed API client, CSRF helper & domain API services
│       └── types/                  # TypeScript API/DTO interfaces
├── .gitignore
└── README.md
```

---

## Prerequisites

Install the following before setting up WORKLY locally:

- **Java Development Kit (JDK) 21** (configured in `backend/pom.xml` via `<java.version>21</java.version>`)
- **Apache Maven 3.9+** (no Maven wrapper is included; use a system `mvn` installation)
- **Node.js (`^20.19.0` or `>=22.12.0` LTS) & npm** (required by Vite `7.3.8` in `frontend/package-lock.json` for running the dev server, TypeScript, ESLint, and builds)
- **PostgreSQL 16+** (uses built-in `gen_random_uuid()` and relational constraints defined in `database/schema.sql`)

Verify your local toolchain before continuing:

```bash
java -version
mvn -version
node -v
npm -v
psql --version
```

> **Windows note:** If `psql` is not recognized, add your PostgreSQL `bin` directory (for example `C:\Program Files\PostgreSQL\16\bin`) to your `PATH`, or use PostgreSQL's **SQL Shell (psql)** / **pgAdmin** for the database steps below.

---

## Manual Local Setup

This repository does **not** include a `docker-compose.yml` or `Dockerfile`. Set up PostgreSQL locally using a PostgreSQL 16+ server (or your own PostgreSQL instance) before starting the backend.

> Pay close attention to the working directory for each step: commands are marked for **repository root**, **`backend/`**, or **`frontend/`**.

### 1. Clone the Repository

```bash
git clone https://github.com/padmanaban-mu/CodeAlpha_Workly.git
cd CodeAlpha_Workly
```

*(Instructions below refer to this cloned folder—or your local `Workly/` directory—as the **repository root**.)*

---

### 2. Database Setup (Repository Root)

1. Start your local PostgreSQL 16+ service (for example via **Services** / `services.msc` on Windows, `brew services start postgresql@16` on macOS, or `sudo systemctl start postgresql` on Linux).
2. Connect as the `postgres` superuser to create the application role (`workly_app`, which matches the default `DB_USERNAME` in `application.yml`) and the `workly` database **owned by that role**.

> Making `workly_app` the database owner ensures PostgreSQL 16+ grants it `CREATE` privileges on the `public` schema when importing `database/schema.sql`.

**macOS / Linux (`bash` / `zsh`):**

```bash
# Run as a superuser (for example postgres)
psql -U postgres -c "CREATE ROLE workly_app WITH LOGIN PASSWORD '<your_postgres_password>';"
psql -U postgres -c "CREATE DATABASE workly OWNER workly_app;"
```

**Windows (PowerShell or SQL Shell `psql`):**

```powershell
psql -U postgres -h localhost -c "CREATE ROLE workly_app WITH LOGIN PASSWORD '<your_postgres_password>';"
psql -U postgres -h localhost -c "CREATE DATABASE workly OWNER workly_app;"
```

3. Import `database/schema.sql` from the **repository root**:

```bash
# Run from the repository root
psql -h localhost -U workly_app -d workly -f database/schema.sql
```

4. *(Optional)* Verify that all 5 core tables exist:

```bash
psql -h localhost -U workly_app -d workly -c "\dt"
```

This creates the 5 core tables (`users`, `projects`, `project_members`, `tasks`, `comments`), indexes, check constraints, and foreign keys. Hibernate runs with `ddl-auto: validate` and `spring.sql.init.mode: never`, so it verifies the schema on startup without creating or altering tables.

---

### 3. Environment Configuration

Never commit real credentials, passwords, or JWT signing keys. Sample templates are provided in:
- [backend/src/main/resources/application-example.yml](backend/src/main/resources/application-example.yml)
- [frontend/.env.example](frontend/.env.example)

#### Backend Environment Variables

[backend/src/main/resources/application.yml](backend/src/main/resources/application.yml) reads configuration from environment variables:

| Variable | Required | Default in `application.yml` | Notes |
| :--- | :--- | :--- | :--- |
| `DB_URL` | Optional | `jdbc:postgresql://localhost:5432/workly` | PostgreSQL JDBC URL matching your created database |
| `DB_USERNAME` | Optional | `workly_app` | PostgreSQL user with ownership/privileges on the `workly` database |
| `DB_PASSWORD` | **Yes** | *(empty)* | Password for `DB_USERNAME` |
| `JWT_SECRET` | **Yes** | *(empty)* | HMAC-SHA256 signing secret (at least 32 UTF-8 bytes / 256 bits) |
| `JWT_EXPIRATION_SECONDS` | Optional | `86400` | JWT lifetime in seconds (default 24 hours) |
| `COOKIE_SECURE` | Local dev override | `true` | **Must be set to `false` for local `http://localhost` development** (keep `true` for HTTPS) |
| `COOKIE_SAME_SITE` | Optional | `Lax` | `SameSite` attribute for `workly_token` and `XSRF-TOKEN` cookies |
| `CORS_ALLOWED_ORIGINS` | Optional | `http://localhost:5173` | Comma-separated allowed frontend origin(s) |
| `SERVER_PORT` | Optional | `8080` | Backend HTTP port |

Generate a random 256-bit `JWT_SECRET` locally:

- **macOS / Linux (`bash` / `zsh`):** `openssl rand -base64 32`
- **Windows (PowerShell):**
  ```powershell
  $bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToBase64String($bytes)
  ```

#### Alternative: Using `application-local.yml` (`local` Spring Profile)

`backend/src/main/resources/application-local.yml` is listed in `.gitignore`. However, [application.yml](backend/src/main/resources/application.yml) does **not** activate the `local` profile by default—if you copy [application-example.yml](backend/src/main/resources/application-example.yml) to `backend/src/main/resources/application-local.yml` instead of exporting environment variables, you **must** activate the `local` profile when starting Spring Boot (see Step 4).

#### Frontend Environment File

Copy `frontend/.env.example` to `frontend/.env` inside **`frontend/`**:

```bash
# Run inside frontend/
cp .env.example .env
```

Or on Windows PowerShell:

```powershell
# Run inside frontend/
Copy-Item .env.example .env
```

Default content in `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

*(If `frontend/.env` is omitted, [frontend/src/lib/env.ts](frontend/src/lib/env.ts) falls back to `http://localhost:8080/api`.)*

---

### 4. Backend Startup (`backend/`)

Export the required environment variables (replace placeholder values with your own local values), then start Spring Boot from inside **`backend/`**:

**macOS / Linux (`bash` / `zsh`):**

```bash
# Run inside backend/
export DB_URL="jdbc:postgresql://localhost:5432/workly"
export DB_USERNAME="workly_app"
export DB_PASSWORD="<your_postgres_password>"
export JWT_SECRET="<replace-with-random-secret-at-least-32-bytes>"
export COOKIE_SECURE="false"
export CORS_ALLOWED_ORIGINS="http://localhost:5173"

mvn spring-boot:run
```

**Windows (PowerShell):**

```powershell
# Run inside backend/
$env:DB_URL = "jdbc:postgresql://localhost:5432/workly"
$env:DB_USERNAME = "workly_app"
$env:DB_PASSWORD = "<your_postgres_password>"
$env:JWT_SECRET = "<replace-with-random-secret-at-least-32-bytes>"
$env:COOKIE_SECURE = "false"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5173"

mvn spring-boot:run
```

If you are using `backend/src/main/resources/application-local.yml` instead of shell environment variables, activate the `local` Spring profile:

```bash
# macOS / Linux (inside backend/)
SPRING_PROFILES_ACTIVE=local mvn spring-boot:run
```

```powershell
# Windows PowerShell (inside backend/)
$env:SPRING_PROFILES_ACTIVE = "local"
mvn spring-boot:run
```

Or run the packaged JAR after building (`mvn package`)—ensure the backend environment variables above are set in the same terminal session (or pass `--spring.profiles.active=local` when using `application-local.yml`):

```bash
# Run inside backend/ (with env vars set in this shell)
java -jar target/workly-backend-0.0.1-SNAPSHOT.jar
```

---

### 5. Frontend Startup (`frontend/`)

Open a **second terminal** inside **`frontend/`** (keep the backend running in the first terminal), install dependencies, and start the Vite dev server:

```bash
# Run inside frontend/
npm install
npm run dev
```

Vite runs strictly on port `5173` (`strictPort: true` in `frontend/vite.config.ts`) to match the backend's `http://localhost:5173` CORS configuration.

---

## Local URLs & Relevant Configuration

- **Frontend Application**: `http://localhost:5173`
  - Public routes: `/login`, `/register`
  - Protected routes: `/dashboard`, `/my-work`, `/projects`, `/projects/:projectId`, `/projects/:projectId/board`, `/projects/:projectId/team`, `/projects/:projectId/settings`, `/profile`, `/settings`
  - Development-only component showcase (`import.meta.env.DEV` only): `/__dev/components`
- **Backend REST API**: `http://localhost:8080/api`
- **Public Verification Endpoints**:
  - `GET http://localhost:8080/actuator/health` — Returns `{"status":"UP"}` when running (`show-details: never`).
  - `GET http://localhost:8080/api/auth/csrf` — Returns `204 No Content` and sets the `XSRF-TOKEN` cookie.
- **Database Time Zone**: Hibernate JDBC time zone is configured to `UTC` (`application.yml`), storing timestamps as `TIMESTAMPTZ` and due dates as calendar `DATE`.

---

## Test & Build Commands

### Backend (`backend/`)

All backend automated tests use the isolated `test` Spring profile (`backend/src/test/resources/application-test.yml`), which excludes database auto-configuration so unit/controller suites run without a live PostgreSQL server:

```bash
# Run inside backend/
mvn clean test      # Compiles Java 21 sources and runs the test suite
mvn package         # Runs tests and builds target/workly-backend-0.0.1-SNAPSHOT.jar
```

### Frontend (`frontend/`)

```bash
# Run inside frontend/
npm run typecheck   # TypeScript strict check (tsc -b)
npm run lint        # ESLint check across the frontend
npm run build       # TypeScript build + Vite production bundle in frontend/dist/
npm run preview     # Serves the built production bundle locally on http://localhost:4173
```

> **Preview CORS note:** `vite preview` defaults to `http://localhost:4173` (only `vite` dev locks port `5173` in `frontend/vite.config.ts`). If testing the production preview against the local backend, include `http://localhost:4173` in `CORS_ALLOWED_ORIGINS` (for example `http://localhost:5173,http://localhost:4173`).

---

## Troubleshooting

- **`JWT secret (workly.security.jwt.secret) must be configured` or `must be at least 256 bits (32 bytes)`**:
  - `JWT_SECRET` is unset, blank, or shorter than 32 UTF-8 bytes. Export a 32+ byte secret in the same shell where you run `mvn spring-boot:run` or `java -jar`, or verify that the `local` profile is active if using `application-local.yml`.
- **`application-local.yml` settings are ignored on startup**:
  - Spring Boot does not load `application-local.yml` unless the `local` profile is enabled. Run with `SPRING_PROFILES_ACTIVE=local` (or `--spring.profiles.active=local` for `java -jar`).
- **PostgreSQL `permission denied for schema public` when running `database/schema.sql`**:
  - On PostgreSQL 15/16+, non-superuser roles cannot create tables in `public` unless they own the database or are granted schema privileges. Create the database with `OWNER workly_app` as shown in Step 2.
- **Hibernate `Schema-validation: missing table` on startup**:
  - `application.yml` enforces `ddl-auto: validate` and `spring.sql.init.mode: never`. Import `database/schema.sql` into the target database before starting the backend.
- **Login returns `200 OK`, but subsequent requests return `401 Unauthorized` on `http://localhost`**:
  - `COOKIE_SECURE` defaults to `true` in `application.yml`. Browsers will not send `Secure` cookies over plain HTTP (`http://localhost`), so set `COOKIE_SECURE=false` for local HTTP development.
- **CORS error or `403` when running `npm run preview`**:
  - `npm run preview` serves on `http://localhost:4173`, whereas default `CORS_ALLOWED_ORIGINS` only permits `http://localhost:5173`. Add `http://localhost:4173` to `CORS_ALLOWED_ORIGINS`.
- **Port `5173` or `8080` already in use**:
  - `frontend/vite.config.ts` sets `strictPort: true` on `5173`; stop the conflicting process before running `npm run dev`. For the backend, override `SERVER_PORT` (and update `VITE_API_BASE_URL` in `frontend/.env` to match).

---

## Authentication & Security Overview

- **Stateless `HttpOnly` JWT Cookie**: On login or registration, the backend signs an HMAC-SHA256 JWT (via JJWT `0.12.6`) using `JWT_SECRET` and sets it in the `workly_token` cookie (`HttpOnly`, `Path=/`, `SameSite=Lax` by default, `Secure` configurable via `COOKIE_SECURE`). Frontend JavaScript cannot read the token, and no browser storage (`localStorage` / `sessionStorage`) holds session credentials.
- **CSRF Protection**: Spring Security uses `CookieCsrfTokenRepository.withHttpOnlyFalse()` (`XSRF-TOKEN` cookie). The frontend initializes CSRF via `GET /api/auth/csrf` and sends the `X-XSRF-TOKEN` header on all state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **CORS Policy**: Explicit allowlist via `CORS_ALLOWED_ORIGINS` (default `http://localhost:5173`) with `allowCredentials = true` and allowed headers `Content-Type`, `X-XSRF-TOKEN`, `Accept`.
- **Password Storage**: Plaintext passwords are never persisted, logged, or returned; all passwords are hashed with `BCryptPasswordEncoder`.
- **Server-Side Authorization**: Every project, membership, task, and comment endpoint derives the caller strictly from the authenticated security principal (`SecurityContext`) and enforces membership, `OWNER` privileges, or task/comment creator ownership on the backend.

---

## Current MVP Limitations

- **Owner-Only Member Removal**: Project `OWNER`s can remove `MEMBER`s; voluntary self-removal ("Leave Project") by members and ownership transfer are not part of the MVP.
- **Permanent Project Deletion Only**: Deleting a project requires owner confirmation and permanently cascades memberships, tasks, and comments; project archiving is not implemented.
- **No Password Change or Email Flows**: Updating password, forgot-password emails, and email invitations/SMTP are outside MVP scope. Teammates must already be registered and are added by exact email lookup.
- **No Drag-and-Drop or Real-Time Push**: Kanban status transitions use accessible status/edit controls rather than drag-and-drop, and updates synchronize via standard REST requests rather than WebSockets or push notifications.
- **Comment Editing Excluded**: Comments can be created and deleted (by author or `OWNER`), not edited in place.
- **Local Development Only**: The repository is configured for local execution (`COOKIE_SECURE=false` over HTTP) and has not been deployed or hosted.

---

## Additional Documentation

Detailed design and engineering specifications are available in `docs/` *(note: several phase-numbered specs retain their original pre-implementation header notes)*:
- [docs/project-requirements.md](docs/project-requirements.md) & [docs/project-scope.md](docs/project-scope.md)
- [docs/api-specification.md](docs/api-specification.md) & [docs/backend-architecture.md](docs/backend-architecture.md)
- [docs/database-design.md](docs/database-design.md) & [docs/er-diagram.md](docs/er-diagram.md)
- [docs/user-roles-and-permissions.md](docs/user-roles-and-permissions.md) & [docs/user-workflows.md](docs/user-workflows.md)
- [docs/ui-ux-design-system.md](docs/ui-ux-design-system.md), [docs/navigation-architecture.md](docs/navigation-architecture.md), [docs/screen-specifications.md](docs/screen-specifications.md), & [docs/component-inventory.md](docs/component-inventory.md)
