# WORKLY — UI Component Inventory (Phase 2)

> **Product:** WORKLY (*Better work. Together.*)
> **Purpose:** Complete catalogue of reusable UI components derived from `docs/ui-ux-design-system.md` and `docs/screen-specifications.md`.
> **Note:** Conceptual TypeScript interfaces below are **architectural documentation only** — no React/TS source files or packages are created in Phase 2.

---

## 1. Layout & Navigation Components

| Component | Purpose | Key Props / Data Inputs | Design Tokens & Styling | Accessibility & Role Rules | Consumed On |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`AppShell`** | Top-level authenticated layout frame pairing sidebar and scrollable main canvas | `children`, `pageTitle`, `headerAction` | Canvas `#F5F7F3`; `248px` left rail on `>=1024px`; `max-width: 1280px` inner container | Skip-to-content link, `<aside>`, `<header>`, `<main>` landmarks | All authenticated screens (3–9, 14, 16, 17) |
| **`Sidebar`** | Deep Navy brand & navigation rail + accessible projects quick-list + user footer | `projects[]`, `activeProjectId?`, `currentUser`, `onNewProject`, `onLogout` | `#172C35` bg, `#FFFFFF` active text, `#087F6E` active pill/bar, `#1F3945` hover | `<nav aria-label="Primary navigation">`, `aria-current="page"`, `#A7D8CB` `:focus-visible` ring | All authenticated screens |
| **`MobileNavDrawer`** | Slide-over Deep Navy navigation drawer for Tablet/Mobile (`<1024px`) | `isOpen`, `onClose`, `children` | `#172C35` bg, `rgba(23,44,53,0.45)` backdrop | `Esc` closes, auto-closes on route change, focus returns to hamburger toggle | All authenticated screens (`<1024px`) |
| **`TopHeader`** | Consistent `64px` page header with title, breadcrumbs, and primary Emerald CTA | `title`, `subtitle?`, `breadcrumbs?`, `actions?`, `onOpenMobileMenu` | `#24352F` H1 (`Plus Jakarta Sans` `24px`), `#65756F` subtitle, `#E3EAE6` bottom border | Single `<h1>` per page; mobile menu toggle `aria-expanded` | All authenticated screens |
| **`Breadcrumbs`** | Hierarchical trail inside project workspaces | `items: { label, to? }[]` | `12px–13px` `Inter`, `#65756F` links, `#24352F` current item | `<nav aria-label="Breadcrumb">` with `<ol>` and `aria-current="page"` | Screens 7, 8, 9, 14 |
| **`ProjectTabs`** | Sub-navigation inside a project (`Overview`, `Board`, `Team`, `Settings`) | `projectId`, `activeTab`, `userRole` | `#087F6E` active text + `2px` bottom bar; `#65756F` inactive | `Settings` tab **rendered only if `userRole === 'OWNER'`** | Screens 7, 8, 9, 14 |

---

## 2. Surfaces, Cards & Overlays

| Component | Purpose | Key Props / Data Inputs | Design Tokens & Styling | Accessibility & Role Rules | Consumed On |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Card`** | Standard Pure White content container | `title?`, `actions?`, `padding?`, `children` | `#FFFFFF` bg, `1px solid #E3EAE6`, `12px` radius, Level 1 shadow | Semantic heading inside when titled | Screens 1–5, 7, 8, 16, 17 |
| **`StatCard`** | Minimal KPI summary card on Dashboard & Project Overview | `label`, `value`, `icon`, `to?` | `#FFFFFF`, `1px solid #E3EAE6`, `28px` `Plus Jakarta Sans` `tabular-nums`, `#E6F4F1` icon chip | No fake charts/sparklines; entire card linkable with `:focus-visible` | Screens 3, 8 |
| **`ModalDialog`** | Native top-layer modal wrapper for create/edit forms | `isOpen`, `title`, `subtitle?`, `maxWidth`, `onClose`, `children` | Native `<dialog>`, `#FFFFFF`, `14px` radius, `rgba(23,44,53,0.45)` backdrop | Uses `showModal()`, `aria-labelledby`, `overscroll-behavior: contain`, `autofocus` on first input | Screens 6, 10, 15 |
| **`ConfirmDialog`** | Destructive action confirmation modal | `isOpen`, `title`, `description`, `confirmLabel`, `isSubmitting`, `onConfirm`, `onCancel` | Native `<dialog>` (`440px`), Destructive `#B42318` button + Secondary Cancel | **`autofocus` placed on Cancel button**; warns clearly before delete/remove | Screens 7, 12, 13, 14 |
| **`SlideOverDrawer`** | Right-anchored drawer on Desktop/Tablet, full-screen sheet on Mobile | `isOpen`, `title`, `onClose`, `children` | `#FFFFFF`, `600px` desktop / `520px` tablet / **`100vw × 100dvh` mobile**, Level 4 shadow | Top-layer `<dialog>` or accessible modal panel; `Esc` dismissal + unsaved-changes guard | Screen 12 (hosting 11 & 13) |

---

## 3. Forms & Input Controls

| Component | Purpose | Key Props / Data Inputs | Design Tokens & Styling | Accessibility & Role Rules | Consumed On |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`FormField`** | Vertical field wrapper enforcing Gestalt proximity and error linking | `id`, `label`, `required?`, `hint?`, `error?`, `children` | `4px` label-to-input gap, `16px–20px` field spacing | Explicit `<label for={id}>`, `aria-describedby` linking hint & error | Screens 1, 2, 6, 7, 10, 11, 13, 15, 16, 17 |
| **`TextInput`** | Standard text/email input | `id`, `name`, `type`, `value`, `autoComplete`, `required`, `readOnly`, `onBlur`, `onChange` | `min-height: 44px`, `1rem` (`16px`), `8px` radius, `#CFD9D3` border, `#087F6E` focus ring | `:user-invalid` / `aria-invalid`; `spellcheck="false"` on email; `#F5F7F3` when read-only | Screens 1, 2, 6, 7, 10, 11, 15, 16 |
| **`PasswordInput`** | Password input with Show/Hide visibility toggle | `id`, `name`, `autoComplete` (`current-password` / `new-password`), `value`, `minLength` | Matches `TextInput` + embedded icon toggle button | Toggle uses `type="button"` & `aria-pressed`; **never blocks paste** | Screens 1, 2 |
| **`TextArea`** | Multi-line text input for descriptions and task comments | `id`, `name`, `rows`, `value`, `maxLength`, `placeholder` | `8px` radius, `16px` font-size, vertical resize enabled | Paired with `<label>` (visually hidden only in compact comment box) | Screens 6, 7, 10, 11, 13 |
| **`SelectControl`** | Accessible native `<select>` for status, priority, and project members | `id`, `label`, `options`, `value`, `onChange`, `disabled?` | `min-height: 40px–44px`, `8px` radius, `#FFFFFF` bg | Keyboard-native; stops click propagation when embedded inside clickable TaskCard | Screens 4, 9, 10, 11, 12 |
| **`DateInput`** | Native `<input type="date">` with optional clear button | `id`, `value`, `onChange`, `onClear` | Matches `TextInput` height and focus ring | Clear button has `aria-label="Clear due date"` | Screens 10, 11, 12 |
| **`Button`** | Action button supporting Primary Emerald, Secondary, Ghost, and Destructive variants | `variant`, `type`, `isLoading`, `disabled`, `icon?`, `onClick` | Primary `#087F6E` + `#FFFFFF` text (`4.92:1`), `8px` radius, `40px`/`44px` min-height | `aria-busy={isLoading}`; `:focus-visible` `2px` ring | All screens |

---

## 4. Domain Components (Projects, Board, Tasks, Team & Comments)

| Component | Purpose | Key Props / Data Inputs | Design Tokens & Styling | Accessibility & Role Rules | Consumed On |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`ProjectCard`** | Summary card for an accessible project | `project`, `userRole`, `memberCount`, `completedTasks`, `totalTasks` | `#FFFFFF` card, `12px` radius, Level 1 → Level 2 hover | Whole card acts as accessible navigation link | Screens 3, 5 |
| **`ProjectProgressBar`** | Visual + textual completion tracker (`X / Y tasks completed`) | `completedCount`, `totalCount` | `6px` track `#E3EAE6`, `#35A995` fill (`#087F6E` at 100%) | Native `<progress>` + readable text count | Screens 3, 5, 8 |
| **`KanbanBoard`** | 3-column task board container (`To Do`, `In Progress`, `Completed`) | `tasks[]`, `onSelectTask`, `onStatusChange` | 3 equal columns on `#F5F7F3` canvas; mobile tab switcher `<768px` | **No mandatory drag-and-drop** (Phase 8 optional); keyboard-accessible card & status select | Screen 9 |
| **`KanbanColumn`** | Single status column inside `KanbanBoard` | `status`, `tasks[]`, `onSelectTask`, `onStatusChange`, `onQuickAdd?` | `#F5F7F3` / `#EEF3EF` subtle column frame, header with `StatusBadge` + count | Column heading (`H2`/`H3`) announces status and count | Screen 9 |
| **`TaskCard`** | Compact task summary card on the Kanban Board | `task` (`title`, `priority`, `assignee`, `dueDate`, `commentCount`, `status`) | `#FFFFFF`, `1px solid #E3EAE6`, `10px` radius, `16px` padding | Displays all 5 required card fields; click opens Drawer; quick status `<select>` stops propagation | Screen 9 |
| **`TaskTable`** | Structured multi-column task list (My Work & Overview preview) | `tasks[]`, `showProjectColumn?`, `onSelectTask`, `onStatusChange` | `#FFFFFF` container, `#F5F7F3` `<thead>`, `52px` rows, mobile card-stack fallback | Semantic `<table>` with `<th>` scopes | Screens 3, 4, 8 |
| **`TaskDetailPanel`** | Inner layout of Screen 12 (Task Details + Edit Mode + Discussion) | `task`, `members[]`, `currentUser`, `userProjectRole`, `onUpdate`, `onDelete` | Structured header + `TaskMetadataGrid` + prose + `CommentThread` | Shows `createdBy`, `createdAt`, `updatedAt`; Delete visible **only if `OWNER` or `task.createdBy === currentUser`** | Screen 12 (hosting 11 & 13) |
| **`TaskMetadataGrid`** | 2-column grid of Status, Priority, Assignee, Due Date controls | `task`, `members[]`, `onFieldChange` | `#F5F7F3` subtle surface panel (`1px solid #E3EAE6`, `8px` radius) | Assignee `<select>` strictly populated from `members[]` of current project | Screen 11, 12 |
| **`CommentThread`** | Chronological discussion list + `CommentComposer` | `comments[]`, `currentUser`, `userProjectRole`, `onPostComment`, `onDeleteComment` | Vertical stack (`12px` gap) | Empty state when `0` comments; `aria-live="polite"` on new comment | Screen 13 |
| **`CommentItem`** | Individual persisted comment bubble/card | `comment` (`author`, `body`, `createdAt`), `canDelete`, `onDelete` | `#F5F7F3` / `#FFFFFF` card, `1px solid #E3EAE6`, `10px` radius | Plain text rendering (XSS safe); Delete button visible only to comment author or `OWNER` | Screen 13 |
| **`CommentComposer`** | Accessible comment submission form | `isSubmitting`, `error`, `onSubmit` | `<textarea>` + Emerald **Post Comment** button | Checks `!e.nativeEvent.isComposing` on `Ctrl/Cmd+Enter`; preserves draft on error | Screen 13 |
| **`MemberTable`** | Project team roster with role badges and owner-only remove actions | `members[]`, `currentUser`, `userProjectRole`, `onRemoveMember` | `#FFFFFF` table (`#F5F7F3` header), mobile card fallback | `Remove` shown only to `OWNER` on `MEMBER` rows; `MEMBER` users cannot remove themselves | Screen 14 |

---

## 5. Data Display & Feedback Components

| Component | Purpose | Key Props / Data Inputs | Design Tokens & Styling | Accessibility & Role Rules | Consumed On |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`StatusBadge`** | Pill badge for `To Do`, `In Progress`, `Completed` | `status: 'To Do' \| 'In Progress' \| 'Completed'` | Neutral Slate (`#F1F5F3`), Emerald Tint (`#E6F4F1`), Fresh Mint (`#EBF7F4`) | Includes shape/icon (`○`, `◐`, `✓`) + text; never colour alone | Screens 3, 4, 8, 9, 12 |
| **`PriorityIndicator`** | Priority tag for `Low`, `Medium`, `High` | `priority: 'Low' \| 'Medium' \| 'High'` | Slate (`#65756F`), Amber (`#9A5B13`), Crimson (`#B42318`) | 1/2/3-bar icon + text label | Screens 3, 4, 8, 9, 12 |
| **`RoleBadge`** | Project-level role indicator (`OWNER` / `MEMBER`) | `role: 'OWNER' \| 'MEMBER'` | `OWNER`: `#E6F4F1` / `#065F52`; `MEMBER`: `#F1F5F3` / `#65756F` | Clear uppercase/small-caps text label | Screens 3, 5, 8, 14 |
| **`UserAvatar`** | Deterministic initials circle | `fullName`, `size` (`24 \| 32 \| 36 \| 56`) | Deterministic `#172C35` / `#087F6E` / `#1D5E6B` / `#356859` + `#FFFFFF` text | `aria-hidden="true"` when adjacent to full name; `aria-label` when standalone | Screens 3, 4, 8, 9, 12, 13, 14, 16 |
| **`AlertBanner`** | Inline semantic feedback banner (error, warning, info, success) | `variant`, `title?`, `message`, `onDismiss?` | `8px` radius, `1px` semantic border + icon + text | `role="alert"` for errors; `role="status"` for info | All screens with forms or API error states |
| **`ToastNotification`** | Transient non-blocking confirmation message | `id`, `variant`, `message`, `onDismiss` | Bottom-right `#FFFFFF` card with semantic left border/icon, Level 3 shadow | `role="status"` (`aria-live="polite"`); pauses timer on hover/focus | Screens 2–17 |
| **`EmptyState`** | Actionable empty view for zero projects, tasks, or comments | `icon`, `title`, `description`, `action?` | Centered `#FFFFFF` / dashed card, muted `#65756F` icon | Primary CTA shown only when caller has permission | Screens 3, 4, 5, 8, 9, 13 |
| **`SkeletonLoader`** | Layout-matched loading placeholders | `variant` (`kpi \| card \| tableRow \| drawer \| form`), `count` | `#E9EFEA` soft neutral blocks on `#FFFFFF` | `aria-hidden="true"` inside `aria-busy="true"` container | Screens 3–5, 7–9, 12–14, 16, 17 |
| **`ErrorStateCard`** | Full-section recovery card for failed loads / `403` / `404` | `title`, `message`, `onRetry?`, `backTo?` | `#FEF3F2` bg, `#FECDCA` border, `#B42318` heading | Provides clear Recovery CTA (**Retry** / **Back to Projects**) | Screens 3–5, 7–9, 12, 14 |
