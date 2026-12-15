# WORKLY — Entity-Relationship Diagram (Phase 3)

> **Product:** WORKLY (*Better work. Together.*)
> **Database:** PostgreSQL (`UUID` Primary Keys, `TIMESTAMPTZ`, `DATE`, `VARCHAR`)
> **Reference:** Detailed column types, constraints, indexes, and deletion rules are documented in `docs/database-design.md`.

---

## 1. Mermaid ER Diagram

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar full_name "NOT NULL (2..100)"
        varchar email UK "NOT NULL, case-insensitive unique"
        varchar password_hash "NOT NULL (BCrypt)"
        varchar job_title "NULL (0..80)"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }

    PROJECTS {
        uuid id PK
        varchar name "NOT NULL (2..100)"
        varchar description "NULL (0..1000)"
        uuid owner_id FK "NOT NULL -> USERS.id (RESTRICT)"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }

    PROJECT_MEMBERS {
        uuid id PK
        uuid project_id FK "NOT NULL -> PROJECTS.id (CASCADE)"
        uuid user_id FK "NOT NULL -> USERS.id (RESTRICT)"
        varchar role "NOT NULL (OWNER | MEMBER)"
        timestamptz joined_at "NOT NULL"
    }

    TASKS {
        uuid id PK
        uuid project_id FK "NOT NULL -> PROJECTS.id (CASCADE)"
        varchar title "NOT NULL (2..160)"
        varchar description "NULL (0..4000)"
        varchar status "NOT NULL (TO_DO | IN_PROGRESS | COMPLETED)"
        varchar priority "NOT NULL (LOW | MEDIUM | HIGH)"
        date due_date "NULL"
        uuid created_by FK "NOT NULL -> USERS.id (RESTRICT)"
        uuid assignee_id FK "NULL -> PROJECT_MEMBERS (SET NULL on member removal)"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }

    COMMENTS {
        uuid id PK
        uuid task_id FK "NOT NULL -> TASKS.id (CASCADE)"
        uuid author_id FK "NOT NULL -> USERS.id (RESTRICT)"
        varchar content "NOT NULL (1..2000)"
        timestamptz created_at "NOT NULL"
    }

    USERS ||--o{ PROJECTS : "owns (owner_id)"
    USERS ||--o{ PROJECT_MEMBERS : "participates via (user_id)"
    PROJECTS ||--|{ PROJECT_MEMBERS : "has members (project_id)"
    PROJECTS ||--o{ TASKS : "contains (project_id)"
    USERS ||--o{ TASKS : "creates (created_by)"
    PROJECT_MEMBERS ||--o{ TASKS : "assigned to (project_id, assignee_id)"
    TASKS ||--o{ COMMENTS : "has discussions (task_id)"
    USERS ||--o{ COMMENTS : "authors (author_id)"
```

---

## 2. Relationship Cardinality Summary (Beginner-Friendly Guide)

1. **`USERS` → `PROJECTS` (`1 : N`, `owns`):**
   One registered user can own zero, one, or many projects. Every project must have exactly one owner (`projects.owner_id NOT NULL`), kept consistent with a matching `PROJECT_MEMBERS` row (`role = 'OWNER'`) via database constraints and atomic `@Transactional` backend logic.
2. **`USERS` ↔ `PROJECTS` via `PROJECT_MEMBERS` (`M : N`, `participates`):**
   One user can belong to many projects, and one project can have many members. The `PROJECT_MEMBERS` table resolves this many-to-many relationship and enforces `UNIQUE (project_id, user_id)` so a user cannot be added to the same project twice.
3. **`PROJECTS` → `TASKS` (`1 : N`, `contains`):**
   Every task belongs to exactly one project (`project_id NOT NULL`), and a project can contain zero or many tasks.
4. **`USERS` → `TASKS` (`1 : N`, `creates`):**
   Every task records its creator (`created_by NOT NULL`) so the backend can enforce *"Project members can delete only tasks they created"*.
5. **`PROJECT_MEMBERS` → `TASKS` (`1 : N optional`, `assigned to`):**
   A task may be unassigned (`assignee_id IS NULL`) or assigned to **one current member** of that same project. The composite constraint `(project_id, assignee_id) → project_members(project_id, user_id)` guarantees at the database level that a task can never be assigned to a non-member, and removing a member sets `assignee_id = NULL` rather than deleting the task.
6. **`TASKS` → `COMMENTS` (`1 : N`, `has discussions`):**
   A task can have zero or many comments; each comment belongs to exactly one task.
7. **`USERS` → `COMMENTS` (`1 : N`, `authors`):**
   Every comment records its author (`author_id NOT NULL`) so the UI displays who wrote it and backend authorization lets authors (or Project Owners) delete comments.
