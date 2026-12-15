# WORKLY — Backend Architecture Specification (Phase 4.1)

> **Product:** WORKLY (*Better work. Together.*)
> **Stack:** Java 21, Spring Boot, Spring Security, Spring Data JPA, PostgreSQL
> **Audience Note:** Written clearly for a full-stack learner—explaining *why* each layer exists and how requests travel safely from React to PostgreSQL.

---

## 1. Architectural Pattern: Modular Layered Monolith

WORKLY uses **one Spring Boot backend application** connecting to **one PostgreSQL database**. Rather than splitting features into separate microservices, we organise the backend cleanly into **vertical feature packages + clear horizontal layers**:

```text
React Frontend (Browser)
   │  HTTPS/HTTP + HttpOnly Cookie (JWT) + X-XSRF-TOKEN Header
   ▼
[ Spring Security Filter Chain ]  ──► Rejects unauthenticated (401) & CSRF failures (403)
   ▼
[ Controller Layer ]              ──► Parses JSON, validates @Valid DTOs, returns HTTP status
   ▼
[ Service Layer (@Transactional) ]──► Enforces permissions, business rules, atomic DB writes
   ▼
[ Repository Layer (Spring Data) ]──► Runs type-safe JPA / JPQL queries against PostgreSQL
   ▼
PostgreSQL Database (5 Core Tables)
```

---

## 2. Planned Java Package Structure

*(Conceptual layout for Phase 4.2 — no `.java` files created in Phase 4.1)*

```text
com.workly.backend
├── config          # CORS, Cookie/JWT properties, PasswordEncoder, Auditing/Time config
├── security        # SecurityFilterChain, JwtService, JwtCookieFilter, CustomUserDetailsService
├── exception       # Global @RestControllerAdvice + custom domain exceptions + ApiErrorResponse
├── user            # User entity, repository, service, AuthController, UserController, DTOs
├── project         # Project & ProjectMember entities, repositories, service, controller, DTOs
├── task            # Task entity, TaskStatus/TaskPriority enums, repository, service, controller, DTOs
└── comment         # Comment entity, repository, service, controller, DTOs
```

Organising by **domain feature (`user`, `project`, `task`, `comment`)** keeps related files together instead of dumping 40 files into giant `controllers/` or `services/` folders.

---

## 3. Layer Responsibilities (Beginner-Friendly Guide)

### 3.1 Controller Layer (`@RestController`)
**Job:** Handle HTTP—and *only* HTTP.
- Receives incoming requests (`@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping`).
- Triggers Bean Validation (`@Valid`) on incoming request DTOs (`@NotBlank`, `@Email`, `@Size`).
- Extracts the currently authenticated user's ID from Spring Security (`@AuthenticationPrincipal` / helper).
- Calls exactly one Service method and returns a `ResponseEntity<...>` with the proper status code (`200`, `201`, `204`).
- **Rule:** Controllers **never** talk to Repositories directly and **never** contain SQL or authorization logic.

### 3.2 Service Layer (`@Service` + `@Transactional`)
**Job:** Enforce business rules, permissions, and database transactions.
- **Authorization & IDOR Checks:** Even if React hides a button, the Service verifies on every call:
  - Does the authenticated user belong to `projectId` in `project_members`?
  - Does this action require `ProjectRole.OWNER` (e.g., edit/delete project, add/remove member)?
  - For task deletion: is the caller `OWNER` **or** `task.createdBy == currentUserId`?
  - For task assignment: is `assigneeId` (if non-null) a current member of `task.projectId`?
- **Transactional Atomicity (`@Transactional`):**
  - **Create Project:** Saves `Project` + creator's `ProjectMember (OWNER)` in one transaction—if either fails, both roll back.
  - **Remove Member (Owner Only):** Verifies caller is `OWNER`, then unassigns tasks (`UPDATE tasks SET assignee_id = NULL ...`) *before* deleting the `ProjectMember` row inside one transaction.
  - **Delete Project / Delete Task:** Performs permission check first, then deletes cleanly.
- **Read-Only Queries (`@Transactional(readOnly = true)`):** Tells JPA/Hibernate it does not need dirty-checking overhead on `GET` endpoints, improving read speed.

### 3.3 Repository Layer (`JpaRepository`)
**Job:** Talk to PostgreSQL cleanly without writing raw JDBC boilerplate.
- Extends `JpaRepository<Entity, UUID>`.
- Uses derived query methods and `@Query` (JPQL) for scoped queries, such as:
  - `findAllProjectsByUserId(UUID userId, Pageable pageable)` (joins `project_members` so unrelated projects are never fetched).
  - `existsByProjectIdAndUserId(UUID projectId, UUID userId)` (fast membership guard).
  - `findByEmailIgnoreCase(String email)` (exact-email login and member lookup).
  - `unassignTasksForMember(UUID projectId, UUID userId)` (`@Modifying` bulk update before removing a member).

### 3.4 Entity Layer (`@Entity`)
**Job:** Represent the 5 PostgreSQL tables (`users`, `projects`, `project_members`, `tasks`, `comments`) in Java.
- Mapped strictly to `database/schema.sql`:
  - `UUID` primary keys (`@Id`, `@GeneratedValue(strategy = GenerationType.UUID)`).
  - `@Enumerated(EnumType.STRING)` for `ProjectRole` (`OWNER`, `MEMBER`), `TaskStatus` (`TO_DO`, `IN_PROGRESS`, `COMPLETED`), and `TaskPriority` (`LOW`, `MEDIUM`, `HIGH`).
  - `@ManyToOne(fetch = FetchType.LAZY)` on foreign-key relationships so loading a Task does not accidentally load the entire database graph (`EAGER` fetch trap).
  - Timestamps (`Instant` / `OffsetDateTime` → PostgreSQL `TIMESTAMPTZ`; `LocalDate` → PostgreSQL `DATE`).

### 3.5 DTO Layer (Data Transfer Objects — Java `record`s)
**Job:** Define the exact JSON shape entering and leaving the API.
- **Why never return JPA `@Entity` classes from Controllers?**
  1. **Security:** `User` has `passwordHash`; returning entities risks leaking sensitive columns. DTOs expose only safe fields (`UserSummaryDto`, `UserProfileDto`).
  2. **Stability:** Changing an internal database column does not accidentally break the React frontend contract.
  3. **No Lazy-Loading Crashes:** Converting entities to DTOs inside the `@Transactional` Service prevents Hibernate `LazyInitializationException` and infinite JSON loops (`Project → Tasks → Project...`).

---

## 4. Security Architecture (`HttpOnly` JWT Cookie + CSRF)

### 4.1 Why `HttpOnly` Cookies + CSRF?
1. **XSS Protection (`HttpOnly`):** If JWTs were stored in `localStorage`, any malicious script could read `localStorage.getItem('token')` and steal the session. Storing the JWT inside an `HttpOnly` cookie means **JavaScript can never read the token**—only the browser attaches it automatically on requests to the backend.
2. **CSRF Protection (`X-XSRF-TOKEN`):** Because browsers send cookies automatically on requests, a third-party malicious site could try to submit a hidden form to `POST /api/projects`. Spring Security's **CSRF protection** (`CookieCsrfTokenRepository`) stops this:
   - The backend sets a readable `XSRF-TOKEN` cookie.
   - Only JavaScript running on WORKLY's own allowed origin can read that cookie and attach it as the `X-XSRF-TOKEN` header.
   - Any forged cross-site request lacks the matching header and is blocked with `403 Forbidden`.

### 4.2 Request Authentication Flow
1. Request arrives at Spring Security's `SecurityFilterChain`.
2. **CORS Filter** validates origin (`http://localhost:5173` in dev, configured frontend URL in prod) with `allowCredentials = true`.
3. **CSRF Filter** verifies `X-XSRF-TOKEN` header against `XSRF-TOKEN` cookie on `POST`/`PUT`/`PATCH`/`DELETE`. *(Note: `GET /api/auth/csrf` initializes the `XSRF-TOKEN` cookie before mutating requests such as login/register, while `GET /api/auth/me` handles authenticated session bootstrap.)*
4. **Custom `JwtCookieAuthenticationFilter`** (runs once per request):
   - Reads the `workly_token` cookie.
   - Validates signature (HMAC-SHA256 using server-side secret from environment variable — never hardcoded in source or exposed to React) and expiration.
   - Loads user identity and places it into `SecurityContextHolder`.
   - If cookie is absent or invalid, leaves `SecurityContext` empty (public routes `/api/auth/login`, `/api/auth/register` proceed; protected routes return `401 Unauthorized` via a custom `AuthenticationEntryPoint` returning JSON `ApiErrorResponse`).

### 4.3 Password Hashing
- Uses `BCryptPasswordEncoder` (strength `10`–`12`) for one-way salted hashing. Plaintext passwords are never logged, stored, or returned.

---

## 5. Configuration & Global Error Handling

### 5.1 Configuration (`config/`)
- **Environment-Driven Secrets:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `COOKIE_SECURE`, `CORS_ALLOWED_ORIGIN` read from environment variables / `application.yml` (with safe local defaults only for non-secret settings and local dev profile).
- **Session Policy:** `SessionCreationPolicy.STATELESS` (no HTTP `JSESSIONID` server session created).
- **Cookie Flags Profile:** `Secure=false` allowed only on local HTTP dev if needed (`SameSite=Lax`), `Secure=true` in production HTTPS.

### 5.2 Global Exception Handler (`@RestControllerAdvice`)
Translates Java exceptions cleanly into `ApiErrorResponse` JSON:
- `MethodArgumentNotValidException` → `400 Bad Request` with `fieldErrors` map.
- `BadCredentialsException` / `UnauthorizedException` → `401 Unauthorized` (`"Invalid email or password."`).
- `AccessDeniedException` / `ForbiddenOperationException` → `403 Forbidden`.
- `ResourceNotFoundException` → `404 Not Found`.
- `ConflictException` / `DataIntegrityViolationException` → `409 Conflict`.
- Fallback `Exception` → `500 Internal Server Error` with a safe generic message (full stack trace logged on server only, never sent to the browser).

---

## 6. Final Consistency Audit (Phases 1–4.1)

### Cross-Check Results
- **Phase 1 & 2 Alignment:** All 12 core features (`FR-01`–`FR-13`) and all 17 screen specifications are fully supported by the 7 API groups in `docs/api-specification.md`. No Phase 8 optional features (drag-and-drop endpoints, notification tables, WebSocket brokers, password reset SMTP) were added.
- **Phase 3 Schema Alignment:** Every API field, length bound, enum (`TO_DO`/`IN_PROGRESS`/`COMPLETED`, `LOW`/`MEDIUM`/`HIGH`, `OWNER`/`MEMBER`), UUID ID, `TIMESTAMPTZ`, `DATE`, and deletion/unassignment rule matches `database/schema.sql` 1:1.
- **Minor Naming Harmonization Noted (Zero Code Conflict):**
  - Earlier in `docs/user-workflows.md` (Phase 1, line 137), a conceptual comment payload snippet wrote `{ "body": "..." }`, whereas `database/schema.sql` and `docs/database-design.md` standardized the column as `comments.content`. **`docs/api-specification.md` standardizes on `"content"`** so the API DTO matches PostgreSQL cleanly.
  - Screen 17 (`Basic Settings`) preference remains client-side/deferred outside PostgreSQL per the approved Phase 3 correction (`users` has no `default_project_view` column).
- **CSRF Cookie Bootstrap (Resolved):** Before submitting state-changing requests (including `POST /api/auth/login` or `POST /api/auth/register`), React calls `GET /api/auth/csrf` (returning `204 No Content`) to obtain the `XSRF-TOKEN` cookie; `GET /api/auth/me` is used for authenticated session hydration.
