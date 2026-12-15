# WORKLY — Project Requirements Specification (Phase 1)

> **Product Name:** WORKLY
> **Tagline:** *Better work. Together.*
> **Phase:** Phase 1 — Product Analysis, Requirements & Architecture Definition
> **Status:** Draft for Review & Approval

---

## 1. Product Identity & Design Direction

WORKLY is a collaborative project management platform that helps teams create projects, organise tasks, assign responsibilities, track progress, and communicate through task discussions.

### Brand & Visual Identity (Mandatory Product Standard)
- **Design Direction:** Modern Professional — a clean, trustworthy, commercial light-theme SaaS interface (not a generic admin template).
- **Official Colour Palette:**
  - **Primary:**
    - Deep Navy (`#172C35`) — Sidebar background, primary brand anchor
    - Emerald (`#087F6E`) — Primary action buttons, sidebar active-state indicators, key focus highlights
    - Fresh Green (`#35A995`) — Positive progress accents, completion states, secondary interactive highlights
    - Soft Mint (`#A7D8CB`) — Subtle active badges, soft highlights, mint-tinted surface accents
  - **Neutrals:**
    - Warm White (`#F5F7F3`) — Main application canvas background
    - Pure White (`#FFFFFF`) — Content cards, modals, task surfaces
    - Soft Border (`#E3EAE6`) — Card hairlines, dividers, input borders
    - Slate Text (`#65756F`) — Secondary labels, metadata, muted captions
    - Dark Text (`#24352F`) — Primary headings and body copy
  - **Forbidden Palettes:** Aubergine, Lime, Coral, Violet, or playful neon themes must not be used as the primary design system.
- **Typography:**
  - **Headings & Branding:** `Plus Jakarta Sans`
  - **Body Text & Controls:** `Inter`
- **Design Principles:** Restrained colour usage, comfortable whitespace, subtle shadows and borders, consistent visual hierarchy, responsive layouts, and WCAG-accessible contrast (white text on Emerald buttons and Deep Navy sidebar).

---

## 2. Problem Statement

Small teams, student project groups, and growing workgroups frequently struggle to coordinate shared work across fragmented tools (chat apps, spreadsheets, and personal to-do lists). As a result:

1. **Unclear ownership:** Team members do not know who is responsible for which deliverable or when it is due.
2. **Poor visibility into progress:** Leaders and contributors lack a single, up-to-date view of what is *To Do*, *In Progress*, and *Completed*.
3. **Disconnected communication:** Context about a task gets buried in general chat threads instead of living alongside the task itself.
4. **Heavyweight enterprise tools:** Many commercial project management suites introduce complex enterprise hierarchies (organisations, workspaces, billing tiers, custom workflows) that overwhelm small collaborative teams.

**WORKLY solves this** by providing a focused, approachable, commercial-grade collaborative workspace where users can organise group projects, assign tasks with clear priorities and due dates, track status transitions, and discuss work directly inside each task — backed by a reliable relational database.

---

## 3. Project Objectives

### Product Objectives
1. **Centralised Team Collaboration:** Enable teams to group related tasks inside shared projects with explicit project membership.
2. **Clear Accountability:** Ensure every task can be assigned to a specific project member, prioritised (`Low`, `Medium`, `High`), scheduled with a due date, and tracked through clear states (`To Do`, `In Progress`, `Completed`).
3. **Contextual Communication:** Keep discussions attached directly to individual tasks via persistent task comments.
4. **Secure Access Control:** Protect user accounts and project data so users only view and modify projects they belong to.

### Engineering & Learning Objectives
1. **True Full-Stack Persistence:** Use PostgreSQL via Spring Data JPA as the single source of truth — never `localStorage`, in-memory mock arrays, or client-only state for persistent data.
2. **Clean Monolithic Architecture:** Build one React + TypeScript frontend, one Java 21 Spring Boot REST API backend, and one PostgreSQL database with clear separation of concerns (Controllers → Services → Repositories → Entities).
3. **Industry-Standard Stateless Auth:** Implement JWT-based authentication and role/membership checks using Spring Security.
4. **Commercial UI Polish:** Deliver a cohesive, responsive SaaS UI following the WORKLY design system rather than a barebones CRUD form.

---

## 4. Target Audience

| Audience Segment | Description | Primary Needs in WORKLY |
| :--- | :--- | :--- |
| **Small Project Teams & Startups** | Cross-functional teams of 3–15 people collaborating on product launches or client deliverables. | Fast project setup, clear task ownership, due date tracking, and task-level comments. |
| **Student & Capstone Groups** | University or bootcamp teams building software or research projects together. | Zero-friction onboarding, simple role model (Owner vs Member), and clear visibility of who is doing what. |
| **Team Leads / Project Coordinators** | The person initiating a project and keeping deliverables on schedule. | Creating projects, inviting/removing members, setting priorities, and monitoring overall task completion. |

---

## 5. Architecture Overview (Plain-Language Mentor Guide)

WORKLY uses a **3-tier monolithic client-server architecture**:

1. **Frontend (`React` + `Vite` + `TypeScript` + `Tailwind CSS`)**
   Runs in the user's browser. It renders the WORKLY UI, validates forms for good user experience, sends HTTP requests (`GET`, `POST`, `PUT`/`PATCH`, `DELETE`) with `credentials: 'include'` so the browser attaches the `HttpOnly` session cookie automatically, and includes the CSRF token header on state-changing requests—without ever reading or storing the JWT in JavaScript.
2. **Backend (`Java 21` + `Spring Boot` + `Spring Security` + `Spring Data JPA`)**
   Runs on the server. It is the **gatekeeper and business-logic layer**: it verifies JWT tokens on every protected request, checks whether the user is a member or owner of a project, validates input data, and translates API requests into database operations.
3. **Database (`PostgreSQL`)**
   The **single source of truth**. It permanently stores users, projects, memberships, tasks, and comments in structured relational tables with foreign keys so data stays consistent and never disappears on refresh.

> **Why not microservices, Kubernetes, or Firebase?**
> For a collaborative workspace of this scale and a student full-stack project, a single well-structured Spring Boot backend ("modular monolith") is faster to build, easier to debug, eliminates network complexity between services, and teaches core backend engineering fundamentals (SQL relationships, REST design, transactions, and JWT security) directly.

---

## 6. Functional Requirements

Requirements are tagged to distinguish baseline requirements from product enhancements:
- **`[Core — CodeAlpha Baseline]`**: Essential functional requirements expected of a collaborative full-stack project management tool.
- **`[WORKLY Enhancement]`**: Additional polish, UX, or visual-system requirements specific to the WORKLY SaaS standard (implemented only after or alongside the corresponding core workflow without adding architectural bloat).

### 6.1 Authentication & Account Access
- **FR-01 — User Registration `[Core — CodeAlpha Baseline]`**
  New users must be able to create an account using their full name, unique email address, and password. Passwords must be securely hashed on the backend (e.g., BCrypt) before saving to PostgreSQL.
- **FR-02 — User Login & HttpOnly JWT Cookie Session `[Core — CodeAlpha Baseline]`**
  Registered users must be able to sign in with email and password. Upon valid credentials, the backend issues a signed JWT inside an **`HttpOnly` cookie** (with `Secure` and `SameSite` attributes configured appropriately) alongside CSRF protection, so browser requests authenticate automatically without exposing the JWT to frontend JavaScript.
- **FR-03 — User Logout `[Core — CodeAlpha Baseline]`**
  Authenticated users must be able to sign out via `POST /api/auth/logout`, instructing the backend to clear/expire the `HttpOnly` JWT cookie (`Max-Age=0`) and redirecting the UI to the login screen.

### 6.2 User Dashboard & Profile
- **FR-04 — User Dashboard `[Core — CodeAlpha Baseline]`**
  Authenticated users must land on a personalised dashboard summarising their accessible projects, tasks assigned to them, task counts by status (`To Do`, `In Progress`, `Completed`), and upcoming/overdue tasks.
- **FR-05 — User Profile & Basic Settings `[Core — CodeAlpha Baseline]`**
  Users must be able to view and update basic profile details (e.g., display name, job title/bio) and view their registered email. Password change is outside the approved MVP scope (see `docs/project-scope.md`).

### 6.3 Projects & Membership
- **FR-06 — Create & Manage Group Projects `[Core — CodeAlpha Baseline]`**
  Any registered user can create a new project (title, description). The creator automatically becomes the **Project Owner**. The Project Owner can edit project details and permanently delete the project (cascade-deleting memberships, tasks, and comments after explicit confirmation).
- **FR-07 — View Accessible Projects `[Core — CodeAlpha Baseline]`**
  Users must see a list of all projects they own or have been added to as a member. Users must **never** see or access projects they do not belong to.
- **FR-08 — Add & Remove Project Members `[Core — CodeAlpha Baseline]`**
  A Project Owner can add existing registered users to their project using their **exact email address** (without exposing a public directory of all registered users) and remove existing members from the project. If the entered email is not registered, the UI displays a clear message. Removing a member revokes their access to that project immediately on subsequent API calls.

### 6.4 Tasks & Collaboration
- **FR-09 — Create & Manage Tasks `[Core — CodeAlpha Baseline]`**
  Project Owners and Project Members can create tasks within a project (title, description, status, priority, optional due date, optional assignee) and edit task details. For deletion, **Project Members can delete only tasks they created**, while **Project Owners can delete any task in their project**—enforced by backend authorization (see `docs/user-roles-and-permissions.md`).
- **FR-10 — Assign Tasks to Project Members `[Core — CodeAlpha Baseline]`**
  Tasks can be assigned to any current member (including the Owner) of that project, or left unassigned. The backend must reject assigning a task to a user who is not a member of that project.
- **FR-11 — Update Task Status, Priority & Due Date `[Core — CodeAlpha Baseline]`**
  Users within the project can update a task's status among exactly three allowed values (`To Do`, `In Progress`, `Completed`), set priority among (`Low`, `Medium`, `High`), and set or clear a due date.
- **FR-12 — View Individual Task Details `[Core — CodeAlpha Baseline]`**
  Selecting any task opens a dedicated detail view (page or structured drawer/modal) showing full description, current status, priority, due date, assignee, creator, timestamps, and the comment thread.
- **FR-13 — Comment & Communicate Within Tasks `[Core — CodeAlpha Baseline]`**
  Project Owners and Members can post text comments on any task in their project and view comments in chronological order with author name and timestamp. Authors (and Project Owners) can delete inappropriate/own comments as defined in the permissions matrix.

### 6.5 Optional WORKLY Enhancements (Deferred to Phase 8)
All core requirements (`FR-01`–`FR-13`) must be completed and verified before implementing optional enhancements:
- **FR-14 — Project Board (Drag-and-Drop Kanban) & List View Switching `[Optional — Phase 8]`**
  Inside a project, users can switch between a drag-and-drop Kanban board (`To Do`, `In Progress`, `Completed`) and a structured table/list view.
- **FR-15 — Task Filtering, Search, Notifications & Real-Time Updates `[Optional — Phase 8]`**
  Users can filter tasks by status/priority/assignee, search by keyword, receive in-app notifications, or view real-time WebSocket updates. See `docs/project-scope.md` for the full 9-phase roadmap.

---

## 7. Non-Functional Requirements

| Category | Requirement | Plain-Language Explanation |
| :--- | :--- | :--- |
| **Security & Auth** | Stateless JWT stored in an `HttpOnly` cookie (`Secure`, `SameSite`, and CSRF protection via Spring Security), BCrypt password hashing, never exposing JWT secrets or raw tokens to frontend JS, and server-side project membership/ownership checks on every endpoint. | Storing the JWT in an `HttpOnly` cookie prevents malicious JavaScript (XSS) from stealing the token, while CSRF protection ensures other websites cannot forge state-changing requests using that cookie. Even if someone bypasses the React UI, the backend rejects unauthorized calls with `401` or `403`. |
| **Data Integrity** | PostgreSQL relational schema with foreign-key constraints, NOT NULL rules, and enum validation (`To Do`, `In Progress`, `Completed`; `Low`, `Medium`, `High`). | Prevents orphaned tasks, invalid statuses, or duplicate project memberships at the database level. |
| **Reliability & Error Handling** | Consistent JSON error responses (`400`, `401`, `403`, `404`, `409`) with human-readable messages; no silent failures in the UI. | Users see clear feedback (e.g., *"Email is already registered"* or *"User not found"*) instead of generic crashes. |
| **Performance** | Standard REST responses under ~300 ms locally; paginated or scoped queries so users only load projects/tasks they belong to. | Prevents fetching the entire database into the browser. |
| **Usability & Accessibility** | Semantic HTML (`<form>`, `<label>`, `<dialog>`), keyboard navigation (`Tab`, `Esc`), visible focus rings, accessible contrast on `#087F6E` / `#172C35`, and responsive layout for desktop and mobile/tablet. | Ensures WORKLY feels like a real commercial SaaS product and works cleanly for keyboard and screen-reader users. |
| **Maintainability** | Clear layered backend (`controller`, `service`, `repository`, `entity`, `dto`, `security`) and feature-organised React TypeScript modules with strict typing. | Keeps code easy to read, grade, test, and extend in later phases. |

---

## 8. Acceptance Criteria for Major Features

### AC-01: Registration & Login (`FR-01`, `FR-02`, `FR-03`)
- **Given** a new user submits a valid name, unused email, and password (≥ 8 characters), **When** `POST /api/auth/register` runs, **Then** the user is saved in PostgreSQL with a BCrypt-hashed password, an `HttpOnly` JWT cookie is set on the response, and the user profile summary (without secrets or raw JWT) is returned.
- **Given** an existing email is submitted on registration, **Then** the backend returns `409 Conflict` and the UI displays a clear inline error without clearing other fields.
- **Given** valid login credentials, **Then** the backend sets an `HttpOnly` JWT cookie (`SameSite` and `Secure` attributes configured) and returns `200 OK` with the non-sensitive user profile summary; frontend JavaScript never reads or stores the raw JWT.
- **Given** invalid login credentials, **Then** the backend returns `401 Unauthorized` with a safe message (*"Invalid email or password"*).
- **Given** a state-changing request (`POST`/`PUT`/`PATCH`/`DELETE`) without a valid CSRF token, **Then** Spring Security rejects it (`403 Forbidden`).
- **Given** a user clicks **Sign Out**, **Then** `POST /api/auth/logout` clears the `HttpOnly` JWT cookie (`Max-Age=0`) and the user is returned to `/login`.
- **Given** an unauthenticated request to `/api/projects/**` or `/api/tasks/**`, **Then** Spring Security returns `401 Unauthorized`.

### AC-02: User Dashboard (`FR-04`)
- **Given** a logged-in user visits the Dashboard, **Then** only projects they own or belong to and tasks assigned to them are shown, along with accurate counts for `To Do`, `In Progress`, and `Completed` loaded from PostgreSQL.
- **Given** a brand-new user with zero projects, **Then** a helpful empty state appears with a primary Emerald **"Create Project"** action.

### AC-03: Projects & Membership (`FR-06`, `FR-07`, `FR-08`)
- **Given** a logged-in user creates a project with a non-empty title, **Then** the project is persisted in PostgreSQL, the creator is recorded as `OWNER` in project memberships, and the project appears in their sidebar/project list after full page reload.
- **Given** a Project Owner adds a registered user by email, **When** that user logs in, **Then** the shared project appears in their accessible projects list.
- **Given** a Project Owner enters an unregistered email, **Then** the API returns `404 Not Found` (without exposing any user directory) and the UI displays a clear message that the email is not registered.
- **Given** a Project Member attempts to delete a task created by someone else, **Then** the backend returns `403 Forbidden`; **When** they delete a task they created, **Then** the deletion succeeds.
- **Given** a Project Member (non-owner) attempts to add/remove members or delete the project, **Then** the UI hides/disables owner-only controls AND the backend rejects the API call with `403 Forbidden`.

### AC-04: Task Lifecycle & Assignment (`FR-09`, `FR-10`, `FR-11`, `FR-12`)
- **Given** a project member creates a task with a title, default status `To Do`, priority (`Low`/`Medium`/`High`), optional due date, and optional assignee, **Then** the task is persisted in PostgreSQL and visible to all members of that project.
- **Given** a user updates a task's status from `To Do` to `In Progress` or `Completed`, **Then** the updated status persists across browser refreshes and updates dashboard summary counts.
- **Given** an attempt to assign a task to a user who is NOT a member of the project, **Then** the backend rejects the request (`400 Bad Request` / `403 Forbidden`).
- **Given** a user clicks a task, **Then** the Task Detail view displays full description, status, priority, due date, assignee, creator, and comments.

### AC-05: Task Comments (`FR-13`)
- **Given** a project member submits a non-empty comment on a task in their project, **Then** the comment is saved in PostgreSQL with author ID, task ID, and creation timestamp, and appears immediately in the discussion thread.
- **Given** a user who is NOT a member of the project calls the task comment endpoint directly, **Then** the backend returns `403 Forbidden`.

### AC-06: User Profile & Settings (`FR-05`)
- **Given** an authenticated user updates their display name or bio/role label in Profile Settings and saves, **Then** the changes persist in PostgreSQL and reflect immediately in the sidebar/header and on future logins.
