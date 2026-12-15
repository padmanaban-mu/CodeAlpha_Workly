# WORKLY — Relational Database Design (Phase 3)

> **Product:** WORKLY (*Better work. Together.*)
> **Database:** PostgreSQL 16+ (Single Persistent Source of Truth)
> **ORM / Backend:** Java 21, Spring Boot, Spring Data JPA
> **Phase Scope:** Architectural & relational schema design only — **no SQL scripts or JPA `@Entity` code are generated in this document.**

---

## 1. Entity Analysis: Why Exactly 5 Tables?

After auditing all Phase 1 requirements (`FR-01`–`FR-13`) and all 17 Phase 2 screens, WORKLY requires **exactly 5 core tables**:

1. **`users`** — Registered accounts, credentials (BCrypt hash), and profile details.
2. **`projects`** — Collaborative project workspaces owned by a user.
3. **`project_members`** — Join/association table linking users to projects with a project-scoped role (`OWNER` or `MEMBER`).
4. **`tasks`** — Work items belonging to a project, tracking creator, optional project-member assignee, status, priority, and due date.
5. **`comments`** — Discussion messages attached to a specific task and authored by a user.

### Why No Additional Tables Are Necessary Right Now
- **No `sessions` or `jwt_tokens` table:** WORKLY uses **stateless JWT authentication inside an `HttpOnly` cookie**. Storing JWTs in the database would defeat stateless verification and violate the rule against storing tokens unnecessarily.
- **No `roles` lookup table:** There are only two fixed project-scoped roles (`OWNER`, `MEMBER`). A PostgreSQL `CHECK` constraint paired with a Java `enum` (`ProjectRole`) is simpler, faster (zero extra joins), and strictly bounded.
- **No `notifications` or `activity_logs` tables:** In-app notifications and real-time WebSocket updates are **Phase 8 Optional Enhancements** and must not bloat the Phase 3 core schema.
- **No derived count tables:** Counts such as *"4 of 10 tasks completed"* or *"5 comments"* are computed cleanly with SQL `COUNT` / `GROUP BY` queries rather than storing redundant counters that can drift out of sync.

---

## 2. Key Architectural Decisions (Mentor Guide)

### 2.1 Primary Key Strategy: `UUID` Everywhere
Every table uses **`UUID`** (128-bit universally unique identifier, native PostgreSQL `uuid` type) as its primary key (`id`).
- **Why `UUID` instead of auto-incrementing integers (`1, 2, 3...`)?**
  1. **Security against ID guessing (Enumeration):** With sequential IDs (`/projects/1`, `/projects/2`), anyone knows how many projects exist and can guess neighboring IDs. Random UUIDs (`uuid` v4) cannot be guessed.
  2. **Clean JPA & API ergonomics:** Primary keys stay consistent across frontend routes (`/projects/:projectId`), REST APIs, and PostgreSQL without exposing internal row counts.
  3. **Native PostgreSQL support:** Unlike storing UUIDs as 36-character text strings, PostgreSQL's `uuid` type stores them compactly in **16 bytes** with fast B-tree indexing.

### 2.2 Timestamp Handling: `TIMESTAMPTZ` vs `DATE`
- **Account, project, membership, task, and comment timestamps (`created_at`, `updated_at` on users/projects/tasks, and `joined_at` on project_members)** use **`TIMESTAMPTZ`** (*Timestamp with Time Zone*). PostgreSQL stores `TIMESTAMPTZ` internally in UTC so teammates in different time zones always see accurate chronological ordering.
- **Comments retain `created_at` only:** Because MVP supports creating and deleting comments (comment editing is deferred), `comments` does not include an unnecessary `updated_at` column.
- **Task `due_date`** uses **`DATE`** (calendar date without time or timezone).
  *Why?* If a deadline is `"2026-12-20"` and stored as a timestamp, a user in UTC+5:30 and a user in UTC-5 could see two different calendar days. `DATE` ensures a due date means the exact same calendar day for everyone.

### 2.3 Text & Enum Representation
- **Sensible `VARCHAR(n)` limits** match Phase 2 UI validation limits (`full_name` `100`, `email` `255`, `project.name` `100`, `project.description` `1000`, `task.title` `160`, `task.description` `4000`, `comment.content` `2000`) so oversized payloads are rejected cleanly at both API and DB layers.
- **No `DECIMAL` columns:** WORKLY has no currency, pricing, or fractional measurements; integer counts are queried dynamically.
- **Confirmed Uppercase Enum Storage + `CHECK` Constraints:** Storing `status`, `priority`, and `role` as uppercase `VARCHAR(20)` values with PostgreSQL `CHECK` constraints works seamlessly with Spring Data JPA (`@Enumerated(EnumType.STRING)`) and avoids brittle PostgreSQL native `CREATE TYPE` enum migration issues:

| Domain Concept | PostgreSQL Stored Value (`CHECK`) | Java Enum (`@Enumerated(EnumType.STRING)`) | User-Facing UI Label |
| :--- | :--- | :--- | :--- |
| **Task Status** | `TO_DO`, `IN_PROGRESS`, `COMPLETED` | `TaskStatus.TO_DO`, `IN_PROGRESS`, `COMPLETED` | `To Do`, `In Progress`, `Completed` |
| **Task Priority** | `LOW`, `MEDIUM`, `HIGH` | `TaskPriority.LOW`, `MEDIUM`, `HIGH` | `Low`, `Medium`, `High` |
| **Project Role** | `OWNER`, `MEMBER` | `ProjectRole.OWNER`, `MEMBER` | `Owner`, `Member` |

---

## 3. Detailed Table Specifications

---

### Table 1: `users`
- **Purpose:** Stores registered user accounts, authentication password hashes, and personal profile details. *(Note: `default_project_view` is intentionally omitted because Phase 2 confirmed workspace view preference is outside the MVP.)*

| Column | PostgreSQL Type | Nullable | Default | Constraints & Validation | Purpose / Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `UUID` | `NOT NULL` | App/DB UUID | **Primary Key** (`pk_users`) | Unique immutable user identifier |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | — | `CHECK (char_length(btrim(full_name)) >= 2)` | User's display name (Unicode-safe) |
| `email` | `VARCHAR(255)` | `NOT NULL` | — | **Unique** (case-insensitive via unique index on `LOWER(email)`) | Login identifier & exact-email project invite key |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | — | Non-empty BCrypt hash | Never stores plaintext password or JWT |
| `job_title` | `VARCHAR(80)` | `NULL` | `NULL` | Optional profile role label | Shown on Profile Screen (Screen 16) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Account registration timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Last profile update timestamp |

- **Indexes:**
  - `pk_users` (`id`)
  - `uq_users_email_lower` on `LOWER(email)` — guarantees `Alice@workly.io` and `alice@workly.io` cannot register twice and makes exact-email login and member invite lookups instant.
- **Relationships:**
  - One user can own **many** `projects` (`projects.owner_id`).
  - One user can belong to **many** projects through `project_members` (`project_members.user_id`).
  - One user can create **many** `tasks` (`tasks.created_by`), be assigned **many** `tasks` (`tasks.assignee_id`), and author **many** `comments` (`comments.author_id`).

---

### Table 2: `projects`
- **Purpose:** Stores collaborative group project workspaces.

| Column | PostgreSQL Type | Nullable | Default | Constraints & Validation | Purpose / Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `UUID` | `NOT NULL` | App/DB UUID | **Primary Key** (`pk_projects`) | Unique project identifier |
| `name` | `VARCHAR(100)` | `NOT NULL` | — | `CHECK (char_length(btrim(name)) >= 2)` | Project title (Screens 5–8) |
| `description` | `VARCHAR(1000)` | `NULL` | `NULL` | Optional project summary | Project description (Screens 6–8) |
| `owner_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_projects_owner`) → `users(id)` `ON DELETE RESTRICT` | Project Owner reference |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Project creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Last project metadata update timestamp |

- **Indexes:**
  - `pk_projects` (`id`)
  - `idx_projects_owner_id` (`owner_id`) — speeds up owner lookups and FK checks.
- **Relationships:**
  - Owned by **one** `users` record (`owner_id`).
  - Has **many** `project_members` (including the Owner's own membership row with `role = 'OWNER'`).
  - Contains **many** `tasks`.
- **Deletion Behaviour:**
  - Deleting a `project` cascades to its `project_members`, `tasks`, and `comments` (because tasks and memberships have no existence outside their project).
  - Deleting a `user` who owns a project is **restricted** (`ON DELETE RESTRICT`) so shared team projects are never accidentally destroyed when an account is touched.

---

### Table 3: `project_members`
- **Purpose:** Bridges `users` and `projects` (many-to-many relationship) while storing each user's project-scoped role and join timestamp.

| Column | PostgreSQL Type | Nullable | Default | Constraints & Validation | Purpose / Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `UUID` | `NOT NULL` | App/DB UUID | **Primary Key** (`pk_project_members`) | Surrogate PK for clean Spring Data JPA mapping |
| `project_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_pm_project`) → `projects(id)` `ON DELETE CASCADE` | Target project |
| `user_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_pm_user`) → `users(id)` `ON DELETE RESTRICT` | Member user |
| `role` | `VARCHAR(20)` | `NOT NULL` | `'MEMBER'` | `CHECK (role IN ('OWNER', 'MEMBER'))` | Project-scoped role |
| `joined_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | When user joined/created the project |

- **Unique & Integrity Constraints:**
  - `uq_project_members_project_user` **UNIQUE (`project_id`, `user_id`)** — **prevents duplicate membership** and serves as the parent target for the composite foreign key on `tasks(project_id, assignee_id)`.
  - `uq_project_members_single_owner` **Partial Unique Index** on `project_id WHERE role = 'OWNER'` — enforces **at most one** `OWNER` membership row per project (preventing two simultaneous owners in `project_members`).
- **Indexes:**
  - `pk_project_members` (`id`)
  - `uq_project_members_project_user` (`project_id, user_id`) — speeds up membership/permission checks on `(project_id, current_user_id)`.
  - `idx_project_members_user_id` (`user_id`) — speeds up *"list all projects accessible to me"* (`GET /api/projects` & Dashboard).

#### Project Ownership Consistency (`projects.owner_id` ↔ `project_members.role = 'OWNER'`)
Every project in WORKLY stores its owner in `projects.owner_id` **and** includes that owner as a member row in `project_members` with `role = 'OWNER'` (so task assignment validation and *"projects accessible to me"* queries treat all project participants uniformly). Keeping these two representations consistent requires **both** database constraints and transactional backend logic:

- **What Database Constraints Enforce:**
  1. `projects.owner_id` (`NOT NULL`, `FK -> users(id) ON DELETE RESTRICT`) ensures every project row references an existing user and blocks deleting a user while they own a project.
  2. `uq_project_members_project_user` (`UNIQUE (project_id, user_id)`) prevents duplicate membership rows for the same user in a project.
  3. `uq_project_members_single_owner` (`UNIQUE (project_id) WHERE role = 'OWNER'`) prevents **more than one** `OWNER` row in `project_members` for the same project.
  - *Important Distinction:* A partial unique index alone guarantees **at most one** owner row in `project_members`; by itself, it cannot prevent **zero** `OWNER` rows (if the row were deleted) and cannot cross-check across tables that the `OWNER` row's `user_id` matches `projects.owner_id`.
- **What Transactional Backend Logic Enforces (`@Transactional`):**
  1. **Atomic Creation:** Creating a project inserts into `projects` (`owner_id = creator`) and `project_members` (`user_id = creator, role = 'OWNER'`) inside a single `@Transactional` boundary so both succeed or both roll back.
  2. **Exactly-One-Owner Protection:** The backend forbids removing the `OWNER` via `DELETE /api/projects/{id}/members/{userId}` (`400`/`403` — the owner must delete the project instead), ensuring a live project never drops to zero `OWNER` rows and `projects.owner_id` always matches the `OWNER` membership row.
  3. **Atomic Ownership Transfer (Future Enhancement):** If ownership transfer is ever added later, a single `@Transactional` method must update `projects.owner_id`, set the previous owner's `project_members.role` to `'MEMBER'`, and set the new owner's `project_members.role` to `'OWNER'` together.
  4. **Consistent Deletion:** Deleting a project (`DELETE /api/projects/{id}`, `OWNER` only) deletes the `projects` row, and `ON DELETE CASCADE` removes all `project_members`, `tasks`, and `comments` for that project atomically so no orphaned or mismatched ownership rows remain.

---

### Table 4: `tasks`
- **Purpose:** Stores tasks inside a project, including lifecycle status, priority, due date, creator, and optional project-member assignee.

| Column | PostgreSQL Type | Nullable | Default | Constraints & Validation | Purpose / Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `UUID` | `NOT NULL` | App/DB UUID | **Primary Key** (`pk_tasks`) | Unique task identifier |
| `project_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_tasks_project`) → `projects(id)` `ON DELETE CASCADE` | Owning project |
| `title` | `VARCHAR(160)` | `NOT NULL` | — | `CHECK (char_length(btrim(title)) >= 2)` | Task title (Screens 9–12) |
| `description` | `VARCHAR(4000)` | `NULL` | `NULL` | Optional detailed notes | Task description (Screens 10–12) |
| `status` | `VARCHAR(20)` | `NOT NULL` | `'TO_DO'` | `CHECK (status IN ('TO_DO', 'IN_PROGRESS', 'COMPLETED'))` | Maps to UI: `To Do`, `In Progress`, `Completed` |
| `priority` | `VARCHAR(20)` | `NOT NULL` | `'MEDIUM'` | `CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH'))` | Maps to UI: `Low`, `Medium`, `High` |
| `due_date` | `DATE` | `NULL` | `NULL` | Optional calendar due date | Deadline without timezone drift |
| `created_by` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_tasks_creator`) → `users(id)` `ON DELETE RESTRICT` | Author/creator for permission & audit |
| `assignee_id` | `UUID` | `NULL` | `NULL` | **Foreign Key** (`fk_tasks_assignee`) → `users(id)` `ON DELETE SET NULL` **AND Composite FK** (`fk_tasks_project_assignee`) `(project_id, assignee_id)` → `project_members(project_id, user_id)` | Ensures assignee is `NULL` or a current member of this exact project |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Task creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Last task update timestamp |

- **How the Composite Foreign Key Enforces Business Rule #6 & #11:**
  - In PostgreSQL, a composite foreign key `(project_id, assignee_id) REFERENCES project_members(project_id, user_id)` uses `MATCH SIMPLE` by default:
    - When `assignee_id IS NULL` (*Unassigned*), PostgreSQL allows the row without requiring a match.
    - When `assignee_id IS NOT NULL`, PostgreSQL **physically blocks** assigning a task to any user who is not a member of that exact `project_id`!
  - **When removing a member (Rule #11):** The Spring Boot service runs inside `@Transactional`: first updating `tasks` (`assignee_id = NULL` where `project_id = ? AND assignee_id = ?`), then deleting the `project_members` row (`ON DELETE RESTRICT` on the composite FK acts as a safety net so a buggy delete can never leave an invalid assignee!).
- **Why `created_by` references `users(id)` instead of `project_members`:**
  - If a member creates a task and is later removed from the project, the task stays intact in the project with `created_by` still accurately pointing to who created it.
- **Indexes:**
  - `pk_tasks` (`id`)
  - `idx_tasks_project_status` (`project_id, status`) — powers Kanban Board columns & project progress counts.
  - `idx_tasks_assignee_status` (`assignee_id, status`) — powers **Dashboard** KPI counts and **My Work** screen (`/my-work`).
  - `idx_tasks_project_assignee` (`project_id, assignee_id`) — speeds up unassignment when removing a member.
  - `idx_tasks_created_by` (`created_by`) — speeds up creator permission checks.

---

### Table 5: `comments`
- **Purpose:** Stores task-level team discussion messages in chronological order. *(MVP supports creating and deleting comments; comment editing is deferred, so `updated_at` is omitted.)*

| Column | PostgreSQL Type | Nullable | Default | Constraints & Validation | Purpose / Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `UUID` | `NOT NULL` | App/DB UUID | **Primary Key** (`pk_comments`) | Unique comment identifier |
| `task_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_comments_task`) → `tasks(id)` `ON DELETE CASCADE` | Parent task |
| `author_id` | `UUID` | `NOT NULL` | — | **Foreign Key** (`fk_comments_author`) → `users(id)` `ON DELETE RESTRICT` | Comment author |
| `content` | `VARCHAR(2000)` | `NOT NULL` | — | `CHECK (char_length(btrim(content)) >= 1)` | Comment body text (plain text; escaped in UI) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | — | Comment post timestamp |

- **Indexes:**
  - `pk_comments` (`id`)
  - `idx_comments_task_created_at` (`task_id, created_at`) — loads task comments in chronological order (`ORDER BY created_at ASC`) without sorting overhead, and speeds up per-task comment counts (`GROUP BY task_id`).
  - `idx_comments_author_id` (`author_id`) — supports author FK integrity.

---

## 4. Deletion & Referential Integrity Matrix

| Action | Triggered Behaviour Across Tables | Integrity Guarantee |
| :--- | :--- | :--- |
| **Delete a Comment** | Deletes single `comments` row. | Zero impact on `tasks` or `users`. |
| **Delete a Task** | Deletes `tasks` row → `ON DELETE CASCADE` removes its `comments`. | Zero impact on `projects` or `users`. |
| **Remove a Member (`OWNER` only)** | `@Transactional`: (1) `UPDATE tasks SET assignee_id = NULL WHERE project_id = :pid AND assignee_id = :uid`, (2) `DELETE FROM project_members WHERE project_id = :pid AND user_id = :uid`. | Tasks remain intact (`Unassigned`); `created_by` and `comments` remain intact; member immediately loses project access. |
| **Delete a Project (`OWNER` only)** | Deletes `projects` row → `ON DELETE CASCADE` deletes `project_members`, `tasks`, and `comments` belonging strictly to that project. | `users` rows are untouched; unrelated projects are untouched. |
| **Delete a User Account (Future/Edge)** | Blocked (`ON DELETE RESTRICT`) if user owns projects, created tasks, or authored comments. | Prevents accidental cascading destruction of shared team projects and task history. |

---

## 5. Transaction Boundaries (Spring `@Transactional`)

1. **Create Project (`POST /api/projects`):**
   - Must execute inside **one database transaction**: insert into `projects` (`owner_id = currentUser`) AND insert into `project_members` (`role = 'OWNER'`). If either fails, both roll back so a project without an owner membership row can never exist.
2. **Add Project Member (`POST /api/projects/{id}/members`):**
   - Single transaction: verify caller has `role = 'OWNER'` in `project_members`, look up target user by `LOWER(email)`, reject if missing (`404`) or already a member (`409`), insert `project_members` (`role = 'MEMBER'`).
3. **Remove Member (`DELETE /api/projects/{id}/members/{uid}`):**
   - Single transaction: verify caller is `OWNER` of `project_id` (`403 Forbidden` for `MEMBER` callers, including self-removal), reject removing `OWNER`, unassign all tasks assigned to `uid` in `project_id`, then delete the `project_members` row.
4. **Assign / Update Task (`PATCH` / `PUT /api/tasks/{id}`):**
   - Single transaction: verify caller is a member of `task.project_id`, verify `assignee_id` (if non-null) exists in `project_members` for `task.project_id`, update fields and `updated_at`.
5. **Delete Task (`DELETE /api/tasks/{id}`):**
   - Single transaction: verify caller is `OWNER` of `task.project_id` OR `task.created_by == currentUser` (`403` otherwise), then delete task (cascading its comments).

---

## 6. Data Integrity & Access-Control Implications

- **Zero Cross-Project Data Leakage (IDOR Defense):** Every query for projects, tasks, and comments joins or checks `project_members` using the `user_id` extracted from the server-verified `HttpOnly` JWT cookie (`SecurityContext`).
- **No Sensitive Data in Schema:** Plaintext passwords and JWT tokens are never stored; only BCrypt hashes live in `users.password_hash`.
- **PostgreSQL Foreign-Key Index Rule (Beginner Tip):** Unlike Primary Keys and Unique Constraints, PostgreSQL does **not** automatically create indexes on Foreign Key columns. We explicitly define indexes on `owner_id`, `project_members(user_id)`, `tasks(project_id, status)`, `tasks(assignee_id, status)`, `tasks(created_by)`, and `comments(task_id, created_at)` so joins and deletes stay fast as data grows.

---

## 7. Final Consistency Audit (Phase 1 & Phase 2 Cross-Check)

- **Five-Table Schema Consistency:** `users`, `projects`, `project_members`, `tasks`, and `comments` match across `docs/database-design.md` and `docs/er-diagram.md` with zero unnecessary tables.
- **UUID Primary Keys & Timestamps:** All 5 tables use native PostgreSQL `UUID` primary keys; audit timestamps use `TIMESTAMPTZ`; `tasks.due_date` uses `DATE`; `comments` retains `created_at` only (comment editing deferred).
- **Enum Storage Confirmed:** Uppercase codes (`TO_DO`, `IN_PROGRESS`, `COMPLETED`; `LOW`, `MEDIUM`, `HIGH`; `OWNER`, `MEMBER`) stored in `VARCHAR(20)` with `CHECK` constraints map cleanly to Java enums and UI display labels.
- **Ownership & Membership Integrity:** `projects.owner_id` and `project_members (role = 'OWNER')` are kept consistent via DB constraints + atomic `@Transactional` backend logic; duplicate memberships are blocked by `UNIQUE (project_id, user_id)`.
- **Task Assignment & Member Removal:** Composite FK `(project_id, assignee_id)` → `project_members(project_id, user_id)` prevents assigning tasks to non-members; removing a member atomically sets `assignee_id = NULL` without deleting tasks.
- **Permissions & Security Alignment:** `tasks.created_by` preserves creator-only member task deletion (`OWNER` deletes any); all project/task/comment access is scoped to `project_members`; no plaintext passwords, JWT tokens, or unapproved MVP fields (`default_project_view`, comment editing, notifications) are present.

### Coverage Verification Across Phase 2 Screens
- **Kanban Card fields (Screen 9):** Title (`tasks.title`), Priority (`tasks.priority`), Assignee (`tasks.assignee_id` → `users.full_name`), Due Date (`tasks.due_date`), Comment Count (`COUNT(comments.id)`).
- **Task Details (Screen 12):** Creator (`tasks.created_by` → `users.full_name`), `created_at`, `updated_at`, `description`, `comments` (`comments.content`, `author_id`, `created_at`).
- **Profile & Basic Settings (Screens 16–17):** `users.full_name`, `users.email`, `users.job_title` (Basic Settings workspace view preference remains outside MVP persistence).
