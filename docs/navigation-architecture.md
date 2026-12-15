# WORKLY — Navigation Architecture (Phase 2)

> **Product:** WORKLY (*Better work. Together.*)
> **Scope:** Client-side routing, sidebar & top navigation, breadcrumbs, auth guards (`HttpOnly` JWT cookie session), modals/drawers, and responsive navigation rules.

---

## 1. Authentication-Aware Routing Model

WORKLY separates routes into **Public (Unauthenticated)** routes and **Protected (Authenticated)** routes. Because the JWT is stored exclusively in an **`HttpOnly` cookie**, frontend JavaScript never inspects or decodes a token directly. Instead:

1. **App Session Bootstrap & CSRF Initialization:** On initial app mount, the frontend calls `GET /api/auth/me` with `credentials: 'include'` to check session state, and `GET /api/auth/csrf` before mutating requests (such as login/register) to initialize the `XSRF-TOKEN` cookie.
   - `200 OK` → Populates React `AuthContext` with non-sensitive user profile (`id`, `fullName`, `email`, `jobTitle`) and unlocks Protected routes.
   - `401 Unauthorized` → Marks user as unauthenticated (`user = null`) and redirects protected routes to `/login`.
2. **Public Routes (`/login`, `/register`):**
   - Accessible only to unauthenticated visitors.
   - If an already-authenticated user visits `/login` or `/register`, the route guard redirects them to `/dashboard`.
3. **Protected Routes (All Workspace Screens):**
   - Wrapped in an `AuthenticatedGuard` + `AppShell`.
   - Any `401` response from an API call during an active session (e.g., expired cookie) clears `AuthContext` and redirects cleanly to `/login` with an informative banner (*"Your session expired. Please sign in again."*).

---

## 2. Complete Route & Parameter Table

| Route Path | Screen / Experience | Access Guard | URL Params / Query |
| :--- | :--- | :--- | :--- |
| `/` | Root redirect | Smart redirect | `→ /dashboard` if signed in, `→ /login` if signed out |
| `/login` | Screen 1: Login Screen | Public Only | Optional `?redirect=/projects/12` |
| `/register` | Screen 2: Registration Screen | Public Only | — |
| `/dashboard` | Screen 3: Main Dashboard | Authenticated | — |
| `/my-work` | Screen 4: My Work Screen | Authenticated | Optional `?status=To+Do`, `?task=:taskId` |
| `/projects` | Screen 5: Project Listing Screen | Authenticated | — |
| `/projects/:projectId` | Screen 8: Project Overview Screen | Authenticated + Project Member/Owner | `:projectId`, optional `?task=:taskId` |
| `/projects/:projectId/board` | Screen 9: Project Kanban Board | Authenticated + Project Member/Owner | `:projectId`, optional `?task=:taskId` |
| `/projects/:projectId/team` | Screen 14: Project Team Management | Authenticated + Project Member/Owner | `:projectId` |
| `/projects/:projectId/settings` | Screen 7: Edit Project Interface | Authenticated + **Project Owner Only** | `:projectId` (`403` guard if `MEMBER`) |
| `/profile` | Screen 16: User Profile Screen | Authenticated | — |
| `/settings` | Screen 17: Basic Settings Screen | Authenticated | — |
| `*` (Fallback) | 404 Not Found Page | Authenticated / Public | Link back to `/dashboard` or `/login` |

> **Deep-Linking Task Details (`?task=:taskId`):**
> Opening Screen 12 (**Task Details Drawer**) appends `?task=:taskId` to the current project/My Work URL (e.g., `/projects/4/board?task=27`). Refreshing the page or sharing that URL within the project team opens the parent screen and automatically opens the Task Details Drawer for task `27` (if the caller is a member of that project; otherwise `403` / `404` is shown cleanly).

---

## 3. Navigation Structure

### 3.1 Persistent Sidebar (`248px` Deep Navy `#172C35`)
Visible permanently on Desktop (`>=1024px`); becomes a slide-in drawer on Tablet and Mobile (`<1024px`).

1. **Brand Header:** WORKLY geometric mark + **WORKLY** (`Plus Jakarta Sans` Bold `#FFFFFF`).
2. **Primary Navigation Group:**
   - `Dashboard` (`/dashboard`)
   - `My Work` (`/my-work`)
   - `Projects` (`/projects`)
3. **Accessible Projects Quick-List (`PROJECTS` section):**
   - Header label (`PROJECTS`) + subtle `+` icon button (opens Screen 6: Create Project modal).
   - Scrollable list of accessible projects (`GET /api/projects`), highlighting the active `:projectId` with Emerald (`#087F6E`) indicator and white text.
4. **Account & Footer Group (Pinned at Bottom):**
   - `My Profile` (`/profile`)
   - `Settings` (`/settings`)
   - User Identity Strip (Avatar + Full Name + Email) + **Sign Out** button (`POST /api/auth/logout`).

### 3.2 Top Navigation Header (`64px`) & Breadcrumbs
Every workspace page renders a consistent `TopHeader`:
- **Left Side:**
  - Mobile/Tablet menu toggle button (`<1024px`, `aria-expanded`, `aria-controls="mobile-sidebar"`).
  - **Breadcrumbs** (when nested inside a project):
    - Overview: `Projects / [Project Name]`
    - Board: `Projects / [Project Name] / Board`
    - Team: `Projects / [Project Name] / Team`
    - Settings: `Projects / [Project Name] / Settings`
  - **Page Title (`H1`)** + optional concise subtitle or `RoleBadge` (`OWNER` / `MEMBER`).
- **Right Side:**
  - Context-sensitive Primary Emerald CTA:
    - On `/dashboard` & `/projects` → `+ New Project`
    - On `/projects/:projectId` & `/projects/:projectId/board` → `+ New Task`
    - On `/projects/:projectId/team` (`OWNER` only) → `+ Add Member`

### 3.3 Project Sub-Navigation Tabs
Inside `/projects/:projectId/*`, a horizontal tab bar below the Project Header provides instant switching:
- `Overview` (`/projects/:projectId`)
- `Board` (`/projects/:projectId/board`)
- `Team` (`/projects/:projectId/team`)
- `Settings` (`/projects/:projectId/settings`) — **rendered only when `currentUserRole === 'OWNER'`**

---

## 4. Modal & Drawer Behaviour Rules

| Overlay Type | Triggered Screens | Primitive & Behaviour |
| :--- | :--- | :--- |
| **Blocking Form Modals** | Screen 6 (Create Project), Screen 10 (Create Task), Screen 15 (Add Member) | Native `<dialog>` via `showModal()`. Backdrop dims page; `Esc` closes when untouched; `autofocus` on first field; focus returns to trigger button on close. |
| **Destructive Confirmation Dialogs** | Delete Project, Delete Task, Remove Member, Delete Comment | Native `<dialog>` via `showModal()` (`440px` max-width). `autofocus` on **Cancel** button; explicit confirmation required. |
| **Task Details Slide-Over Drawer** | Screen 12 (Task Details) + Screen 11 (Task Edit) + Screen 13 (Comments) | Right slide-over (`600px` desktop / `520px` tablet) synced to `?task=:taskId`. On **Mobile (`<768px`)**, transforms into a **full-screen (`100vw × 100dvh`)** sheet with sticky header (`← Back` / `×`). |
| **Mobile Navigation Drawer** | Deep Navy Sidebar on `<1024px` | Left slide-over drawer with backdrop; automatically closes upon selecting any route or pressing `Esc`. |

---

## 5. Cross-Workspace Navigation Flows

- **Dashboard → Project / Task:** Clicking a project in *"Recent Projects"* opens `/projects/:projectId`. Clicking a task in *"My Assigned Tasks"* navigates to `/projects/:projectId/board?task=:taskId` (or opens the Task Details Drawer directly in context).
- **My Work → Task / Project:** Clicking a task row in `/my-work` opens `/my-work?task=:taskId` (keeping the user in their personal queue while viewing/updating/commenting on the task); clicking the project pill navigates to `/projects/:projectId`.
- **Removed Member / Deleted Project Recovery:** If a user tries to visit `/projects/:projectId` after being removed or after the Owner deletes the project, the backend returns `403` or `404` and the UI offers a direct **Back to Projects** button (`/projects`).

---

## 6. Architecture Diagrams (Mermaid)

### 6.1 Application Navigation Architecture

```mermaid
flowchart TD
    Root["Root (/)"] --> AuthCheck{"HttpOnly Session Valid?"}
    AuthCheck -->|No| Login["/login (Login Screen)"]
    AuthCheck -->|No| Register["/register (Registration)"]
    Login <--> Register
    AuthCheck -->|Yes| Shell["Authenticated AppShell + Deep Navy Sidebar"]

    Shell --> Dash["/dashboard (Main Dashboard)"]
    Shell --> MyWork["/my-work (My Work)"]
    Shell --> Projects["/projects (Project Listing)"]
    Shell --> Profile["/profile (User Profile)"]
    Shell --> Settings["/settings (Basic Settings)"]

    Dash -->|"+ New Project"| CreateProjModal["Modal: Create Project"]
    Projects -->|"+ New Project"| CreateProjModal
    Projects -->|"Open Project"| ProjOverview["/projects/:projectId (Overview)"]

    ProjOverview <--> ProjBoard["/projects/:projectId/board (Kanban Board)"]
    ProjOverview <--> ProjTeam["/projects/:projectId/team (Team Management)"]
    ProjOverview <--> ProjSettings["/projects/:projectId/settings (Owner Only)"]

    ProjTeam -->|"+ Add Member (Owner)"| AddMemberModal["Modal: Add Member by Email"]
    ProjOverview -->|"+ New Task"| CreateTaskModal["Modal: Create Task"]
    ProjBoard -->|"+ New Task"| CreateTaskModal

    Dash -->|"Click Assigned Task"| TaskDrawer["Drawer / Full-Screen: Task Details + Edit + Comments"]
    MyWork -->|"Click Task Row"| TaskDrawer
    ProjOverview -->|"Click Task"| TaskDrawer
    ProjBoard -->|"Click Task Card"| TaskDrawer
```

### 6.2 Main Project Workflow

```mermaid
flowchart LR
    A["Registered User signs in (HttpOnly JWT Cookie)"] --> B["Create Project (Becomes OWNER)"]
    B --> C["Open Project Team Tab"]
    C --> D["Add Teammates by Exact Registered Email"]
    D --> E["Create Tasks (Title, Priority, Due Date, Assignee)"]
    E --> F["Track Progress on Project Board (To Do / In Progress / Completed)"]
    F --> G["Collaborate via Task Details & Comments"]
    G --> H["Review Completion Progress on Overview & Dashboard"]
```

### 6.3 Task Interaction Flow

```mermaid
flowchart TD
    Start["User sees Task in Board / Overview / My Work"] --> Action{"Choose Interaction"}
    Action -->|"Quick Status Change"| PatchStatus["PATCH /api/tasks/:id (To Do / In Progress / Completed)"]
    PatchStatus --> Refresh["Update Column / Counts / Progress Bar"]

    Action -->|"Click Task Card or Row"| OpenDrawer["Open Task Details Drawer (?task=:id)"]
    OpenDrawer --> FetchTask["GET /api/tasks/:id (Task + Comments + Creator/Timestamps)"]
    FetchTask --> DrawerAction{"Inside Drawer"}

    DrawerAction -->|"Edit Metadata (Status, Priority, Assignee, Due Date)"| PatchMeta["PATCH /api/tasks/:id"]
    DrawerAction -->|"Edit Title / Description"| PutText["Edit Mode -> Save -> PUT /api/tasks/:id"]
    DrawerAction -->|"Post Comment"| PostComment["POST /api/tasks/:id/comments"]
    DrawerAction -->|"Delete Comment (Author or Owner)"| ConfirmComment["Confirm Dialog -> DELETE /api/comments/:commentId"]
    DrawerAction -->|"Delete Task (Creator or Owner Only)"| ConfirmTask["Confirm Dialog -> DELETE /api/tasks/:id"]

    ConfirmTask --> CloseDrawer["Close Drawer & Refresh Board / My Work"]
```
