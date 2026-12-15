# WORKLY — User Workflows (Phase 1)

> **Product Name:** WORKLY (*Better work. Together.*)
> **Purpose:** Step-by-step end-to-end user journeys connecting the React UI, Spring Boot REST API, JWT Security, and PostgreSQL database.

---

## High-Level System Flow

```mermaid
flowchart LR
    U["User in Browser (React + TypeScript)"] -->|"REST JSON + HttpOnly JWT Cookie + CSRF Header"| S["Spring Boot API + Spring Security"]
    S -->|"Spring Data JPA"| DB[("PostgreSQL (Source of Truth)")]
    DB -->|"Persisted Rows"| S
    S -->|"HTTP Status + JSON DTO"| U
```

---

## Workflow 1: User Registration & Login

### 1A. New User Registration
1. **User Action:** Visits `/register`, enters **Full Name**, **Email**, and **Password** (minimum 8 characters), and clicks the Emerald **Create Account** button.
2. **Frontend (React):** Performs client-side validation (required fields, email format, password length) and sends `POST /api/auth/register` with `credentials: 'include'` (and the CSRF token header).
3. **Backend (Spring Boot):**
   - Checks if `email` already exists in PostgreSQL `users` table (returns `409 Conflict` if duplicate).
   - Hashes the password using BCrypt.
   - Saves the new `User` row in PostgreSQL.
   - Generates a signed JWT and sets it inside an **`HttpOnly` cookie** (`Secure` and `SameSite` configured; never exposed to frontend JavaScript).
4. **Expected Outcome:** Browser stores the `HttpOnly` cookie automatically; frontend receives only the non-sensitive user profile summary, loads the Dashboard (`/dashboard`), and displays the WORKLY Deep Navy sidebar with an empty-state prompt to create their first project.

### 1B. Existing User Login & Logout
1. **User Action:** Visits `/login`, enters **Email** and **Password**, and clicks **Sign In**.
2. **Frontend:** Sends `POST /api/auth/login` with `credentials: 'include'` and CSRF token header.
3. **Backend:** Spring Security `AuthenticationManager` verifies email and BCrypt password hash against PostgreSQL.
4. **Expected Outcome:**
   - **Valid credentials:** Backend sets the `HttpOnly` JWT cookie (`Secure`, `SameSite`) and returns `200 OK` with non-sensitive user profile summary (`id`, `fullName`, `email`, `jobTitle`). Frontend navigates to `/dashboard`.
   - **Invalid credentials:** Backend returns `401 Unauthorized`. Frontend displays an accessible inline error message.
5. **Logout:** Clicking **Sign Out** sends `POST /api/auth/logout`, clearing the `HttpOnly` JWT cookie (`Max-Age=0`) on the server and returning the user to `/login`.

---

## Workflow 2: Authenticated User Dashboard

1. **Trigger:** User lands on `/dashboard` after login or clicks **Dashboard** in the Deep Navy sidebar.
2. **Frontend:** Sends `GET /api/dashboard` with `credentials: 'include'` (the browser automatically attaches the `HttpOnly` JWT cookie).
3. **Backend:**
   - Validates the JWT from the `HttpOnly` cookie and extracts the authenticated `userId`.
   - Queries PostgreSQL for all projects where the user is `OWNER` or `MEMBER`.
   - Queries tasks assigned to `userId` (and summary counts across accessible projects).
4. **Expected Outcome:** On a Warm White (`#F5F7F3`) canvas with Pure White (`#FFFFFF`) cards, the user sees:
   - Summary KPI cards (e.g., *Active Projects*, *To Do*, *In Progress*, *Completed*).
   - **"My Assigned Tasks"** list highlighting priorities (`Low`, `Medium`, `High`) and due dates.
   - **"Recent Projects"** cards with quick navigation and a primary **New Project** CTA.

---

## Workflow 3: Creating & Managing Group Projects

1. **User Action:** User clicks **New Project** (from the Dashboard or Sidebar), fills in **Project Name** and **Description** in a modal/form, and clicks **Create Project**.
2. **Frontend:** Sends `POST /api/projects`.
3. **Backend (Transactional):**
   - Inserts a new row into `projects` in PostgreSQL.
   - Automatically inserts a row into `project_members` linking `(project_id, current_user_id, role = 'OWNER')`.
4. **Expected Outcome:** The new project immediately appears in the user's **Projects** list and opens its Project Workspace view.
5. **Project Editing / Deletion (Owner Only):**
   - The Project Owner opens **Project Settings** inside the project, updates title/description (`PUT /api/projects/{id}`), or triggers **Delete Project** in the **Danger Zone** confirmation dialog (`DELETE /api/projects/{id}`).
   - Deleting a project cascades cleanly to its memberships, tasks, and task comments in PostgreSQL.
   - Non-owners do not see the Settings tab and receive `403 Forbidden` if attempted via API.

---

## Workflow 4: Viewing Projects & Managing Project Members

### 4A. Viewing Accessible Projects
1. **User Action:** Clicks **Projects** in the sidebar.
2. **API Call:** `GET /api/projects`.
3. **Backend:** Returns only projects where `project_members.user_id = currentUserId`, along with the user's role (`OWNER` or `MEMBER`) and task counts.

### 4B. Adding a Project Member (Owner Only)
1. **User Action:** Project Owner opens the **Members** tab/panel inside a project, types a teammate's **exact registered email address**, and clicks **Add Member**. (No public user directory or autocomplete list is exposed.)
2. **API Call:** `POST /api/projects/{projectId}/members` `{ "email": "teammate@example.com" }` (with `HttpOnly` cookie + CSRF header).
3. **Backend:**
   - Verifies caller is `OWNER` of `projectId` (`403` otherwise).
   - Looks up target user by exact email (case-insensitive normalized) in `users`.
   - If not registered, returns `404 Not Found` and the UI shows a clear message (*"No registered WORKLY user found with that email address."*).
   - Checks if already a member (`409 Conflict` if duplicate).
   - Inserts `(project_id, target_user_id, role = 'MEMBER')` into PostgreSQL.
4. **Expected Outcome:** Teammate appears in the project's Member list and can immediately see the project when they log in or refresh.

### 4C. Removing a Project Member (Owner Only)
1. **User Action:** Project Owner clicks **Remove** beside a `MEMBER` and confirms in a confirmation dialog. (`MEMBER` users cannot remove themselves or others.)
2. **API Call:** `DELETE /api/projects/{projectId}/members/{userId}`.
3. **Backend (Transactional):**
   - Verifies caller is `OWNER` (`403 Forbidden` for `MEMBER` callers). Rejects removing the `OWNER` (`400 Bad Request`).
   - Unassigns any tasks in `projectId` currently assigned to `userId` (`assignee_id = NULL`).
   - Deletes the `project_members` row.
4. **Expected Outcome:** Member list updates; removed user loses access immediately (`403 Forbidden` on subsequent project/task requests).

---

## Workflow 5: Creating, Assigning & Tracking Tasks

```mermaid
sequenceDiagram
    actor M as Project Member / Owner
    participant UI as React Project Workspace
    participant API as Spring Boot REST API
    participant DB as PostgreSQL

    M->>UI: Click "New Task" (Title, Desc, Priority, Due Date, Assignee)
    UI->>API: POST /api/projects/{projectId}/tasks (HttpOnly Cookie + CSRF)
    API->>DB: Verify caller is project member
    API->>DB: Verify assignee (if set) is project member
    API->>DB: INSERT INTO tasks (status = 'To Do', ...)
    DB-->>API: Saved Task
    API-->>UI: 201 Created (Task DTO)
    UI-->>M: Task card/row renders in "To Do"
```

1. **Create Task:** Inside `/projects/{projectId}`, any member clicks **New Task**, enters **Title**, optional **Description**, **Priority** (`Low`, `Medium`, `High` — default `Medium`), optional **Due Date**, and optional **Assignee** (dropdown populated strictly from current project members). Status defaults to `To Do` (or user-selected initial status).
2. **Update Status / Priority / Assignee / Due Date:**
   - Users can change task status (`To Do` → `In Progress` → `Completed`), priority (`Low`, `Medium`, `High`), due date, or assignee directly from the Task Detail panel or quick status selector (`PATCH /api/tasks/{taskId}`).
   - Backend checks caller membership in the task's project and validates that any new assignee is also a member of that project.
3. **Task Deletion:**
   - A Project Member can delete **only tasks they created** (`DELETE /api/tasks/{taskId}`); a Project Owner can delete **any task** in the project. Attempting to delete another member's task as a non-owner returns `403 Forbidden`.
4. **Outcome:** All changes persist in PostgreSQL and reflect immediately across the project board/list and the assignee's Dashboard.

---

## Workflow 6: Viewing Task Details & Team Discussion (Comments)

1. **Open Task Detail:** User clicks any task card or row in the Project Workspace or Dashboard.
2. **API Call:** `GET /api/tasks/{taskId}` (returns task metadata, project context, assignee details, and ordered list of comments via `GET /api/tasks/{taskId}/comments` or bundled detail DTO).
3. **Post Comment:**
   - User types a message in the **Discussion** box and clicks **Post Comment** (or submits the comment form).
   - Frontend sends `POST /api/tasks/{taskId}/comments` `{ "body": "..." }`.
   - Backend verifies project membership, validates non-empty comment body, and saves `(task_id, author_id, body, created_at)` in PostgreSQL.
4. **Delete Comment:**
   - Comment author (or Project Owner) clicks **Delete** on a comment and confirms → `DELETE /api/comments/{commentId}`.
5. **Expected Outcome:** All project members viewing that task see the persisted comment history with author names and timestamps.

---

## Workflow 7: User Profile & Basic Settings

1. **User Action:** Clicks their user avatar/profile link in the bottom of the Deep Navy sidebar → opens `/settings`.
2. **View & Edit Profile:** Displays registered email (read-only identifier in baseline), **Full Name**, and optional **Job Title / Role Label**.
3. **Save Changes:** Submits `PUT /api/users/me`.
4. **Expected Outcome:** Backend updates the `users` table in PostgreSQL and returns the updated profile DTO; React updates the active user display in the sidebar/header immediately.
