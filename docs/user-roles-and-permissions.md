# WORKLY — User Roles & Permissions Specification (Phase 1)

> **Product Name:** WORKLY (*Better work. Together.*)
> **Scope:** Access Control Model & Security Rules

---

## 1. Access Control Philosophy (Mentor Note)

In many enterprise apps, permissions become overly complex very quickly (Company Admins, Workspace Admins, Billing Managers, Department Leads, Custom Permission Groups). That complexity slows down development and is unnecessary for WORKLY's core goal.

Instead, WORKLY uses a **two-level, project-scoped permission model**:
1. **Account Level:** Are you an unauthenticated visitor or a signed-in **Registered User**?
2. **Project Level:** For any *specific* project, are you its **Project Owner**, a **Project Member**, or **Not a Member**?

This means the same person can be the **Project Owner** of *"Website Redesign"* while being a **Project Member** on *"Mobile App Launch"* — simple, realistic, and easy to enforce cleanly in PostgreSQL and Spring Security.

---

## 2. Role Definitions

### 2.1 Unauthenticated Visitor
- Someone who has not logged in (or whose `HttpOnly` JWT cookie is missing/expired).
- **Capabilities:** Can access only the Landing/Login and Registration screens (`POST /api/auth/register`, `POST /api/auth/login`).
- **Restrictions:** Cannot view any dashboard, project, task, comment, or profile endpoint.

### 2.2 Registered User (Authenticated Account)
- Any user with an account stored in PostgreSQL and a valid JWT stored in an `HttpOnly` cookie.
- **Capabilities:**
  - View their own personal Dashboard.
  - View and edit their own Profile and basic Settings.
  - Create new group projects (automatically becoming the **Project Owner** of each project they create).
  - View only the projects where they have an active membership record (`OWNER` or `MEMBER`).
- **Restrictions:**
  - Has **zero visibility or access** to projects they have not been added to.

### 2.3 Project Owner (Per-Project Role)
- Assigned automatically to the Registered User who creates a project (stored in the `project_members` join table with `role = OWNER`).
- **Capabilities:**
  - Everything a Project Member can do within that project.
  - Update project name and description.
  - Permanently delete the project via confirmation dialog (cascade-deletes memberships, tasks, and comments; no archive workflow in MVP).
  - Add Registered Users to the project as `MEMBER`.
  - Remove `MEMBER` users from the project.
  - Delete any task or any comment within the project for moderation/cleanup.
- **Restrictions:**
  - Cannot remove themselves as the sole Owner of a project (permanently deleting the project is the only removal path).

### 2.4 Project Member (Per-Project Role)
- Assigned when a Project Owner adds a Registered User to a project (`role = MEMBER`).
- **Capabilities:**
  - View the project overview, member list, and all tasks in the project.
  - Create new tasks in the project.
  - Edit tasks in the project (title, description, status, priority, due date, assignee).
  - Assign tasks to any member (including the Owner) of that project.
  - View task details and post comments inside tasks.
  - Delete **their own** comments and delete **only tasks they created** (`created_by = current_user`).
- **Restrictions:**
  - Cannot edit project metadata (name/description) or delete the project.
  - Cannot leave or remove themselves from a project; membership removal is restricted to the Project Owner.
  - Cannot add or remove other members.
  - Cannot delete another member's comments.

---

## 3. Permissions Matrix

Legend: **Yes** = Allowed | **Own** = Allowed only for items they created | **No** = Denied (`403 Forbidden` on backend)

| Feature / Action | Visitor (No JWT) | Registered User (Not in Project) | Project Member (`MEMBER`) | Project Owner (`OWNER`) |
| :--- | :---: | :---: | :---: | :---: |
| Register / Sign In | Yes | N/A | N/A | N/A |
| View Own Dashboard | No | Yes | Yes | Yes |
| View / Update Own Profile | No | Yes | Yes | Yes |
| Create a New Project | No | Yes | Yes | Yes |
| View Project Details & Member List | No | **No** | Yes | Yes |
| Edit Project Name / Description | No | No | **No** | Yes |
| Delete Project | No | No | **No** | Yes |
| Add Member to Project | No | No | **No** | Yes |
| Remove Another Member from Project | No | No | **No** | Yes |
| Leave Project (Remove Self) | No | No | **No** *(owner-only removal)* | **No** *(must delete project)* |
| View Tasks in Project | No | **No** | Yes | Yes |
| Create Task in Project | No | No | Yes | Yes |
| Update Task Status / Priority / Due Date / Assignee | No | No | Yes | Yes |
| Edit Task Title / Description | No | No | Yes | Yes |
| Delete Task in Project | No | No | **Own** *(tasks they created only)* | Yes *(any task in project)* |
| View Task Comments | No | **No** | Yes | Yes |
| Post Comment on Task | No | No | Yes | Yes |
| Delete Comment | No | No | Own | Yes |

> **Confirmed Rule on Task Deletion & Member Lookup:**
> - **Task Deletion:** Project Members may delete **only tasks they created** (`task.createdBy == currentUser`), whereas the Project Owner may delete **any task** in their project. Spring Boot backend authorization must enforce this on `DELETE /api/tasks/{taskId}`.
> - **Adding Members:** Project Owners add existing registered users by **exact email address** (`POST /api/projects/{projectId}/members`). WORKLY intentionally does **not** expose a public directory or autocomplete search of all registered users.

---

## 4. Security & Edge-Case Rules (Backend Enforcement)

1. **Never Trust Frontend Hiding Alone:**
   Hiding the *"Delete Project"*, *"Delete Task"*, or *"Remove Member"* button in React improves UX, but **every REST endpoint** in Spring Boot must re-verify:
   - Who is the caller? (Extracted on the backend from the verified `HttpOnly` JWT cookie via Spring Security `SecurityContext`, never from a `userId` sent in the request body or readable by frontend JS!)
   - Does the caller belong to `projectId`?
   - Does the action require `OWNER` role or creator ownership (`task.createdBy == currentUser`)?
2. **Preventing Cross-Project Leakage (IDOR Protection):**
   When fetching or updating a task (`/api/tasks/{taskId}`) or posting a comment (`/api/tasks/{taskId}/comments`), the backend looks up the task's parent `projectId` and verifies the caller's membership in that project before returning or modifying data.
3. **Removing a Member Who Has Assigned Tasks:**
   When a Project Owner removes a Member from a project:
   - Their `project_members` row is deleted immediately.
   - Any tasks in that project currently assigned to that removed member are automatically set to **`assignee = null` (Unassigned)** (rather than deleting the tasks or leaving an invalid non-member assigned).
4. **Last-Owner Protection:**
   A project must always have at least one `OWNER`. Each project has exactly one `OWNER` (its creator), and only the `OWNER` can remove members (`403 Forbidden` for `MEMBER` callers; deleting the project is the only removal path for an `OWNER`).
5. **No Global Admin Backdoor in Phase 1/2:**
   We intentionally omit a system-wide "Super Admin" dashboard to keep the scope focused and avoid complicated multi-tenant administration.
