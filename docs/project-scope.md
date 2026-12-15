# WORKLY — Project Scope, Constraints & Decisions (Phase 1)

> **Product Name:** WORKLY (*Better work. Together.*)
> **Purpose:** Clearly separates mandatory baseline deliverables from optional enhancements and out-of-scope items so the project stays focused, achievable, and true to requirements.

---

## 1. Mandatory Features (Must-Have for Completion)

### 1A. Official Core / CodeAlpha Baseline Requirements
These features are **strictly mandatory** and must work end-to-end with React + Spring Boot + PostgreSQL + JWT before any optional enhancements are built:

1. **Authentication & Security:**
   - User Registration (`POST /api/auth/register`) with BCrypt-hashed passwords in PostgreSQL.
   - User Login (`POST /api/auth/login`) issuing a signed JWT inside an **`HttpOnly` cookie** (`Secure` and appropriate `SameSite` attributes configured) with **CSRF protection**.
   - Never expose JWT secrets or raw JWT tokens to frontend JavaScript.
   - Logout (`POST /api/auth/logout`) clearing the `HttpOnly` cookie.
   - Spring Security route protection on all non-auth endpoints.
2. **User Dashboard:**
   - Personal overview showing accessible projects, tasks assigned to the logged-in user, and status summary counts (`To Do`, `In Progress`, `Completed`).
3. **Group Projects & Membership:**
   - Create, view, edit, and delete group projects (Creator = `OWNER`).
   - List only projects accessible to the authenticated user.
   - Add existing registered users to a project by **exact email address** (no public user directory exposed; clear message if email is not registered) and remove members (`OWNER` only).
   - Membership removal is **OWNER only** (members cannot voluntarily leave a project).
4. **Task Management:**
   - Create, view, edit, and delete tasks inside a project.
   - Backend-enforced deletion rules: Project Members delete **only tasks they created**; Project Owners delete **any task** in their project.
   - Assign/unassign tasks to current members of that project.
   - Update task status among `To Do`, `In Progress`, and `Completed`.
   - Set task priority among `Low`, `Medium`, and `High`.
   - Set/clear task due date.
5. **Task Details & Discussions:**
   - Dedicated Task Detail view showing full metadata and comment thread.
   - Post and view persistent comments on tasks; delete own comments (or any comment as Project Owner).
6. **User Profile & Basic Settings:**
   - View and update user display name and basic profile details (`GET /api/users/me`, `PUT /api/users/me`).

### 1B. Mandatory WORKLY Branding & Architectural Standards
- **UI Palette & Typography:** Deep Navy (`#172C35`) sidebar, Warm White (`#F5F7F3`) canvas, Pure White (`#FFFFFF`) cards, Emerald (`#087F6E`) primary actions, `Plus Jakarta Sans` + `Inter`.
- **Persistence:** PostgreSQL via Spring Data JPA as the sole persistent database (no `localStorage`, SQLite, or Firebase as data store).
- **Architecture:** Single React+Vite+TS+Tailwind frontend + single Java 21 Spring Boot REST API + single PostgreSQL database.

---

## 2. Optional Enhancements (Phase 8 — Only After All Official Core Requirements Are Complete)

These enhancements add commercial polish without changing the core architecture, and **must only be built in Phase 8 after all Mandatory Core Features (Phases 4–7) work end-to-end**:

1. **Drag-and-Drop Kanban Board:** Interactive drag-and-drop transitions between status columns (`To Do`, `In Progress`, `Completed`) complementing the core list/status controls.
2. **In-App Notifications:** Lightweight notifications when assigned a task or mentioned/commented on.
3. **Real-Time Updates via WebSockets (STOMP/WebSocket):** Live task/comment updates across active team members without manual refresh (strictly optional and deferred until core REST APIs are verified).
4. **Search & Filtering inside Projects:** Filter tasks by status, priority, or assignee, and search by title.
5. **Overdue / Due-Soon Visual Indicators:** Highlight tasks whose due date is today or past due (using restrained Slate/Emerald cues compatible with the WORKLY palette).
6. **Docker Compose Local Dev File:** A `docker-compose.yml` to spin up a clean local PostgreSQL container with one command for easy project grading/demoing.

---

## 3. Explicitly Outside Current Scope

To prevent scope creep and keep WORKLY realistic for a clean full-stack student project, the following are **explicitly excluded**:

- **Infrastructure Overkill:** Microservices, API Gateway, service discovery, Kubernetes, Kafka/RabbitMQ, Redis caching clusters.
- **Alternative Persistence:** Firebase/Firestore, SQLite, MongoDB, or `localStorage`-backed mock databases.
- **Enterprise Administration:** Organisation/company multi-tenancy, billing/subscriptions, custom roles matrix builder, SSO/SAML/OAuth2 social logins.
- **Heavy Media & Enterprise Extras:** Video calls, file/image uploads to S3, rich-text/Markdown WYSIWYG editors, Gantt charts, time tracking, or SMTP email servers.
- **Native Mobile Apps:** iOS/Android native builds (responsive web browser support covers tablet/mobile viewports).
- **Public User Directory:** Exposing a searchable list of all registered user emails to other users.
- **Password Change / Reset:** Password change and self-service password reset flows are outside the approved MVP scope.

---

## 4. Constraints & Assumptions

### Technical & Architectural Constraints
- **Frontend Stack:** React, Vite, TypeScript, Tailwind CSS.
- **Backend Stack:** Java 21, Spring Boot, Spring Data JPA, Spring Security, JWT (`jjwt` or standard HMAC-SHA256 JWT).
- **Database:** PostgreSQL (running locally or via Docker on the developer machine).
- **API Style:** JSON over REST (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with standard HTTP status codes.
- **Environment Verified So Far:** Java `21.0.11`, Apache Maven `3.9.16`, Node `v26.10.0`, `npm 10.9.0`, and Docker `29.10.1` are installed on the machine.

### Explicit Assumptions
1. **Single-Account Registration:** Users register directly with name, email, and password; no email verification link or SMTP server is required in this project.
2. **Adding Members Requires Existing Account:** A Project Owner adds teammates who have already registered in WORKLY by entering their exact email address. No public user directory or email invitation links are exposed.
3. **Cookie-Based JWT & CSRF Strategy:** The Spring Boot backend sets the signed JWT in an `HttpOnly` cookie (with `Secure` and `SameSite` configured) and enforces CSRF protection for mutating requests (e.g., `CookieCsrfTokenRepository` / `X-XSRF-TOKEN` header sent by React with `credentials: 'include'`). Note for local development over `http://localhost`: `Secure` cookies work in modern browsers on `localhost` or are toggled via environment profile (`dev` vs `prod`) so HTTPS is strictly enforced in production.
4. **CodeAlpha Baseline Interpretation:** Core requirements map strictly to the 12 core features defined in this Phase 1 specification, with no extra mandatory features.

---

## 5. Approved Project Development Roadmap

WORKLY will be executed strictly in the following 9-phase order (waiting for user approval between phases):

1. **Phase 1:** Project Planning and Requirements *(Current — Approved)*
2. **Phase 2:** UI/UX Design and Screen Planning
3. **Phase 3:** Database Design
4. **Phase 4:** Backend Development
5. **Phase 5:** Frontend Development
6. **Phase 6:** Full-stack Integration
7. **Phase 7:** Testing
8. **Phase 8:** UI Polish and Optional Enhancements *(Drag-and-drop Kanban, notifications, WebSockets, etc.)*
9. **Phase 9:** GitHub and Submission
