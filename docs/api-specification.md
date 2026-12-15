# WORKLY — REST API Specification (Phase 4.1)

> **Product:** WORKLY (*Better work. Together.*)
> **Backend Stack:** Java 21, Spring Boot, Spring Security, Spring Data JPA, PostgreSQL
> **Auth Mechanism:** Stateless JWT stored exclusively in an **`HttpOnly` cookie** + CSRF protection (`X-XSRF-TOKEN`)
> **Status:** API Contract Design only — no Java code or Spring Boot project files created yet.

---

## 1. API Conventions, Standards & Error Format

### 1.1 Base URL & Content Type
- **Base Prefix:** `/api`
- **Media Type:** `application/json` (UTF-8) for all request and response payloads.
- **Browser Credentials:** Every frontend request uses `credentials: 'include'` so the browser automatically sends the `HttpOnly` JWT cookie (`workly_token`). Frontend JavaScript never reads, parses, or stores the JWT.

### 1.2 Cookie & CSRF Protection Conventions
- **JWT Cookie (`workly_token`):**
  - `HttpOnly = true` (inaccessible to `document.cookie` / JavaScript).
  - `Path = /`
  - `SameSite = Lax` (or `Strict` if same-origin; `Lax` works cleanly across standard same-site SPA flows).
  - `Secure = true` in production HTTPS (configurable via profile so local HTTP development still functions on `localhost`).
  - `Max-Age`: Configured JWT expiration (e.g., `86400` seconds / 24 hours; `0` on logout).
- **CSRF Protection (`XSRF-TOKEN` / `X-XSRF-TOKEN`):**
  - Spring Security issues a non-HttpOnly `XSRF-TOKEN` cookie (`CookieCsrfTokenRepository.withHttpOnlyFalse()`), initialized explicitly via `GET /api/auth/csrf` (`204 No Content`).
  - For every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`), the React client reads the `XSRF-TOKEN` cookie and echoes it in the `X-XSRF-TOKEN` HTTP request header.
  - Safe read requests (`GET`) do not mutate state and do not require `X-XSRF-TOKEN`.

### 1.3 Date, Time & Enum Formats
- **Timestamps (`createdAt`, `updatedAt`, `joinedAt`):** ISO-8601 UTC strings (`yyyy-MM-dd'T'HH:mm:ss.SSS'Z'`, e.g., `"2026-12-14T16:10:00Z"`), mapped from PostgreSQL `TIMESTAMPTZ`.
- **Due Dates (`dueDate`):** ISO-8601 Calendar Date strings (`yyyy-MM-dd`, e.g., `"2026-12-28"` or `null`), mapped from PostgreSQL `DATE`.
- **Enums (Uppercase API & DB Values):**
  - `TaskStatus`: `"TO_DO"`, `"IN_PROGRESS"`, `"COMPLETED"`
  - `TaskPriority`: `"LOW"`, `"MEDIUM"`, `"HIGH"`
  - `ProjectRole`: `"OWNER"`, `"MEMBER"`

### 1.4 Pagination Convention
List endpoints that can grow unbounded (`/api/projects`, `/api/tasks/assigned`, `/api/projects/{projectId}/tasks`, `/api/tasks/{taskId}/comments`) support standard Spring Data query parameters:
- `page` (0-based integer, default `0`)
- `size` (integer `1..100`, default `20`; for Kanban board `/api/projects/{projectId}/tasks`, default `50` or configurable up to `100` so all 3 columns render smoothly)
- `sort` (optional, e.g., `createdAt,desc` or `dueDate,asc`)

Paginated responses return a consistent `PagedResponse<T>` envelope:
```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0,
  "hasNext": false
}
```

### 1.5 Standard Error Response Envelope
Every `4xx` / `5xx` error returns a uniform `ApiErrorResponse` JSON structure (never stack traces, SQL details, or `passwordHash`):
```json
{
  "timestamp": "2026-12-14T16:10:00Z",
  "status": 400,
  "error": "Bad Request",
  "code": "VALIDATION_ERROR",
  "message": "Validation failed for one or more fields.",
  "path": "/api/projects",
  "fieldErrors": {
    "name": "Project name must be between 2 and 100 characters."
  }
}
```
- **Common Error Codes:** `400 Bad Request` (`VALIDATION_ERROR`, `INVALID_OPERATION`), `401 Unauthorized` (`AUTHENTICATION_REQUIRED`, `INVALID_CREDENTIALS`), `403 Forbidden` (`ACCESS_DENIED`, `CSRF_INVALID`), `404 Not Found` (`RESOURCE_NOT_FOUND`, `USER_NOT_FOUND`), `409 Conflict` (`EMAIL_ALREADY_EXISTS`, `ALREADY_PROJECT_MEMBER`).

---

## 2. Group 1 — Authentication (`/api/auth`)

### 2.1 `POST /api/auth/register`
- **Purpose:** Register a new user account, hash password with BCrypt, save to PostgreSQL, issue `HttpOnly` JWT cookie, and return user summary.
- **Authentication:** Public (unauthenticated visitors). Requires a valid CSRF token (`XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header) initialized via `GET /api/auth/csrf`.
- **Role / Permissions:** None (Visitor).
- **Request Body:**
  ```json
  {
    "fullName": "Aarav Sharma",
    "email": "aarav@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Validation Rules:**
  - `fullName`: required, trimmed length `2..100`.
  - `email`: required, valid email format, max `255` chars, normalized lowercase & trimmed.
  - `password`: required, `8..72` chars (BCrypt safe upper bound).
- **Success Response (`201 Created` + `Set-Cookie: workly_token=...; HttpOnly; ...`):**
  ```json
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "fullName": "Aarav Sharma",
    "email": "aarav@example.com",
    "jobTitle": null,
    "createdAt": "2026-12-14T16:10:00Z"
  }
  ```
- **Error Status Codes:** `400` (validation failed), `409` (`EMAIL_ALREADY_EXISTS` — case-insensitive match on `LOWER(email)`).
- **Database Entities:** `users` (`INSERT`).

---

### 2.2 `POST /api/auth/login`
- **Purpose:** Verify email and password against BCrypt hash and issue `HttpOnly` JWT cookie.
- **Authentication:** Public.
- **Role / Permissions:** None (Visitor).
- **Request Body:**
  ```json
  {
    "email": "aarav@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Validation Rules:** `email` required valid format (normalized lowercase), `password` required non-empty.
- **Success Response (`200 OK` + `Set-Cookie: workly_token=...; HttpOnly; ...`):** Same non-sensitive `UserSummaryDto` as registration (no `passwordHash`, no raw JWT in body).
- **Error Status Codes:** `400` (missing/malformed fields), `401` (`"Invalid email or password."` — generic message so unregistered emails cannot be enumerated).
- **Database Entities:** `users` (`SELECT` by `LOWER(email)`).

---

### 2.3 `POST /api/auth/logout`
- **Purpose:** Clear the `HttpOnly` JWT cookie (`Max-Age=0`) to end the user's session.
- **Authentication:** Authenticated (or idempotent even if cookie expired, with valid CSRF header).
- **Role / Permissions:** Registered User.
- **Request Body / Params:** None.
- **Success Response (`200 OK` + `Set-Cookie: workly_token=; Max-Age=0; HttpOnly; ...`):**
  ```json
  {
    "message": "Signed out successfully."
  }
  ```
- **Error Status Codes:** `403` (missing/invalid CSRF token).
- **Database Entities:** None (stateless cookie invalidation).

---

### 2.4 `GET /api/auth/me`
- **Purpose:** Session bootstrap endpoint allowing the React SPA to check whether a valid `HttpOnly` JWT cookie exists without touching tokens in JavaScript. (Unauthenticated CSRF cookie bootstrap uses `GET /api/auth/csrf`.)
- **Authentication:** Required (`HttpOnly` JWT cookie).
- **Role / Permissions:** Registered User.
- **Request Body / Params:** None.
- **Success Response (`200 OK`):** `UserSummaryDto` (`id`, `fullName`, `email`, `jobTitle`, `createdAt`).
- **Error Status Codes:** `401` (no cookie, expired JWT, or invalid signature).
- **Database Entities:** `users` (`SELECT` by JWT `subject` user ID).

---

### 2.5 `GET /api/auth/csrf`
- **Purpose:** Public endpoint that initializes/refreshes the non-HttpOnly `XSRF-TOKEN` cookie so unauthenticated flows (`POST /api/auth/register`, `POST /api/auth/login`) and state-changing requests can supply the `X-XSRF-TOKEN` header.
- **Authentication:** Public (no JWT required).
- **Role / Permissions:** None (Visitor or Registered User).
- **Request Body / Params:** None.
- **Success Response (`204 No Content` + `Set-Cookie: XSRF-TOKEN=...`):** Empty body.
- **Database Entities:** None.

---

## 3. Group 2 — User & Profile (`/api/users`)

### 3.1 `GET /api/users/me`
- **Purpose:** Retrieve full profile details of the authenticated user for Screen 16 (`/profile`) and Screen 17 (`/settings`).
- **Authentication:** Required.
- **Role / Permissions:** Registered User (self only).
- **Request Body / Params:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "fullName": "Aarav Sharma",
    "email": "aarav@example.com",
    "jobTitle": "Product Engineer",
    "createdAt": "2026-12-14T16:10:00Z",
    "updatedAt": "2026-12-14T16:25:00Z"
  }
  ```
- **Error Status Codes:** `401`.
- **Database Entities:** `users` (`SELECT`).

---

### 3.2 `PUT /api/users/me`
- **Purpose:** Update authenticated user's editable profile fields (`fullName`, `jobTitle`). Email remains read-only in MVP.
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Registered User (self only).
- **Request Body:**
  ```json
  {
    "fullName": "Aarav K. Sharma",
    "jobTitle": "Senior Backend Developer"
  }
  ```
- **Validation Rules:** `fullName` required, trimmed `2..100` chars; `jobTitle` optional (`null` or trimmed `<= 80` chars).
- **Success Response (`200 OK`):** Updated `UserProfileDto` (same structure as `GET /api/users/me`).
- **Error Status Codes:** `400` (validation), `401`, `403` (CSRF).
- **Database Entities:** `users` (`UPDATE`).

---

## 4. Group 3 — Dashboard & My Work

### 4.1 `GET /api/dashboard`
- **Purpose:** Power Screen 3 (`/dashboard`) with accurate PostgreSQL KPI counts, recent accessible projects, and preview of tasks assigned to the authenticated user.
- **Authentication:** Required.
- **Role / Permissions:** Registered User (scoped strictly to projects where user is `OWNER` or `MEMBER`, and tasks where `assignee_id = currentUserId`).
- **Request Body / Params:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "summary": {
      "accessibleProjectsCount": 3,
      "assignedToDoCount": 4,
      "assignedInProgressCount": 2,
      "assignedCompletedCount": 5
    },
    "recentProjects": [
      {
        "id": "a1b2c3d4-...",
        "name": "Website Relaunch",
        "description": "Q1 marketing site refresh",
        "myRole": "OWNER",
        "memberCount": 4,
        "totalTaskCount": 12,
        "completedTaskCount": 5,
        "updatedAt": "2026-12-14T15:00:00Z"
      }
    ],
    "assignedTasksPreview": [
      {
        "id": "f9e8d7c6-...",
        "projectId": "a1b2c3d4-...",
        "projectName": "Website Relaunch",
        "title": "Finalize hero copy",
        "status": "IN_PROGRESS",
        "priority": "HIGH",
        "dueDate": "2026-12-20",
        "commentCount": 2
      }
    ]
  }
  ```
- **Error Status Codes:** `401`.
- **Database Entities:** `projects`, `project_members`, `tasks`, `comments` (read-only aggregate queries).

---

### 4.2 `GET /api/tasks/assigned`
- **Purpose:** Retrieve all tasks assigned to the authenticated user across every accessible project (powers Screen 4: `/my-work`).
- **Authentication:** Required.
- **Role / Permissions:** Registered User (`assignee_id = currentUserId` AND user is member of parent project).
- **Query Parameters:**
  - `status` (optional: `TO_DO | IN_PROGRESS | COMPLETED`)
  - `priority` (optional: `LOW | MEDIUM | HIGH`)
  - `dueDate` (optional ISO calendar date `yyyy-MM-dd`)
  - `page` (default `0`), `size` (default `20`), `sort` (default `dueDate,asc` nulls last / `updatedAt,desc`)
- **Success Response (`200 OK`):** `PagedResponse<AssignedTaskItemDto>`:
  ```json
  {
    "items": [
      {
        "id": "f9e8d7c6-...",
        "projectId": "a1b2c3d4-...",
        "projectName": "Website Relaunch",
        "title": "Finalize hero copy",
        "status": "IN_PROGRESS",
        "priority": "HIGH",
        "dueDate": "2026-12-20",
        "commentCount": 2,
        "updatedAt": "2026-12-14T14:20:00Z"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 1,
    "totalPages": 1,
    "hasNext": false
  }
  ```
- **Error Status Codes:** `400` (invalid `status`, `priority`, `dueDate`, or `sort` query value), `401`.
- **Database Entities:** `tasks`, `projects`, `project_members`, `comments`.

---

## 5. Group 4 — Projects (`/api/projects`)

### 5.1 `POST /api/projects`
- **Purpose:** Create a new group project and **atomically** register the creator in `project_members` with `role = 'OWNER'` (`@Transactional`).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Any Registered User.
- **Request Body:**
  ```json
  {
    "name": "Mobile App MVP",
    "description": "Coordinate sprint tasks for iOS and Android launch."
  }
  ```
- **Validation Rules:** `name` required, trimmed `2..100` chars; `description` optional (`null` or trimmed `<= 1000` chars).
- **Success Response (`201 Created`):** `ProjectSummaryDto` with `"myRole": "OWNER"`, `"memberCount": 1`, `"totalTaskCount": 0`, `"completedTaskCount": 0`.
- **Error Status Codes:** `400` (validation), `401`, `403` (CSRF).
- **Database Entities:** `projects` (`INSERT`), `project_members` (`INSERT` with `role = 'OWNER'`).

---

### 5.2 `GET /api/projects`
- **Purpose:** List all projects accessible to the authenticated user (powers Screen 5 `/projects` and Sidebar Quick-List). Never returns projects the user does not belong to.
- **Authentication:** Required.
- **Role / Permissions:** Registered User (filtered by `project_members.user_id = currentUserId`).
- **Query Parameters:** `page` (default `0`), `size` (default `20`), `sort` (default `updatedAt,desc`).
- **Success Response (`200 OK`):** `PagedResponse<ProjectSummaryDto>`.
- **Error Status Codes:** `401`.
- **Database Entities:** `projects`, `project_members`, `tasks`.

---

### 5.3 `GET /api/projects/{projectId}`
- **Purpose:** Retrieve full details, task status breakdown, and current user's role for a specific project (powers Screen 8 Project Overview and workspace header).
- **Authentication:** Required.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of `{projectId}` (`403 Forbidden` if non-member).
- **Path Parameters:** `projectId` (`UUID`).
- **Success Response (`200 OK`):**
  ```json
  {
    "id": "a1b2c3d4-...",
    "name": "Website Relaunch",
    "description": "Q1 marketing site refresh",
    "myRole": "OWNER",
    "owner": {
      "id": "550e8400-...",
      "fullName": "Aarav Sharma",
      "email": "aarav@example.com"
    },
    "memberCount": 4,
    "taskCounts": {
      "toDo": 4,
      "inProgress": 3,
      "completed": 5,
      "total": 12
    },
    "createdAt": "2026-12-01T10:00:00Z",
    "updatedAt": "2026-12-14T15:00:00Z"
  }
  ```
- **Error Status Codes:** `400` (invalid UUID), `401`, `403` (not a project member), `404` (project does not exist).
- **Database Entities:** `projects`, `project_members`, `users`, `tasks`.

---

### 5.4 `PUT /api/projects/{projectId}`
- **Purpose:** Update project name and description (Screen 7 Edit Project).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** **Project `OWNER` only** (`403 Forbidden` for `MEMBER` or non-member).
- **Path Parameters:** `projectId` (`UUID`).
- **Request Body:** `{ "name": "...", "description": "..." }`.
- **Validation Rules:** Same as `POST /api/projects`.
- **Success Response (`200 OK`):** Updated `ProjectDetailDto`.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `projects` (`UPDATE`), `project_members` (auth check).

---

### 5.5 `DELETE /api/projects/{projectId}`
- **Purpose:** Permanently delete a project and cascade-delete its memberships, tasks, and task comments (`@Transactional`).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** **Project `OWNER` only**.
- **Path Parameters:** `projectId` (`UUID`).
- **Success Response (`204 No Content`):** Empty body.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `projects` (`DELETE` → cascades `project_members`, `tasks`, `comments`).

---

## 6. Group 5 — Project Membership (`/api/projects/{projectId}/members`)

### 6.1 `GET /api/projects/{projectId}/members`
- **Purpose:** List members of `{projectId}` (powers Screen 14 Team Management and Task Assignee dropdowns). Never exposes users outside this project.
- **Authentication:** Required.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of `{projectId}`.
- **Path Parameters:** `projectId` (`UUID`).
- **Success Response (`200 OK`):** Array of `ProjectMemberDto`:
  ```json
  [
    {
      "userId": "550e8400-...",
      "fullName": "Aarav Sharma",
      "email": "aarav@example.com",
      "jobTitle": "Product Engineer",
      "role": "OWNER",
      "joinedAt": "2026-12-01T10:00:00Z"
    }
  ]
  ```
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `project_members`, `users`, `projects`.

---

### 6.2 `POST /api/projects/{projectId}/members`
- **Purpose:** Add an existing registered WORKLY user to `{projectId}` as `MEMBER` using their **exact email address** (no public user directory).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** **Project `OWNER` only**.
- **Path Parameters:** `projectId` (`UUID`).
- **Request Body:**
  ```json
  {
    "email": "priya@example.com"
  }
  ```
- **Validation Rules:** `email` required, valid email format, normalized lowercase & trimmed before `LOWER(email)` lookup.
- **Success Response (`201 Created`):** Newly created `ProjectMemberDto`.
- **Error Status Codes:**
  - `400`: Invalid email format.
  - `401`: Unauthenticated.
  - `403`: Caller is not the project `OWNER`.
  - `404`: Project not found OR **email is not registered** (*"No registered WORKLY user found with that email address."*).
  - `409`: User is already a member (`ALREADY_PROJECT_MEMBER`).
- **Database Entities:** `project_members` (`INSERT`), `users` (`SELECT` by `LOWER(email)`), `projects`.

---

### 6.3 `DELETE /api/projects/{projectId}/members/{userId}`
- **Purpose:** Remove a `MEMBER` from `{projectId}` (`OWNER` only; voluntary self-removal by `MEMBER` users is not supported). Runs inside **`@Transactional`**: unassigns all tasks assigned to `userId` in `{projectId}` (`assignee_id = NULL`) before deleting the `project_members` row.
- **Authentication:** Required + CSRF header.
- **Role / Permissions:**
  - Allowed **only** for the project `OWNER` removing a `MEMBER` (`callerRole == OWNER && targetUserId != ownerId`).
  - **Blocked** if caller is a `MEMBER` (receives `403 Forbidden`, including self-removal) or if `targetUserId == ownerId` (an Owner cannot be removed without deleting the project).
- **Path Parameters:** `projectId` (`UUID`), `userId` (`UUID`).
- **Success Response (`204 No Content`):** Empty body.
- **Error Status Codes:** `400` (attempting to remove the project `OWNER`), `401`, `403` (caller is not the project `OWNER` or not a project member), `404` (project or membership not found).
- **Database Entities:** `tasks` (`UPDATE assignee_id = NULL`), `project_members` (`DELETE`).

---

## 7. Group 6 — Tasks (`/api/projects/{projectId}/tasks` & `/api/tasks/{taskId}`)

### 7.1 `POST /api/projects/{projectId}/tasks`
- **Purpose:** Create a new task inside `{projectId}` (Screen 10).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of `{projectId}`.
- **Path Parameters:** `projectId` (`UUID`).
- **Request Body:**
  ```json
  {
    "title": "Design PostgreSQL schema",
    "description": "Define all 5 core tables and constraints.",
    "status": "TO_DO",
    "priority": "HIGH",
    "dueDate": "2026-12-22",
    "assigneeId": "770e8400-e29b-41d4-a716-446655440111"
  }
  ```
- **Validation Rules:**
  - `title`: required, trimmed `2..160` chars.
  - `description`: optional (`<= 4000` chars).
  - `status`: optional (defaults to `TO_DO`), must be `TO_DO | IN_PROGRESS | COMPLETED`.
  - `priority`: optional (defaults to `MEDIUM`), must be `LOW | MEDIUM | HIGH`.
  - `dueDate`: optional ISO `yyyy-MM-dd` or `null`.
  - `assigneeId`: optional `UUID` or `null`. If non-null, **backend verifies `assigneeId` is a member of `{projectId}`**.
- **Success Response (`201 Created`):** `TaskDetailDto`.
- **Error Status Codes:** `400` (validation failed or `assigneeId` is not a member of `{projectId}`), `401`, `403`, `404`.
- **Database Entities:** `tasks` (`INSERT`), `project_members` (auth + assignee membership check).

---

### 7.2 `GET /api/projects/{projectId}/tasks`
- **Purpose:** Retrieve tasks inside `{projectId}` for Screen 9 (Kanban Board) and Screen 8 (Overview task list).
- **Authentication:** Required.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of `{projectId}`.
- **Path & Query Parameters:**
  - `projectId` (`UUID`)
  - Optional filters: `status`, `priority`, `assigneeId`
  - Pagination: `page` (default `0`), `size` (default `50`, max `100`), `sort` (default `createdAt,desc`)
- **Success Response (`200 OK`):** `PagedResponse<TaskCardDto>` containing for each item: `id`, `projectId`, `title`, `status`, `priority`, `dueDate`, `assignee` (`{ id, fullName }` or `null`), `createdBy` (`{ id, fullName }`), `commentCount`, `createdAt`, `updatedAt`.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `tasks`, `project_members`, `users`, `comments`.

---

### 7.3 `GET /api/tasks/{taskId}`
- **Purpose:** Retrieve full details for an individual task (Screen 12 Task Details Drawer), including description, creator info, timestamps, and comments (or paired with `GET /api/tasks/{taskId}/comments`).
- **Authentication:** Required.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of the task's parent `projectId` (`403` for non-members).
- **Path Parameters:** `taskId` (`UUID`).
- **Success Response (`200 OK`):**
  ```json
  {
    "id": "f9e8d7c6-...",
    "projectId": "a1b2c3d4-...",
    "projectName": "Website Relaunch",
    "title": "Design PostgreSQL schema",
    "description": "Define all 5 core tables and constraints.",
    "status": "IN_PROGRESS",
    "priority": "HIGH",
    "dueDate": "2026-12-22",
    "createdBy": {
      "id": "550e8400-...",
      "fullName": "Aarav Sharma"
    },
    "assignee": {
      "id": "770e8400-...",
      "fullName": "Priya Nair"
    },
    "commentCount": 2,
    "canDelete": true,
    "createdAt": "2026-12-14T10:00:00Z",
    "updatedAt": "2026-12-14T14:30:00Z"
  }
  ```
  *(Note: `canDelete` is a UI convenience hint computed server-side from `callerRole == OWNER || task.createdBy == currentUserId`; `DELETE` still enforces the check strictly on the backend.)*
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `tasks`, `projects`, `project_members`, `users`, `comments`.

---

### 7.4 `PUT /api/tasks/{taskId}` (Full Update) & `PATCH /api/tasks/{taskId}` (Partial Update)
- **Purpose:** Edit a task's title, description, status, priority, due date, or assignee (Screen 11 Task Editing).
  - `PUT /api/tasks/{taskId}` replaces all editable task fields (`title` required; omitted nullable fields like `dueDate`/`assigneeId` set to `null`).
  - `PATCH /api/tasks/{taskId}` updates only fields explicitly provided in the JSON payload (useful for single-field metadata updates in Screen 12 Drawer).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of the task's parent `projectId`.
- **Path Parameters:** `taskId` (`UUID`).
- **Validation Rules:** Same field rules as task creation; if `assigneeId` is non-null, backend verifies `assigneeId` belongs to `task.projectId`.
- **Success Response (`200 OK`):** Updated `TaskDetailDto`.
- **Error Status Codes:** `400` (invalid fields or non-member assignee), `401`, `403`, `404`.
- **Database Entities:** `tasks` (`UPDATE`), `project_members` (membership + assignee verification).

---

### 7.5 `PATCH /api/tasks/{taskId}/status`
- **Purpose:** Dedicated lightweight endpoint for updating task status (used by Screen 9 Board quick status `<select>` and Screen 4 My Work inline status selector).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of the task's parent `projectId`.
- **Path Parameters:** `taskId` (`UUID`).
- **Request Body:**
  ```json
  {
    "status": "COMPLETED"
  }
  ```
- **Validation Rules:** `status` required, must be one of `TO_DO`, `IN_PROGRESS`, `COMPLETED`.
- **Success Response (`200 OK`):** Updated `TaskDetailDto`.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `tasks` (`UPDATE status, updated_at`), `project_members` (auth check).

---

### 7.6 `DELETE /api/tasks/{taskId}`
- **Purpose:** Permanently delete a task and its comments (`ON DELETE CASCADE`).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:**
  - **Project `OWNER`:** Can delete **any task** in their project.
  - **Project `MEMBER`:** Can delete **only tasks they created** (`task.createdBy == currentUserId`).
  - Attempting to delete another member's task as a non-owner returns `403 Forbidden`.
- **Path Parameters:** `taskId` (`UUID`).
- **Success Response (`204 No Content`):** Empty body.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `tasks` (`DELETE` → cascades `comments`), `project_members` (role check).

---

## 8. Group 7 — Comments (`/api/tasks/{taskId}/comments` & `/api/comments/{commentId}`)

> **MVP Scope Note:** Supports viewing, creating, and deleting comments only. Comment editing (`PUT`/`PATCH`) is deferred per Phase 3.

### 8.1 `GET /api/tasks/{taskId}/comments`
- **Purpose:** Retrieve chronological discussion comments for `{taskId}` (Screen 13).
- **Authentication:** Required.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of the task's parent `projectId`.
- **Path & Query Parameters:** `taskId` (`UUID`), optional `page` (default `0`), `size` (default `50`, ordered `createdAt ASC`).
- **Success Response (`200 OK`):** `PagedResponse<CommentDto>`:
  ```json
  {
    "items": [
      {
        "id": "990e8400-...",
        "taskId": "f9e8d7c6-...",
        "content": "Schema constraints look solid. Ready for Phase 4.",
        "author": {
          "id": "550e8400-...",
          "fullName": "Aarav Sharma",
          "role": "OWNER"
        },
        "canDelete": true,
        "createdAt": "2026-12-14T15:10:00Z"
      }
    ],
    "page": 0,
    "size": 50,
    "totalElements": 1,
    "totalPages": 1,
    "hasNext": false
  }
  ```
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `comments`, `tasks`, `project_members`, `users`.

---

### 8.2 `POST /api/tasks/{taskId}/comments`
- **Purpose:** Post a new comment on `{taskId}` (Screen 13).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Project `OWNER` or `MEMBER` of the task's parent `projectId`.
- **Path Parameters:** `taskId` (`UUID`).
- **Request Body:**
  ```json
  {
    "content": "Updated the task priority after our team check-in."
  }
  ```
- **Validation Rules:** `content` required, trimmed length `1..2000` chars (rejects whitespace-only strings).
- **Success Response (`201 Created`):** Newly persisted `CommentDto`.
- **Error Status Codes:** `400` (blank or >2000 chars), `401`, `403`, `404`.
- **Database Entities:** `comments` (`INSERT`), `tasks`, `project_members`.

---

### 8.3 `DELETE /api/comments/{commentId}`
- **Purpose:** Delete an existing comment (Screen 13).
- **Authentication:** Required + CSRF header.
- **Role / Permissions:** Comment **author** (`comment.authorId == currentUserId` while still a project member) OR **Project `OWNER`** of the parent project (`403 Forbidden` otherwise).
- **Path Parameters:** `commentId` (`UUID`).
- **Success Response (`204 No Content`):** Empty body.
- **Error Status Codes:** `400`, `401`, `403`, `404`.
- **Database Entities:** `comments` (`DELETE`), `tasks`, `project_members`.

---

## 9. Screen-to-API Mapping Summary

| Phase 2 Screen | Primary Endpoints Consumed |
| :--- | :--- |
| **1–2. Login / Register** | `GET /api/auth/csrf`, `POST /api/auth/login`, `POST /api/auth/register` |
| **3. Main Dashboard** | `GET /api/dashboard` |
| **4. My Work** | `GET /api/tasks/assigned`, `PATCH /api/tasks/{taskId}/status` |
| **5–6. Project List / Create** | `GET /api/projects`, `POST /api/projects` |
| **7–8. Project Overview / Edit** | `GET /api/projects/{id}`, `PUT /api/projects/{id}`, `DELETE /api/projects/{id}` |
| **9–10. Project Board / Create Task** | `GET /api/projects/{id}/tasks`, `GET /api/projects/{id}/members`, `POST /api/projects/{id}/tasks`, `PATCH /api/tasks/{id}/status` |
| **11–13. Task Details / Edit / Comments** | `GET /api/tasks/{id}`, `PUT`/`PATCH /api/tasks/{id}`, `DELETE /api/tasks/{id}`, `GET/POST /api/tasks/{id}/comments`, `DELETE /api/comments/{id}` |
| **14–15. Team Management / Add Member** | `GET /api/projects/{id}/members`, `POST /api/projects/{id}/members`, `DELETE /api/projects/{id}/members/{uid}` |
| **16–17. User Profile / Basic Settings** | `GET /api/users/me`, `PUT /api/users/me`, `POST /api/auth/logout` |
