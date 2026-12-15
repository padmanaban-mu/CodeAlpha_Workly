# WORKLY — Complete Application Screen Specifications (Phase 2)

> **Product:** WORKLY (*Better work. Together.*)
> **Design System Reference:** `docs/ui-ux-design-system.md` (Deep Navy `#172C35` sidebar, Warm White `#F5F7F3` canvas, Pure White `#FFFFFF` cards, Emerald `#087F6E` primary actions, `Plus Jakarta Sans` + `Inter`).
> **Security & Scope Rules:** `HttpOnly` JWT cookie auth + CSRF protection; exact-email member invite (no public user directory); creator-only member task deletion + owner delete-any; member removal unassigns tasks; drag-and-drop Kanban, notifications, and WebSockets remain Phase 8 optional.

---

## Screen 1: Login Screen (`/login`)

1. **Purpose:** Authenticate an existing registered user and establish an `HttpOnly` JWT cookie session.
2. **Layout Structure:** Full-viewport Warm White (`#F5F7F3`) canvas with a vertically/horizontally centered `420px` Pure White (`#FFFFFF`) card (`1px solid #E3EAE6`, `12px` radius, `32px` padding).
3. **Sidebar Behaviour:** Hidden (unauthenticated experience).
4. **Header and Navigation:** Branded top block inside card featuring the WORKLY geometric mark (Deep Navy/Emerald), `WORKLY` wordmark (`Plus Jakarta Sans` Bold), tagline *"Better work. Together."*, and H1 *"Sign in to your workspace"*. Footer link to `/register` (*"New to WORKLY? Create an account"*).
5. **Main Content:** Single-column `<form>` containing Email input, Password input with Show/Hide toggle, inline alert slot, and primary Emerald **Sign In** submit button.
6. **Components:** `Card`, `FormField`, `TextInput` (email), `PasswordInput`, `AlertBanner` (on error), `Button` (Primary Emerald, full width).
7. **Information Displayed:** Brand identity, field labels, validation hints, authentication error messages (never leaking whether email exists).
8. **Buttons and Actions:**
   - **Sign In** (`type="submit"`, Emerald `#087F6E`): Submits `POST /api/auth/login` with `credentials: 'include'` + CSRF token header.
   - **Show/Hide Password** (`type="button"`, `aria-pressed`): Toggles `type="password"` / `type="text"`.
   - **Create an account** link → navigates to `/register`.
9. **Form Fields and Validation:**
   - `email` (`type="email"`, `autocomplete="username"`, `spellcheck="false"`, `required`): Validates non-empty valid email format on blur/submit.
   - `password` (`type="password"`, `autocomplete="current-password"`, `required`, pasting allowed): Validates non-empty on blur/submit.
10. **User Interactions:** Typing clears prior field errors (`input`); exiting an edited field validates (`blur`); pressing `Enter` or clicking **Sign In** triggers submission and locks button (`aria-busy="true"`).
11. **Loading State:** Submit button displays inline `16px` white spinner + *"Signing in..."* and disables double-clicks; form inputs remain visible.
12. **Empty State:** N/A (always renders empty sign-in form with helpful labels).
13. **Error State:** `401 Unauthorized` displays an Error `AlertBanner` above the form (*"Invalid email or password. Please try again."*); network failures show *"Unable to reach WORKLY right now. Please try again."*
14. **Success Feedback:** Server sets `HttpOnly` JWT cookie (`Secure`, `SameSite`); React stores non-sensitive user profile in auth context and navigates immediately to `/dashboard`.
15. **Responsive Behaviour:** `420px` centered card on Desktop/Tablet; fluid `calc(100vw - 32px)` width with `24px` padding and `>=44px` input heights on Mobile (`<768px`).

---

## Screen 2: Registration Screen (`/register`)

1. **Purpose:** Allow a new user to create a WORKLY account persisted in PostgreSQL and start an authenticated session.
2. **Layout Structure:** Centered `440px` Pure White (`#FFFFFF`) card on Warm White (`#F5F7F3`) canvas (`1px solid #E3EAE6`, `12px` radius).
3. **Sidebar Behaviour:** Hidden (unauthenticated experience).
4. **Header and Navigation:** WORKLY mark + wordmark, H1 *"Create your WORKLY account"*, tagline subtitle, and footer link to `/login` (*"Already have an account? Sign in"*).
5. **Main Content:** Single-column `<form>` with Full Name, Email, Password (no doubled/confirm-password field per modern form guidance), password constraint text, and Emerald **Create Account** button.
6. **Components:** `Card`, `FormField`, `TextInput`, `PasswordInput`, `AlertBanner`, `Button` (Primary Emerald).
7. **Information Displayed:** Required markers, password rule (*"Minimum 8 characters"*), and clear validation/conflict messages.
8. **Buttons and Actions:**
   - **Create Account** (`type="submit"`, Emerald): Calls `POST /api/auth/register`.
   - **Show/Hide Password** (`type="button"`, `aria-pressed`).
   - **Sign in** link → `/login`.
9. **Form Fields and Validation:**
   - `fullName` (`type="text"`, `autocomplete="name"`, `required`, `minLength={2}`, `maxLength={100}`, Unicode-friendly).
   - `email` (`type="email"`, `autocomplete="username"`, `spellcheck="false"`, `required`).
   - `password` (`type="password"`, `autocomplete="new-password"`, `required`, `minLength={8}`, `aria-describedby="password-hint"`, pasting allowed).
10. **User Interactions:** Validate on `blur` (once edited) and on `submit`; move focus to first invalid field if client validation fails.
11. **Loading State:** Submit button displays spinner + *"Creating account..."* and disables duplicate submission.
12. **Empty State:** N/A (blank registration form).
13. **Error State:** `409 Conflict` displays inline email error (*"An account with this email already exists."*) with link to `/login`; `400 Bad Request` displays field-level validation messages.
14. **Success Feedback:** Backend hashes password with BCrypt, saves user in PostgreSQL, sets `HttpOnly` JWT cookie, and navigates to `/dashboard` with a welcome `ToastNotification` (*"Welcome to WORKLY"*).
15. **Responsive Behaviour:** Centered card on Desktop/Tablet; `16px` horizontal viewport margins and `1rem` (`16px`) input font-size on Mobile to prevent zoom.

---

## Screen 3: Main Dashboard (`/dashboard`)

1. **Purpose:** Provide an immediate summary of the authenticated user's workspace—accessible projects, personal task workload counts, and quick entry into recent projects and assigned tasks.
2. **Layout Structure:** Standard Authenticated Shell: fixed `248px` Deep Navy (`#172C35`) sidebar on Desktop + Warm White (`#F5F7F3`) main canvas (`max-width: 1280px`, `32px` padding).
3. **Sidebar Behaviour:** Visible and fixed (`248px`) on Desktop (`>=1024px`); `Dashboard` nav item shows Emerald active indicator; collapsible drawer on `<1024px`.
4. **Header and Navigation:** Top header (`64px`) displaying H1 *"Welcome back, [First Name]"* + subtitle *"Here is an overview of your projects and assigned work."* Right-aligned Emerald `+ New Project` button.
5. **Main Content:**
   - **Row 1 (KPI Summary Grid — 4 cards):** *Accessible Projects*, *To Do*, *In Progress*, *Completed* (`tabular-nums` counts scoped to the user).
   - **Row 2 (Two-Column Split — 60% / 40% Desktop):**
     - Left: **My Assigned Tasks Preview** card (top ~5 upcoming/active assigned tasks with link *"View all in My Work →"*).
     - Right: **Recent Projects** card list (up to 4 accessible projects with role badge `OWNER`/`MEMBER`, completion progress bar, and link *"All Projects →"*).
6. **Components:** `AppShell`, `Sidebar`, `TopHeader`, `StatCard` (×4), `Card`, `StatusBadge`, `PriorityIndicator`, `ProjectProgressBar`, `RoleBadge`, `SkeletonLoader`, `EmptyState`.
7. **Information Displayed:** Accurate PostgreSQL-backed counts, assigned task title/project/status/priority/due date, accessible project titles/descriptions/completion ratios.
8. **Buttons and Actions:**
   - `+ New Project` (Primary Emerald) → opens **Create Project Interface** (Screen 6).
   - Clicking any task row → navigates to parent project and opens **Task Details Drawer** (Screen 12).
   - Clicking any project item → navigates to **Project Overview** (`/projects/:projectId`).
   - *"View all in My Work"* → `/my-work`; *"All Projects"* → `/projects`.
9. **Form Fields and Validation:** None directly on screen (creation handled via Screen 6 modal).
10. **User Interactions:** Clicking KPI cards can navigate to `/projects` or `/my-work` (filtered); keyboard-accessible card/row links with `:focus-visible`.
11. **Loading State:** 4 `StatCard` skeletons + list row skeletons matching exact card heights (`#E9EFEA` blocks on `#FFFFFF` cards).
12. **Empty State:** For a new user with zero projects and zero tasks: clean centered card *"Your workspace is ready"* + *"Create your first group project or ask a teammate to add you by email."* + Primary Emerald **Create Project** button.
13. **Error State:** Error `AlertBanner` / `ErrorStateCard` if `GET /api/dashboard` fails, with **Retry** button.
14. **Success Feedback:** Toast feedback when a project is created directly from the Dashboard modal (*"Project created"*).
15. **Responsive Behaviour:** Desktop: 4-col KPI grid + 2-col main split. Tablet (`768–1023px`): 2-col KPI grid + stacked single-col sections. Mobile (`<768px`): 2-col compact KPI grid (or 1-col `<480px`) + stacked cards.

---

## Screen 4: My Work Screen (`/my-work`)

1. **Purpose:** Give the user a dedicated, focused view of **all tasks assigned specifically to them** across every project they belong to, grouped or ordered for daily execution.
2. **Layout Structure:** Authenticated Shell (`248px` Deep Navy sidebar + Warm White canvas).
3. **Sidebar Behaviour:** Visible on Desktop; `My Work` nav item highlighted with Emerald active state.
4. **Header and Navigation:** Top header with H1 *"My Work"* + subtitle *"Tasks assigned to you across all projects"*.
5. **Main Content:**
   - Server-backed filter & sort bar (`GET /api/tasks/assigned`): Status segmented buttons (`All`, `To Do`, `In Progress`, `Completed`), **Priority** `<select>` (`All priorities`, `HIGH`, `MEDIUM`, `LOW`), **Due Date** calendar `<input type="date">` filter (with clear action), and Sort `<select>`.
   - Pure White (`#FFFFFF`) card containing the structured **Assigned Tasks Table** (or mobile/tablet stacked cards `<1024px`) with parent Project link, Status badge, Priority indicator, Due Date, comment count, and **Open Task** navigation to `/projects/:projectId/board?task=:taskId`.
6. **Components:** `AppShell`, `Sidebar`, `TopHeader`, `TaskTable`, `StatusBadge`, `PriorityIndicator`, `SelectControl` (inline quick status), `EmptyState`, `SkeletonLoader`.
7. **Information Displayed:** Task title, Parent Project name badge, Current Status (`To Do`, `In Progress`, `Completed`), Priority (`Low`, `Medium`, `High`), Due date (if set), Comment count icon.
8. **Buttons and Actions:**
   - Clicking task title → opens **Task Details Drawer** (Screen 12) for that task.
   - Inline Status `<select>` → sends `PATCH /api/tasks/{taskId}` to update status without opening the full drawer.
   - Clicking parent project badge → navigates to `/projects/:projectId`.
9. **Form Fields and Validation:** Inline status `<select>` restricted strictly to `To Do`, `In Progress`, `Completed`.
10. **User Interactions:** Changing status sends `PATCH /api/tasks/{taskId}` immediately with optimistic/confirmed feedback; clicking a row opens Task Details.
11. **Loading State:** Table row skeletons (6 rows) inside `#FFFFFF` card.
12. **Empty State:** *"No tasks assigned to you yet"* + *"Tasks assigned to you inside any project will appear here."* + Secondary button **Browse Projects** (`/projects`).
13. **Error State:** Error banner if `GET /api/tasks/assigned` fails + **Retry** button; reverts inline status change + shows error toast if a `PATCH` fails.
14. **Success Feedback:** Transient toast *"Status updated to In Progress"* (`role="status"`).
15. **Responsive Behaviour:** Desktop (`>=1024px`): Full semantic table (`Task`, `Project`, `Status`, `Priority`, `Due Date`, `Board`). Tablet & Mobile (`<1024px`): Converts each row into a stacked card (`Title`, `Project`, `Status`, `Priority`, `Due Date`, `Open Task` link).

---

## Screen 5: Project Listing Screen (`/projects`)

1. **Purpose:** Display all group projects the user owns or belongs to, with quick role clarity and entry into each project workspace.
2. **Layout Structure:** Authenticated Shell (`248px` Deep Navy sidebar + Warm White canvas).
3. **Sidebar Behaviour:** `Projects` primary nav link active; sidebar quick-list mirrors accessible projects.
4. **Header and Navigation:** Top header with H1 *"Projects"* + project count subtitle + right-aligned Primary Emerald `+ New Project` button.
5. **Main Content:** Responsive grid of `ProjectCard` components (`minmax(300px, 1fr)`, `20px` gap).
6. **Components:** `AppShell`, `Sidebar`, `TopHeader`, `ProjectCard`, `RoleBadge` (`OWNER` / `MEMBER`), `ProjectProgressBar`, `Button`, `EmptyState`, `SkeletonLoader`.
7. **Information Displayed:** For each accessible project: Project Title, clamped Description, user's `RoleBadge` (`OWNER` or `MEMBER`), Member count (`e.g., 4 members`), Task progress (`X / Y completed`), and last updated date. Projects the user does not belong to are never fetched or shown.
8. **Buttons and Actions:**
   - `+ New Project` (Emerald) → opens **Create Project Interface** (Screen 6).
   - Project Card click (or *"Open Project"*) → navigates to **Project Overview** (`/projects/:projectId`).
9. **Form Fields and Validation:** None on listing page (handled in Screen 6 modal).
10. **User Interactions:** Hover raises card subtly (Level 2 shadow + `#C8D5CE` border); keyboard `Tab` + `Enter` opens project.
11. **Loading State:** 6 card-shaped `SkeletonLoader` blocks in the grid.
12. **Empty State:** *"No projects yet"* + *"Create a project to start organising tasks and collaborating with teammates."* + Emerald **Create Project** button.
13. **Error State:** `ErrorStateCard` with *"Could not load your projects"* + **Retry** button.
14. **Success Feedback:** Newly created project appears immediately in the grid + sidebar list with *"Project created"* toast; deleted projects disappear with *"Project deleted"* toast.
15. **Responsive Behaviour:** Desktop: 3 columns (`>=1200px`) / 2 columns (`1024–1199px`). Tablet: 2 columns. Mobile: 1-column stack.

---

## Screen 6: Create Project Interface (`<dialog>` Modal)

1. **Purpose:** Allow any authenticated Registered User to create a new group project (automatically becoming its `OWNER`).
2. **Layout Structure:** Native modal `<dialog>` (`showModal()`, `520px` max-width, `#FFFFFF`, `14px` radius) centered over dimmed Deep Navy backdrop (`rgba(23, 44, 53, 0.45)`).
3. **Sidebar Behaviour:** Dimmed and inert behind modal top-layer.
4. **Header and Navigation:** Modal H1 *"Create new project"* (`aria-labelledby`) + top-right close button (`×`, `aria-label="Close dialog"`).
5. **Main Content:** Single-column `<form>` with Project Name, Description, and subtle info note (*"You will be assigned as the Project Owner and can add teammates by email afterwards."*).
6. **Components:** `ModalDialog`, `FormField`, `TextInput`, `TextArea`, `AlertBanner`, `Button` (Secondary Cancel, Primary Emerald Create Project).
7. **Information Displayed:** Field labels, character guidelines, role ownership note.
8. **Buttons and Actions:**
   - **Cancel** (`type="button"`, Secondary Outline): Requests close (`Esc` or click; prompts if dirty or closes cleanly).
   - **Create Project** (`type="submit"`, Primary Emerald): Submits `POST /api/projects`.
9. **Form Fields and Validation:**
   - `name` (`type="text"`, `required`, `minLength={2}`, `maxLength={100}`, `autofocus`): Cannot be blank/whitespace-only.
   - `description` (`<textarea>`, optional, `maxLength={1000}`): Vertical resize allowed.
10. **User Interactions:** `autofocus` lands on Project Name; `Esc` closes dialog cleanly when unmodified.
11. **Loading State:** Submit button shows spinner + *"Creating..."*; Cancel/inputs locked during in-flight `POST`.
12. **Empty State:** N/A (blank creation form).
13. **Error State:** Inline `AlertBanner` inside modal if `POST /api/projects` returns `400` or server error (keeps user's typed text intact).
14. **Success Feedback:** Modal closes, projects cache/list refreshes, toast *"Project created"* announces, and user is navigated to `/projects/:newProjectId` (Overview or Board).
15. **Responsive Behaviour:** `520px` centered modal on Desktop/Tablet; `calc(100vw - 24px)` near-full-width modal with `44px+` touch controls on Mobile.

---

## Screen 7: Edit Project Interface (`OWNER` Only — `/projects/:projectId/settings` or Modal)

1. **Purpose:** Allow the **Project Owner** to update the project's name and description, or permanently delete the project.
2. **Layout Structure:** Project Workspace shell (`Project Header + Tabs`) showing a constrained `640px` Pure White (`#FFFFFF`) settings panel + separate Danger Zone card below (`1px solid #FECDCA`).
3. **Sidebar Behaviour:** `Projects` active; current project highlighted in sidebar project quick-list.
4. **Header and Navigation:** Breadcrumb `Projects / [Project Name] / Settings`, H1 `[Project Name]`, Project Tabs (`Overview` | `Board` | `Team` | `Settings`). **`Settings` tab is only rendered for `OWNER`.**
5. **Main Content:**
   - Card 1 (**General Details**): `<form>` for Project Name & Description + **Save Changes** button.
   - Card 2 (**Danger Zone**, `OWNER` only): *"Delete this project"* explanation (*"Deleting a project permanently removes all tasks, comments, and member associations in PostgreSQL."*) + **Delete Project** button.
6. **Components:** `TopHeader`, `Breadcrumbs`, `Card`, `FormField`, `TextInput`, `TextArea`, `Button` (Primary Emerald Save, Destructive Outline Delete), `ConfirmDialog`.
7. **Information Displayed:** Current project title, description, warning about permanent deletion cascade.
8. **Buttons and Actions:**
   - **Save Changes** (`type="submit"`, Emerald) → `PUT /api/projects/{projectId}`.
   - **Delete Project** (`type="button"`, Destructive Outline) → opens `ConfirmDialog` (`autofocus` on **Cancel**; requires confirming **Delete Project** → `DELETE /api/projects/{projectId}`).
9. **Form Fields and Validation:**
   - `name` (`required`, `2–100` chars).
   - `description` (optional, `<=1000` chars).
10. **User Interactions:** Save button enables/validates cleanly; if a `MEMBER` navigates directly to `/projects/:projectId/settings`, UI shows a clean `403` Access Denied card with link back to Overview (and backend enforces `403 Forbidden`).
11. **Loading State:** Form skeleton while project loads; button spinner (*"Saving..."* / *"Deleting..."*) on submit.
12. **Empty State:** Description field shows placeholder *"Add a concise summary of what this project aims to achieve"* when empty.
13. **Error State:** `403 Forbidden` or `400 Bad Request` shown via inline `AlertBanner`.
14. **Success Feedback:** Save shows *"Project details updated"* toast and updates header/sidebar title immediately; Delete navigates to `/projects` with *"Project deleted"* toast.
15. **Responsive Behaviour:** `640px` panel on Desktop/Tablet; full-width stacked cards on Mobile.

---

## Screen 8: Project Overview Screen (`/projects/:projectId`)

1. **Purpose:** Serve as the landing summary inside a project—displaying its goal, completion progress, status breakdown, team snapshot, and quick navigation to the Board and Team.
2. **Layout Structure:** Authenticated Shell + Project Workspace Header + Project Sub-navigation Tabs (`Overview` active | `Board` | `Team` | `Settings` [Owner]).
3. **Sidebar Behaviour:** Active project highlighted in sidebar quick-list.
4. **Header and Navigation:** Breadcrumb `Projects / [Project Name]`, H1 `[Project Name]` + `RoleBadge` (`OWNER` or `MEMBER`), description subtitle, right-aligned Emerald `+ New Task` CTA.
5. **Main Content:**
   - **Progress & Status Summary Row:** Project Completion card (`ProjectProgressBar` + `"X of Y tasks completed"`) + 3 compact status counts (`To Do`, `In Progress`, `Completed`).
   - **Two-Column Body:**
     - Left: **Recent / Priority Tasks** card (up to 5 active tasks + *"Open Kanban Board →"*).
     - Right: **Team Summary** card (avatar stack + list of members with `OWNER`/`MEMBER` chips + *"Manage Team →"*).
6. **Components:** `AppShell`, `Breadcrumbs`, `TopHeader`, `RoleBadge`, `ProjectProgressBar`, `StatCard`, `Card`, `UserAvatar`, `StatusBadge`, `PriorityIndicator`, `Button`, `EmptyState`.
7. **Information Displayed:** Project title, full description, owner identity, member count, task counts by status, completion percentage, recent tasks.
8. **Buttons and Actions:**
   - `+ New Task` (Primary Emerald) → opens **Task Creation Interface** (Screen 10).
   - Tab links (`Board`, `Team`, `Settings` [Owner]).
   - Clicking a task opens **Task Details Drawer** (Screen 12).
9. **Form Fields and Validation:** None directly on Overview.
10. **User Interactions:** Smooth switching between Overview, Board, and Team tabs without losing project context.
11. **Loading State:** Header skeleton + progress/card skeletons while `GET /api/projects/{projectId}` loads.
12. **Empty State:** If project has 0 tasks: Overview progress reads `"0 of 0 tasks completed"` and task preview shows *"No tasks yet — create the first task to get started"* + Emerald **Create Task** button.
13. **Error State:** `404 Not Found` or `403 Forbidden` (if user is not a member or was removed) renders a clear `ErrorStateCard` (*"You do not have access to this project"*) with **Back to Projects** button.
14. **Success Feedback:** Updates counts and progress immediately after creating/updating/deleting tasks via modal/drawer.
15. **Responsive Behaviour:** Desktop: 2-column body. Tablet/Mobile: Tabs scroll horizontally cleanly if needed; body stacks into single column.

---

## Screen 9: Project Kanban Board (`/projects/:projectId/board`)

1. **Purpose:** Visualise all tasks in a project grouped across the **three official statuses** (`To Do`, `In Progress`, `Completed`) so teammates can track workflow progress and update task statuses cleanly.
2. **Layout Structure:** Authenticated Shell + Project Header + Tabs (`Board` active) + 3-Column Equal-Width Board Grid (`grid-template-columns: repeat(3, minmax(280px, 1fr))`) on Warm White canvas.
3. **Sidebar Behaviour:** Visible on Desktop (`248px`); current project active.
4. **Header and Navigation:** Project Header + Tabs (`Overview` | `Board` | `Team` | `Settings` [Owner]) + Emerald `+ New Task` button.
5. **Main Content:** **Three Fixed Columns**:
   - Column 1: **`To Do`** (neutral header badge + task count)
   - Column 2: **`In Progress`** (Emerald tint header badge + task count)
   - Column 3: **`Completed`** (Fresh Green / Mint tint header badge + task count)
   - Each column contains Pure White (`#FFFFFF`) `TaskCard`s (`1px solid #E3EAE6`, `10px–12px` radius, `16px` padding).
   - *(Note: Drag-and-drop between columns is explicitly deferred to **Phase 8**; status transitions in core phases use explicit accessible controls.)*
6. **Components:** `KanbanBoard`, `KanbanColumn` (×3), `TaskCard`, `PriorityIndicator`, `UserAvatar`, `Button`, `SelectControl` (quick status switcher), `EmptyState`, `SkeletonLoader`.
7. **Information Displayed on Every Task Card (Mandatory):**
   - **Task title** (`Plus Jakarta Sans` SemiBold `#24352F`)
   - **Priority** (`Low`, `Medium`, `High` `PriorityIndicator`)
   - **Assignee** (`UserAvatar` + name, or muted *"Unassigned"*)
   - **Due date** (formatted date or *"No due date"*)
   - **Comment count** (speech-bubble icon + count, e.g., `3`)
8. **Buttons and Actions:**
   - `+ New Task` (top header + optional subtle `+ Add task` button in `To Do` column footer).
   - **Card Click / Title Button:** Opens **Task Details Drawer** (Screen 12).
   - **Quick Status Control on Card (or inside Drawer):** Accessible `<select aria-label="Change task status">` (stopping event propagation from card click) with options `To Do`, `In Progress`, `Completed` → sends `PATCH /api/tasks/{taskId}`.
9. **Form Fields and Validation:** Quick status `<select>` allows only the 3 valid status values.
10. **User Interactions:** Clicking a card opens Screen 12 Drawer; changing quick status moves the card immediately into the target column and updates column counts + project completion percentage.
11. **Loading State:** 3 column headers with 3 card skeletons per column.
12. **Empty State:**
    - If **entire project** has 0 tasks: Centered board-wide `EmptyState` (*"No tasks on this board yet"*) with Emerald **Create First Task** button.
    - If **one column** is empty (e.g., `In Progress` has 0 tasks while `To Do` has 4): Subtle dashed `#E3EAE6` box inside that column reading *"No tasks in In Progress"*.
13. **Error State:** Failed initial fetch shows `ErrorStateCard` with **Retry**. Failed quick status update reverts the card to its prior column and shows Error `ToastNotification`.
14. **Success Feedback:** Card moves to new column smoothly + toast *"Task moved to Completed"*.
15. **Responsive Behaviour:**
    - Desktop (`>=1024px`): 3-column grid side-by-side.
    - Tablet (`768–1023px`): Horizontal scrollable 3-column board (`min-width: 280px` columns) or stacked collapsible columns.
    - Mobile (`<768px`): Segmented column switcher (`To Do (4)` | `In Progress (2)` | `Completed (3)`) showing 1 column at a time vertically, eliminating awkward horizontal board scrolling on phones.

---

## Screen 10: Task Creation Interface (`<dialog>` Modal)

1. **Purpose:** Allow a `Project Owner` or `Project Member` to create a new task inside a project and optionally assign it to a current project member.
2. **Layout Structure:** Native modal `<dialog>` (`showModal()`, `560px` max-width, Pure White `#FFFFFF`, `14px` radius).
3. **Sidebar Behaviour:** Dimmed and inert behind top-layer backdrop.
4. **Header and Navigation:** Modal H1 *"Create task"* + subtitle showing parent project name + top-right close button (`×`).
5. **Main Content:** Single-column `<form>` containing Title, Description, 2-column row for Status & Priority, 2-column row for Assignee & Due Date.
6. **Components:** `ModalDialog`, `FormField`, `TextInput`, `TextArea`, `SelectControl` (Status, Priority, Assignee), `DateInput`, `AlertBanner`, `Button`.
7. **Information Displayed:** Current project members in Assignee dropdown (`Unassigned` + `member.fullName` + role hint), status choices (`To Do` default, `In Progress`, `Completed`), priority choices (`Low`, `Medium` default, `High`).
8. **Buttons and Actions:**
   - **Cancel** (`type="button"`, Secondary) → closes modal.
   - **Create Task** (`type="submit"`, Primary Emerald) → `POST /api/projects/{projectId}/tasks`.
9. **Form Fields and Validation:**
   - `title` (`required`, `minLength={2}`, `maxLength={160}`, `autofocus`).
   - `description` (`<textarea>`, optional, `maxLength={4000}`).
   - `status` (`<select>`, default `To Do`, values `To Do | In Progress | Completed`).
   - `priority` (`<select>`, default `Medium`, values `Low | Medium | High`).
   - `assigneeId` (`<select>`, optional; populated **strictly** from current project members).
   - `dueDate` (`<input type="date">`, optional).
10. **User Interactions:** `autofocus` on Title; `Esc` closes dialog cleanly if untouched.
11. **Loading State:** Submit button shows spinner + *"Creating task..."*; assignee dropdown shows loading placeholder if members list is still hydrating.
12. **Empty State:** If the project only has the Owner, Assignee dropdown displays `Unassigned` and the Owner's name.
13. **Error State:** `400`/`403` from backend (e.g., if selected assignee was just removed from the project) shows inline `AlertBanner` inside the modal without losing form data.
14. **Success Feedback:** Modal closes, newly persisted task appears immediately in the Kanban Board / Overview / My Work (if assigned to self), and toast *"Task created"* displays.
15. **Responsive Behaviour:** 2-column metadata rows on Desktop/Tablet collapse to 1-column stack on Mobile (`<640px`).

---

## Screen 11: Task Editing Interface (Inline Form / Edit Mode in Task Details)

1. **Purpose:** Enable any `Project Member` or `Project Owner` of that project to update a task's title, description, status, priority, due date, or assignee.
2. **Layout Structure:** Integrated cleanly within the **Task Details Drawer** (Screen 12) as structured editable controls + an explicit **Edit Title & Description** mode (or auto-save on dropdown change + explicit Save on text edits so accidental keystrokes are never lost).
3. **Sidebar Behaviour:** Background workspace remains visible on Desktop behind the slide-over drawer.
4. **Header and Navigation:** Inside Task Details Drawer header (`Edit Task` toggle or inline editable title field + **Save** / **Cancel** buttons when editing text).
5. **Main Content:**
   - Text fields: Editable Title input + Description `<textarea>` with **Save Changes** / **Cancel** row.
   - Instant-update metadata controls: Status `<select>`, Priority `<select>`, Assignee `<select>` (project members + `Unassigned`), Due Date `<input type="date">` + Clear button.
6. **Components:** `FormField`, `TextInput`, `TextArea`, `SelectControl`, `DateInput`, `Button`, `AlertBanner`.
7. **Information Displayed:** Current persisted values, validation hints, member-only assignee list.
8. **Buttons and Actions:**
   - **Save Changes** (Primary Emerald, when editing Title/Description) → `PUT /api/tasks/{taskId}` or `PATCH /api/tasks/{taskId}`.
   - **Cancel** (Secondary) → reverts unsaved Title/Description edits back to persisted values.
   - Metadata dropdowns/date trigger `PATCH /api/tasks/{taskId}` on change.
9. **Form Fields and Validation:**
   - `title` (`required`, `2–160` chars).
   - `description` (optional, `<=4000` chars).
   - `status` (`To Do | In Progress | Completed`), `priority` (`Low | Medium | High`), `assigneeId` (must be `null` or valid member of `projectId`), `dueDate` (valid ISO date or `null`).
10. **User Interactions:** Clicking task title or description (or clicking **Edit** button) switches those text blocks into accessible inputs; pressing `Esc` inside text edit cancels edit mode rather than closing the whole drawer unexpectedly.
11. **Loading State:** Saving button shows spinner; metadata selectors show subtle saving indicator.
12. **Empty State:** Empty description renders clickable muted prompt *"Add a description..."*.
13. **Error State:** Inline `AlertBanner` inside the drawer if validation fails or backend returns `400`/`403`/`404` (reverts optimistic dropdown change if rejected).
14. **Success Feedback:** Updates `updatedAt` timestamp displayed in the drawer, refreshes parent Board/My Work state, and shows *"Task updated"* toast.
15. **Responsive Behaviour:** 2-column metadata grid inside drawer (`>=640px`) stacks to 1 column on Mobile.

---

## Screen 12: Task Details Drawer or Full-Screen View

1. **Purpose:** Serve as the central collaboration hub for an individual task—displaying full metadata, ownership, timestamps, edit/delete actions, and the team discussion thread.
2. **Layout Structure:**
   - **Desktop (`>=1024px`):** `600px` wide right-anchored slide-over panel (`#FFFFFF`, `1px solid #E3EAE6` left border, Level 4 shadow) over subtle dimmed backdrop.
   - **Tablet (`768–1023px`):** `520px` slide-over panel.
   - **Mobile (`<768px`):** **Full-screen (`100vw × 100dvh`)** modal sheet so users have generous room for reading descriptions, changing metadata, and typing comments without cramped scrolling.
3. **Sidebar Behaviour:** Remains underneath on Desktop (non-interactive while drawer modal is open); hidden on Mobile full-screen sheet.
4. **Header and Navigation:** Sticky Drawer Header (`56px`–`64px`): Parent project breadcrumb badge, Task ID/badge, **Edit** action, **Delete Task** action (rendered **only** if `currentUser` is `OWNER` OR `task.createdBy.id === currentUser.id`), and Close button (`×` / `← Back` on Mobile).
5. **Main Content:** Scrollable body containing:
   - Task Title (`H2` / editable)
   - `TaskMetadataGrid` (Status, Priority, Assignee, Due Date)
   - Task Description block
   - **Author & Timestamps block:** *"Created by [Creator Name] on [Date Time] • Last updated [Date Time]"*
   - Divider (`#E3EAE6`)
   - Embedded **Task Comments & Discussion Interface** (Screen 13)
6. **Components:** `SlideOverDrawer`, `TaskMetadataGrid`, `StatusBadge`, `PriorityIndicator`, `UserAvatar`, `ConfirmDialog` (Delete Task), `CommentThread` (Screen 13), `SkeletonLoader`, `AlertBanner`.
7. **Information Displayed (Mandatory):** Title, Description, Status, Priority, Assignee, Due date, Comments, Author/Creator info (`fullName`), Creation timestamp (`createdAt`), Update timestamp (`updatedAt`).
8. **Buttons and Actions:**
   - **Close (`×`)** → closes drawer and returns focus to triggering task card/row.
   - **Edit** → activates Screen 11 inline text edit.
   - **Delete Task** (Destructive Outline; visible only to task creator or Project Owner) → opens `ConfirmDialog` (`autofocus` on Cancel) → `DELETE /api/tasks/{taskId}`.
9. **Form Fields and Validation:** Metadata selectors & Screen 11 edit fields + Screen 13 comment composer.
10. **User Interactions:** Opens on task click (and syncs URL e.g. `?task=:taskId` or dedicated route so refresh/deep-link works); `Esc` closes drawer (with unsaved-edit warning if Title/Description or Comment draft is dirty).
11. **Loading State:** Drawer opens immediately with header/metadata/comment `SkeletonLoader` while `GET /api/tasks/{taskId}` loads.
12. **Empty State:** Description shows *"No description provided. Click Edit to add details."* Comments show Screen 13 empty state.
13. **Error State:** `403 Forbidden` or `404 Not Found` (e.g., task deleted by owner while viewing) displays `ErrorStateCard` inside drawer with **Close** button and refreshes the board.
14. **Success Feedback:** Deleting a task closes drawer, removes card from Board/Overview/My Work, and shows *"Task deleted"* toast.
15. **Responsive Behaviour:** `600px` right slide-over on Desktop; `520px` on Tablet; **full-screen (`100vw × 100dvh`)** sheet with sticky top header and bottom-accessible comment composer on Mobile (`<768px`).

---

## Screen 13: Task Comments and Discussion Interface (Embedded in Task Details)

1. **Purpose:** Enable project teammates to communicate contextually inside a task through persistent, chronological PostgreSQL-backed comments.
2. **Layout Structure:** Dedicated lower section inside Screen 12 Task Details (`Discussion (N)` header, chronological comment feed, and anchored composer at the bottom of the thread).
3. **Sidebar Behaviour:** Inherits parent Screen 12 drawer/full-screen behaviour.
4. **Header and Navigation:** Section H3 *"Discussion"* with numeric count pill (`tabular-nums`).
5. **Main Content:**
   - **Comment List:** Chronological (`oldest → newest`) list of `CommentItem` cards (`#F5F7F3` or `#FFFFFF` with `#E3EAE6` border, `12px–16px` padding).
   - **Comment Composer:** `<form>` with `<label for="comment-body" class="visually-hidden">Add a comment</label>`, `<textarea>` placeholder *"Write a comment or update for your team..."*, and right-aligned Emerald **Post Comment** button.
6. **Components:** `CommentThread`, `CommentItem`, `CommentComposer`, `UserAvatar`, `Button`, `ConfirmDialog`, `AlertBanner`, `EmptyState`.
7. **Information Displayed:** Comment author avatar + full name + optional `OWNER` chip, comment body text (safely rendered as plain text/escaped—no raw HTML injection), formatted creation timestamp, and **Delete** button (visible only to comment author or Project Owner).
8. **Buttons and Actions:**
   - **Post Comment** (`type="submit"`, Primary Emerald) → `POST /api/tasks/{taskId}/comments`.
   - **Delete** (Ghost Destructive icon/text on comment, visible only to author or `OWNER`) → `ConfirmDialog` → `DELETE /api/comments/{commentId}`.
9. **Form Fields and Validation:**
   - `body` (`<textarea>`, `required`, trimmed length `1–2000` chars). Submit ignores whitespace-only strings and checks `!KeyboardEvent.isComposing` before `Ctrl/Cmd + Enter` submit.
10. **User Interactions:** Submitting appends the persisted comment returned by Spring Boot, clears the textarea, and updates the comment count badge on both the Task Details header and the parent Kanban `TaskCard`.
11. **Loading State:** 2–3 comment skeletons during initial task fetch; **Post Comment** button shows *"Posting..."* spinner and locks input during `POST`.
12. **Empty State:** *"No comments yet"* + *"Share an update, ask a question, or leave feedback on this task."*
13. **Error State:** Failed post shows inline `AlertBanner` above composer while **preserving the user's typed comment text** so nothing is lost.
14. **Success Feedback:** New comment appears immediately with subtle highlight; deleting a comment removes it and shows *"Comment deleted"* toast.
15. **Responsive Behaviour:** Full-width stack inside `600px` drawer (Desktop) and full-screen sheet (Mobile); comfortable `16px` font-size on composer textarea for mobile typing.

---

## Screen 14: Project Team Management Screen (`/projects/:projectId/team`)

1. **Purpose:** Display all members of the current project with their roles and allow the **Project Owner** to add or remove members. (Membership removal is owner-only; `MEMBER` users cannot voluntarily leave.)
2. **Layout Structure:** Authenticated Shell + Project Header + Tabs (`Team` active). Top summary/action bar + Pure White (`#FFFFFF`) Members Table card.
3. **Sidebar Behaviour:** Fixed `248px` Deep Navy sidebar; active project highlighted.
4. **Header and Navigation:** Project Header + Tabs (`Overview` | `Board` | `Team` | `Settings` [Owner]). Right-aligned Emerald `+ Add Member` button (**rendered only for `OWNER`**).
5. **Main Content:**
   - Role notice for `MEMBER`: subtle Info banner (*"Only the Project Owner can add or remove teammates."*).
   - `MemberTable` listing every project member.
6. **Components:** `TopHeader`, `Breadcrumbs`, `MemberTable`, `UserAvatar`, `RoleBadge` (`OWNER` / `MEMBER`), `Button`, `ConfirmDialog`, `AlertBanner`, `SkeletonLoader`.
7. **Information Displayed:** Member Avatar, Full Name, Email (visible only to fellow members of *this* project—never a global user directory), `RoleBadge` (`OWNER` or `MEMBER`), Joined date.
8. **Buttons and Actions:**
   - `+ Add Member` (Primary Emerald, `OWNER` only) → opens **Add Project Member Interface** (Screen 15).
   - `Remove` (Destructive Outline, `OWNER` only on `MEMBER` rows; never shown on `OWNER` row) → opens `ConfirmDialog` explaining task unassignment → `DELETE /api/projects/{projectId}/members/{userId}`.
9. **Form Fields and Validation:** None on table directly (see Screen 15 for exact-email invite form).
10. **User Interactions:** Removing a member triggers backend transactional cleanup: any tasks in this project assigned to that removed member become **`Unassigned` (`assignee = null`)**, and the member loses access immediately.
11. **Loading State:** Table skeleton (4 member rows).
12. **Empty State:** Every project always has at least 1 member (`OWNER`). If only the Owner is in the project, an Info banner below the 1-row table prompts: *"Working solo right now? Add teammates using their registered WORKLY email."* (Owner only).
13. **Error State:** `403` / network error shown via `AlertBanner` with **Retry**.
14. **Success Feedback:** Toast *"Member removed. Their assigned tasks are now unassigned."*.
15. **Responsive Behaviour:** Desktop/Tablet: Full 4-column table (`Member`, `Role`, `Joined`, `Actions`). Mobile: Stacked member cards inside `#FFFFFF` surface.

---

## Screen 15: Add Project Member Interface (`OWNER` Only — `<dialog>` Modal)

1. **Purpose:** Allow a **Project Owner** to add an existing registered WORKLY user to the project using their **exact email address**, without exposing a public directory of registered users.
2. **Layout Structure:** Native modal `<dialog>` (`showModal()`, `460px` max-width, `#FFFFFF`, `14px` radius).
3. **Sidebar Behaviour:** Dimmed and inert behind modal backdrop.
4. **Header and Navigation:** Modal H1 *"Add project member"* + close button (`×`).
5. **Main Content:** Short explanation (*"Enter the exact email address of a registered WORKLY user to add them as a Project Member."*) + `<form>` with Email input + inline error slot + Cancel/Add Member buttons.
6. **Components:** `ModalDialog`, `FormField`, `TextInput`, `AlertBanner`, `Button`.
7. **Information Displayed:** Helper hint (*"Teammates must already have a WORKLY account."*); **no autocomplete suggestions or user list**.
8. **Buttons and Actions:**
   - **Cancel** (`type="button"`, Secondary) → closes modal.
   - **Add Member** (`type="submit"`, Primary Emerald) → `POST /api/projects/{projectId}/members`.
9. **Form Fields and Validation:**
   - `email` (`type="email"`, `required`, `spellcheck="false"`, `autocorrect="off"`, `autocapitalize="none"`, `autofocus`): Normalized lowercase/trimmed on submit.
10. **User Interactions:** Owner types exact email and submits.
11. **Loading State:** Submit button shows spinner + *"Adding member..."*.
12. **Empty State:** N/A (blank email input).
13. **Error State (Explicit Rules):**
    - `404 Not Found`: Clear Error `AlertBanner` (*"No registered WORKLY user found with that email address. Ask them to sign up first."*)
    - `409 Conflict`: Clear Info/Warning `AlertBanner` (*"This user is already a member of this project."*)
    - `403 Forbidden`: *"Only the Project Owner can add members."*
14. **Success Feedback:** Modal closes, new member row appears immediately in **Project Team Management** (Screen 14), and toast *"[Name] added to project"* appears.
15. **Responsive Behaviour:** `460px` centered modal on Desktop/Tablet; `calc(100vw - 24px)` on Mobile.

---

## Screen 16: User Profile Screen (`/profile`)

1. **Purpose:** Let the authenticated user view their account identity and update their personal profile details (`fullName`, `jobTitle`/`bio`) persisted in PostgreSQL.
2. **Layout Structure:** Authenticated Shell (`248px` Deep Navy sidebar + Warm White canvas) with constrained `640px` Pure White (`#FFFFFF`) profile card.
3. **Sidebar Behaviour:** Profile/Account nav link active in sidebar; sidebar bottom user card updates live when profile saves.
4. **Header and Navigation:** Top header with H1 *"My Profile"* + subtitle *"Manage how your name and role appear to teammates"* + link/tab to **Basic Settings** (`/settings`).
5. **Main Content:**
   - Identity Header inside card: Large `56px` initials `UserAvatar` + Full Name + Email.
   - Single-column `<form>` with Email (read-only), Full Name (editable), Job Title / Role Label (editable, optional), and **Save Profile** button.
6. **Components:** `AppShell`, `TopHeader`, `Card`, `UserAvatar` (`56px`), `FormField`, `TextInput`, `AlertBanner`, `Button`.
7. **Information Displayed:** Current Full Name, Registered Email (read-only), Job Title / Bio, Account created date.
8. **Buttons and Actions:**
   - **Save Profile** (`type="submit"`, Primary Emerald) → `PUT /api/users/me`.
   - **Reset** (`type="button"`, Ghost/Secondary, visible when dirty) → restores persisted values.
9. **Form Fields and Validation:**
   - `email` (`readonly` / `disabled`, `#F5F7F3` surface, helper note *"Email address is used for sign-in and project invites and cannot be changed here."*).
   - `fullName` (`type="text"`, `required`, `minLength={2}`, `maxLength={100}`, `autocomplete="name"`).
   - `jobTitle` (`type="text"`, optional, `maxLength={80}`, e.g., *"Frontend Developer"* or *"Team Lead"*).
10. **User Interactions:** Editing Full Name updates avatar preview; saving sends `PUT /api/users/me` with `credentials: 'include'` + CSRF token.
11. **Loading State:** Profile card skeleton during initial `GET /api/users/me`; button spinner (*"Saving..."*) during `PUT`.
12. **Empty State:** Job Title shows muted placeholder *"e.g., Product Designer, Backend Developer"* when empty.
13. **Error State:** `400` validation errors or `500` server errors shown via inline `AlertBanner`.
14. **Success Feedback:** Updating sidebar user name/avatar immediately + toast *"Profile updated"*.
15. **Responsive Behaviour:** `640px` card on Desktop/Tablet; full-width card on Mobile (`16px` margin).

---

## Screen 17: Basic Settings Screen (`/settings`)

1. **Purpose:** Provide a clean workspace account settings screen for session management, security status, and basic workspace preferences—without inventing unapproved enterprise settings or Phase 8 features prematurely.
2. **Layout Structure:** Authenticated Shell (`248px` Deep Navy sidebar + Warm White canvas) with constrained `640px` stacked Pure White (`#FFFFFF`) settings cards.
3. **Sidebar Behaviour:** `Settings` nav item active in Deep Navy sidebar.
4. **Header and Navigation:** Top header with H1 *"Settings"* + subtitle *"Account security and workspace preferences"* + quick link to **My Profile** (`/profile`).
5. **Main Content:**
   - **Card 1 — Workspace Preferences:** Basic client-side/display preferences (e.g., Default Project View preference between `Overview` and `Board` when opening a project, or Compact vs Comfortable table density—only lightweight UI preferences that do not conflict with PostgreSQL truth).
   - **Card 2 — Session & Security:** Displays authentication method summary (*"Signed in with protected HttpOnly session cookie"*), **Sign Out** button, and an informational note that password change is outside the approved MVP scope (matching `docs/project-scope.md`).
6. **Components:** `AppShell`, `TopHeader`, `Card`, `AlertBanner` (Info), `Button` (Destructive Outline Sign Out).
7. **Information Displayed:** Account identity summary, session status indicator, and scope note explaining password change is outside MVP.
8. **Buttons and Actions:**
   - **Save Preferences** (Primary Emerald) → saves UI preference.
   - **Sign Out** (Secondary / Destructive Outline) → `POST /api/auth/logout` (clears `HttpOnly` JWT cookie and redirects to `/login`).
9. **Form Fields and Validation:** Radio buttons (2 options: `Project Overview` vs `Kanban Board` default tab) — valid selection enforced natively.
10. **User Interactions:** Clicking **Sign Out** clears the server cookie and resets client auth state cleanly.
11. **Loading State:** Card skeleton while user session summary hydrates; **Sign Out** button disables with *"Signing out..."* during `POST`.
12. **Empty State:** N/A (always populated with authenticated user's settings).
13. **Error State:** Error `AlertBanner` if logout or preference update fails.
14. **Success Feedback:** *"Preferences saved"* toast; on Sign Out, immediate redirect to `/login`.
15. **Responsive Behaviour:** `640px` centered column on Desktop/Tablet; full-width stacked cards on Mobile (`<768px`).
