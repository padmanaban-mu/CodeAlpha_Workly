-- =============================================================================
-- WORKLY — PostgreSQL Database Schema (Phase 3.2)
-- Product: WORKLY ("Better work. Together.")
-- Target Engine: PostgreSQL 16+ (uses built-in gen_random_uuid())
--
-- Approved Core Tables (5):
--   1. users
--   2. projects
--   3. project_members
--   4. tasks
--   5. comments
--
-- Ownership Consistency Note (Backend @Transactional + DB Constraints):
--   - SQL constraints guarantee: every project has a non-null owner_id
--     referencing users(id), no duplicate (project_id, user_id) memberships,
--     and at most one 'OWNER' row per project in project_members.
--   - Backend @Transactional logic MUST enforce:
--       (a) Project creation atomically inserts both projects and the creator's
--           project_members row (role = 'OWNER').
--       (b) The project owner cannot be removed or leave via member endpoints,
--           ensuring projects never have zero OWNER rows and projects.owner_id
--           always matches the project_members OWNER row.
--       (c) Any future ownership transfer must update projects.owner_id and
--           both project_members rows atomically.
--
-- Member Removal Note:
--   - Before deleting a member row from project_members, the backend
--     transaction must unassign their tasks in that project:
--       UPDATE tasks SET assignee_id = NULL
--       WHERE project_id = :projectId AND assignee_id = :userId;
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. USERS
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id            UUID          NOT NULL DEFAULT gen_random_uuid(),
    full_name     VARCHAR(100)  NOT NULL,
    email         VARCHAR(255)  NOT NULL,
    password_hash VARCHAR(255)  NOT NULL,
    job_title     VARCHAR(80)       NULL,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT chk_users_full_name_length CHECK (char_length(btrim(full_name)) >= 2),
    CONSTRAINT chk_users_email_not_blank CHECK (char_length(btrim(email)) >= 3),
    CONSTRAINT chk_users_password_hash_not_blank CHECK (char_length(btrim(password_hash)) > 0)
);

-- Case-insensitive unique email index (normalised lowercase lookup & uniqueness)
CREATE UNIQUE INDEX uq_users_email_lower
    ON users (LOWER(email));

-- -----------------------------------------------------------------------------
-- 2. PROJECTS
-- -----------------------------------------------------------------------------
CREATE TABLE projects (
    id          UUID           NOT NULL DEFAULT gen_random_uuid(),
    name        VARCHAR(100)   NOT NULL,
    description VARCHAR(1000)      NULL,
    owner_id    UUID           NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_projects PRIMARY KEY (id),
    CONSTRAINT chk_projects_name_length CHECK (char_length(btrim(name)) >= 2),
    CONSTRAINT fk_projects_owner
        FOREIGN KEY (owner_id)
        REFERENCES users (id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_projects_owner_id
    ON projects (owner_id);

-- -----------------------------------------------------------------------------
-- 3. PROJECT_MEMBERS
-- -----------------------------------------------------------------------------
CREATE TABLE project_members (
    id         UUID         NOT NULL DEFAULT gen_random_uuid(),
    project_id UUID         NOT NULL,
    user_id    UUID         NOT NULL,
    role       VARCHAR(20)  NOT NULL DEFAULT 'MEMBER',
    joined_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_project_members PRIMARY KEY (id),
    CONSTRAINT chk_pm_role CHECK (role IN ('OWNER', 'MEMBER')),
    CONSTRAINT uq_project_members_project_user UNIQUE (project_id, user_id),
    CONSTRAINT fk_pm_project
        FOREIGN KEY (project_id)
        REFERENCES projects (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_pm_user
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON DELETE RESTRICT
);

-- Enforces at most one OWNER row per project in project_members
CREATE UNIQUE INDEX uq_project_members_single_owner
    ON project_members (project_id)
    WHERE role = 'OWNER';

CREATE INDEX idx_project_members_user_id
    ON project_members (user_id);

-- -----------------------------------------------------------------------------
-- 4. TASKS
-- -----------------------------------------------------------------------------
CREATE TABLE tasks (
    id          UUID           NOT NULL DEFAULT gen_random_uuid(),
    project_id  UUID           NOT NULL,
    title       VARCHAR(160)   NOT NULL,
    description VARCHAR(4000)      NULL,
    status      VARCHAR(20)    NOT NULL DEFAULT 'TO_DO',
    priority    VARCHAR(20)    NOT NULL DEFAULT 'MEDIUM',
    due_date    DATE               NULL,
    created_by  UUID           NOT NULL,
    assignee_id UUID               NULL,
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_tasks PRIMARY KEY (id),
    CONSTRAINT chk_tasks_title_length CHECK (char_length(btrim(title)) >= 2),
    CONSTRAINT chk_tasks_status CHECK (status IN ('TO_DO', 'IN_PROGRESS', 'COMPLETED')),
    CONSTRAINT chk_tasks_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT fk_tasks_project
        FOREIGN KEY (project_id)
        REFERENCES projects (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_tasks_creator
        FOREIGN KEY (created_by)
        REFERENCES users (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_tasks_assignee
        FOREIGN KEY (assignee_id)
        REFERENCES users (id)
        ON DELETE SET NULL,
    -- Composite FK guarantees any non-null assignee_id is a member of the exact project_id.
    -- Uses ON DELETE NO ACTION (statement-end check) so:
    --   1. Deleting a member directly while tasks remain assigned is blocked (forcing explicit unassignment first).
    --   2. Deleting an entire project cascades cleanly across both project_members and tasks within one statement.
    CONSTRAINT fk_tasks_project_assignee
        FOREIGN KEY (project_id, assignee_id)
        REFERENCES project_members (project_id, user_id)
        ON DELETE NO ACTION
);

CREATE INDEX idx_tasks_project_status
    ON tasks (project_id, status);

CREATE INDEX idx_tasks_assignee_status
    ON tasks (assignee_id, status);

CREATE INDEX idx_tasks_project_assignee
    ON tasks (project_id, assignee_id);

CREATE INDEX idx_tasks_created_by
    ON tasks (created_by);

-- -----------------------------------------------------------------------------
-- 5. COMMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE comments (
    id         UUID           NOT NULL DEFAULT gen_random_uuid(),
    task_id    UUID           NOT NULL,
    author_id  UUID           NOT NULL,
    content    VARCHAR(2000)  NOT NULL,
    created_at TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_comments PRIMARY KEY (id),
    CONSTRAINT chk_comments_content_not_blank CHECK (char_length(btrim(content)) >= 1),
    CONSTRAINT fk_comments_task
        FOREIGN KEY (task_id)
        REFERENCES tasks (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_comments_author
        FOREIGN KEY (author_id)
        REFERENCES users (id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_comments_task_created_at
    ON comments (task_id, created_at);

CREATE INDEX idx_comments_author_id
    ON comments (author_id);
