# WORKLY — UI/UX Design System & Screen Planning (Phase 2)

> **Product Name:** WORKLY
> **Tagline:** *Better work. Together.*
> **Design Direction:** Modern Professional — Light-Theme Commercial SaaS
> **Target Stack:** React + Vite + TypeScript + Tailwind CSS (no code or packages created in Phase 2)
> **Alignment:** Strictly aligned with approved Phase 1 documents (`docs/project-requirements.md`, `docs/user-roles-and-permissions.md`, `docs/user-workflows.md`, `docs/project-scope.md`).

---

## 1. Brand Identity & Visual Principles

WORKLY is a focused, trustworthy collaborative workspace designed for real project work rather than visual noise. Every screen reflects five core design principles:

1. **Restrained Authority:** Deep Navy (`#172C35`) anchors navigation; Warm White (`#F5F7F3`) and Pure White (`#FFFFFF`) keep task content calm and scannable; Emerald (`#087F6E`) is reserved intentionally for primary actions and active navigation states.
2. **Clear Visual Hierarchy:** Headings (`Plus Jakarta Sans`) establish page structure, while body text, metadata, and tables (`Inter`) optimize rapid scanning.
3. **Structure Through Whitespace & Hairlines:** Use `1px solid #E3EAE6` borders and comfortable spacing instead of heavy drop shadows, excessive gradients, or oversized rounded cards.
4. **No Generic Admin Clutter:** No decorative sparklines, fake analytics widgets, or loud multi-colour dashboards. Every UI block serves a direct Phase 1 user workflow.
5. **Palette Discipline:** Aubergine, Lime, Coral, Violet, and neon accent palettes are strictly excluded.

---

## 2. Primary, Secondary & Neutral Colours

### 2.1 Official Brand Palette Swatches

| Token Name | Role | Hex | RGB | Primary Usage |
| :--- | :--- | :--- | :--- | :--- |
| `brand-navy` | Primary Brand / Navigation | `#172C35` | `23, 44, 53` | Persistent sidebar background, primary brand anchor, dark-on-mint text |
| `brand-emerald` | Primary Action / Active | `#087F6E` | `8, 127, 110` | Primary CTA buttons, active sidebar indicator, active tab underline, focus rings |
| `brand-fresh` | Secondary Accent / Progress | `#35A995` | `53, 169, 149` | Progress bar fill, completed state accent, hover accents on dark surfaces |
| `brand-mint` | Soft Highlight / Tint | `#A7D8CB` | `167, 216, 203` | Soft badges on navy, active pill borders, subtle Mint-tinted highlights |

### 2.2 Neutral Surface & Text Palette

| Token Name | Role | Hex | RGB | Primary Usage |
| :--- | :--- | :--- | :--- | :--- |
| `bg-canvas` | Main Workspace Canvas | `#F5F7F3` | `245, 247, 243` | Main content area background, table header surface, subtle secondary fills |
| `bg-surface` | Elevated Content Surface | `#FFFFFF` | `255, 255, 255` | Content cards, modals, drawers, task rows, input fields |
| `border-soft` | Structural Hairline | `#E3EAE6` | `227, 234, 230` | Card borders, input borders, table dividers, modal separators |
| `text-slate` | Secondary / Muted Text | `#65756F` | `101, 117, 111` | Helper text, timestamps, table headers, secondary metadata |
| `text-dark` | Primary Content Text | `#24352F` | `36, 53, 47` | Page headings, task titles, body copy, form labels |

### 2.3 Supporting Hover & Subtle Surface Tints (Derived Neutrals)

| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `brand-emerald-hover` | `#06685A` | Primary Emerald button hover state |
| `brand-emerald-active` | `#05574B` | Primary Emerald button pressed/active state |
| `brand-navy-hover` | `#1F3945` | Hover state for links inside Deep Navy sidebar |
| `brand-navy-border` | `#243E4A` | Subtle divider lines inside Deep Navy sidebar |
| `surface-hover` | `#F9FBF8` | Subtle table row or interactive card hover on `#FFFFFF` |
| `surface-mint-tint` | `#E6F4F1` | Soft Emerald/Mint tint for `In Progress` / `Completed` / `OWNER` badges |

> **Palette Rule:** Never place white text on Fresh Green (`#35A995`) or Soft Mint (`#A7D8CB`). Use Dark Navy (`#172C35`) or Dark Emerald (`#065F52`) text on light mint surfaces, and reserve `#FFFFFF` text for `#172C35` (Deep Navy) and `#087F6E` (Emerald) backgrounds.

---

## 3. Semantic Colours (Success, Warning, Error & Information)

Semantic colours are intentionally restrained so they integrate harmoniously with WORKLY's Cool-Warm Neutral & Emerald system:

| Semantic State | Text / Icon Hex | Surface Tint Hex | Border Hex | Usage Examples |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | `#065F52` | `#E6F4F1` | `#A7D8CB` | Task `Completed`, "Project created", "Profile saved" banners |
| **Warning** | `#9A5B13` | `#FEF7EC` | `#F3DEC0` | `Medium` priority indicator, due-today/approaching cues, unsaved-change prompts |
| **Error / Destructive** | `#B42318` | `#FEF3F2` | `#FECDCA` | `High` priority indicator, form validation errors, `401`/`403`/`404` alerts, destructive button (`#B42318` fill with `#FFFFFF` text) |
| **Information** | `#1D5E6B` | `#EEF6F7` | `#CBE1E5` | Role hints (e.g., "Only the Project Owner can manage members"), read-only notices |

---

## 4. Typography Scale

### 4.1 Font Families
- **Headings & Brand Wordmark:** `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
- **Body, Controls, Tables & Badges:** `'Inter', system-ui, -apple-system, sans-serif`

### 4.2 Type Scale (Root `1rem = 16px`)

| Role | Font Family | Size (`rem` / `px`) | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Auth Title** | `Plus Jakarta Sans` | `1.75rem` / `28px` | `700` | `1.25` | `-0.02em` | Sign-in / Sign-up titles, empty-state hero title |
| **Page Title (H1)** | `Plus Jakarta Sans` | `1.5rem` / `24px` | `700` | `1.3` | `-0.015em` | Main page header (*Dashboard*, *Project Name*, *Settings*) |
| **Section Heading (H2)** | `Plus Jakarta Sans` | `1.125rem` / `18px` | `600` | `1.35` | `-0.01em` | Card titles, modal titles, *My Assigned Tasks*, *Members* |
| **Card / Task Title (H3)** | `Plus Jakarta Sans` | `1rem` / `16px` | `600` | `1.4` | `0` | Project card title, Task row/card heading |
| **KPI Metric Value** | `Plus Jakarta Sans` | `1.75rem` / `28px` | `700` | `1.15` | `-0.02em` | Dashboard count cards (`tabular-nums`) |
| **Body Default** | `Inter` | `0.875rem` / `14px` | `400` | `1.55` | `0` | Descriptions, comments, standard UI copy |
| **Body Medium / Control** | `Inter` | `0.875rem` / `14px` | `500` | `1.4` | `0` | Button labels, sidebar links, table cell primary text |
| **Form Input Text** | `Inter` | `1rem` / `16px` | `400` | `1.45` | `0` | Inputs/selects (`>=16px` prevents iOS Safari auto-zoom) |
| **Caption / Label** | `Inter` | `0.75rem` / `12px` | `500` | `1.4` | `0.01em` | Helper hints, timestamps, table column headers (`uppercase` `0.04em` optional) |
| **Micro Badge** | `Inter` | `0.75rem` / `12px` | `600` | `1.2` | `0.01em` | Status pills, priority tags, `OWNER`/`MEMBER` chips |

---

## 5. Spacing System

Based on a **4px base unit** with an **8px primary rhythm**:

| Token | Value | Primary Application |
| :--- | :--- | :--- |
| `space-1` | `4px` (`0.25rem`) | Tight inline icon-to-text gap, label-to-input gap (`4px`–`6px` Gestalt proximity) |
| `space-2` | `8px` (`0.5rem`) | Small control gaps, compact badge spacing |
| `space-3` | `12px` (`0.75rem`) | Button group spacing, list item vertical gap |
| `space-4` | `16px` (`1rem`) | Form field vertical spacing, mobile page padding, compact card padding |
| `space-5` | `20px` (`1.25rem`) | Standard card internal padding |
| `space-6` | `24px` (`1.5rem`) | Desktop card padding, section gaps, form-group separation |
| `space-8` | `32px` (`2rem`) | Desktop main canvas horizontal/vertical padding |
| `space-12` | `48px` (`3rem`) | Empty state vertical breathing room, auth card spacing |

---

## 6. Border Radius

Restrained, crisp radii — **never oversized pill-shaped content cards**:

| Element Type | Radius | Value |
| :--- | :--- | :--- |
| **Inputs, Selects, Buttons, Small Alerts** | `radius-md` | `8px` |
| **Role / Compact Tag Chips** | `radius-sm` | `6px` |
| **Content Cards, Tables, Settings Panels** | `radius-lg` | `12px` |
| **Modals & Slide-Over Drawers** | `radius-xl` | `14px` *(drawer left edge on desktop: `12px` top-left/bottom-left or `0px` flush)* |
| **Status Pills & Circular Avatars** | `radius-full` | `9999px` |

---

## 7. Shadows & Elevation

WORKLY relies on `#FFFFFF` cards over `#F5F7F3` canvas plus `1px solid #E3EAE6` borders; shadows remain subtle and cool-tinted (`rgba(23, 44, 53, ...)`):

| Elevation Level | CSS Value | Usage |
| :--- | :--- | :--- |
| **Level 0 (Flat)** | `none` | Sidebar, inline banners, static panels with `1px solid #E3EAE6` |
| **Level 1 (Card / Subtle)** | `0 1px 2px rgba(23, 44, 53, 0.05)` | Default cards, KPI cards, table containers |
| **Level 2 (Interactive Hover)** | `0 4px 12px rgba(23, 44, 53, 0.08)` | Clickable project cards or task rows on hover |
| **Level 3 (Popover / Dropdown)** | `0 10px 24px -4px rgba(23, 44, 53, 0.12)` | Dropdown menus, user menu popovers |
| **Level 4 (Modal / Drawer)** | `0 20px 40px -8px rgba(23, 44, 53, 0.18)` | `<dialog>` modals and Task Detail slide-over panels |

---

## 8. Buttons & Button States

All buttons use `<button type="button">` (or `type="submit"` inside `<form>`), `font-weight: 500`, `8px` radius, `8px` icon-text gap, and minimum height `40px` desktop / `44px` on coarse touch pointers.

| Variant | Default | Hover | Active / Pressed | Disabled |
| :--- | :--- | :--- | :--- | :--- |
| **Primary (Emerald)** | Fill `#087F6E`, Text `#FFFFFF` | Fill `#06685A` | Fill `#05574B`, `scale(0.99)` | Fill `#A7D8CB` / `opacity: 0.6`, `cursor: not-allowed` |
| **Secondary (Outline)** | Fill `#FFFFFF`, Border `#E3EAE6`, Text `#24352F` | Fill `#F5F7F3`, Border `#CBD6D0` | Fill `#EBF0EC` | Text `#94A39D`, Border `#E3EAE6`, `opacity: 0.65` |
| **Ghost / Subtle** | Fill `transparent`, Text `#24352F` | Fill `#EDF2EE` | Fill `#E3EAE6` | Text `#94A39D` |
| **Destructive** | Fill `#B42318`, Text `#FFFFFF` | Fill `#912018` | Fill `#7A1B14` | `opacity: 0.55` |
| **Destructive Outline** | Fill `#FFFFFF`, Border `#FECDCA`, Text `#B42318` | Fill `#FEF3F2` | Fill `#FEE4E2` | `opacity: 0.55` |

- **Focus Ring (All Variants):** `outline: 2px solid #087F6E; outline-offset: 2px;` triggered only on `:focus-visible`.
- **Loading State:** Replace or prepend inline `16px` spinner; lock click handler and set `aria-busy="true"` during active API submission to prevent double-submit.

---

## 9. Input Fields & Form Controls

- **Semantic Markup:** Every input has an explicit `<label for="...">` stacked above the field (`4px`–`6px` gap), `name`, `id`, and `autocomplete` (`username` on login email, `current-password` on login password, `new-password` on registration password, `name` on full name).
- **Dimensions:** `min-height: 44px`, `padding: 10px 12px`, `border-radius: 8px`, `font-size: 1rem` (`16px` to prevent mobile zoom).
- **Borders & States:**
  - Default: `#FFFFFF` fill, `1px solid #CFD9D3` (higher visibility than `#E3EAE6` for interactive inputs, meeting contrast guidelines).
  - Focus: `border-color: #087F6E; box-shadow: 0 0 0 3px rgba(8, 127, 110, 0.16);`
  - Error (`:user-invalid` or `aria-invalid="true"` after blur/submit): `border-color: #B42318; background: #FEF3F2` subtle tint + inline error message linked via `aria-describedby` with error icon + text (never colour alone).
  - Disabled / Read-only (e.g., Email on Profile Settings): `#F5F7F3` background, `#65756F` text, `#E3EAE6` border.
- **Password Visibility Toggle:** Accessible `<button type="button" aria-pressed="false|true" aria-label="Show password">` inside the right edge of password fields; pasting must never be blocked.
- **Native Controls:** `<select>` for Assignee / Status / Priority (or accessible custom listbox if needed), `<input type="date">` for Due Date, `<textarea>` with vertical resize enabled (`resize: vertical`) for descriptions and task comments.

---

## 10. Cards & Panels

- **Surface:** `#FFFFFF` background, `1px solid #E3EAE6` border, `12px` radius, `20px`–`24px` padding, Level 1 shadow.
- **Project Card Anatomy:**
  1. Header: Project Title (`H3`) + User Role badge (`OWNER` or `MEMBER`).
  2. Body: 1–2 line clamped description in Slate Text (`#65756F`).
  3. Meta Footer: Member count + Task completion mini progress bar (`X / Y completed`) + Updated date.
- **Summary KPI Card Anatomy (Dashboard):**
  - Clean label (`12px` `#65756F`), bold numeric count (`28px` `Plus Jakarta Sans`, `tabular-nums`, `#24352F`), and restrained subtle icon badge (`#E6F4F1` / `#087F6E`). No sparkline charts or decorative gradients.
- **Settings / Form Panel:** Single-column constrained max-width (`640px`) on `#FFFFFF` card for comfortable reading and scanning.

---

## 11. Modals & Confirmation Dialogs

Used for **Create Project**, **Edit Project**, **Add Member (by Exact Email)**, **Create Task**, and destructive confirmations (**Delete Project**, **Delete Task**, **Remove Member**, **Delete Comment**):

- **Platform Primitive:** Native HTML `<dialog>` opened with `showModal()` (inherits top-layer, `Esc` dismissal, inert background, and focus return automatically—no manual `role="dialog"` or JS focus trap hacks).
- **Scroll Containment:** Apply `overscroll-behavior: contain` on `dialog:modal` and `overflow: hidden; overscroll-behavior: contain` on `dialog::backdrop`.
- **Backdrop:** `rgba(23, 44, 53, 0.45)` with subtle backdrop blur.
- **Sizing:** `440px` max-width for confirmations; `560px` max-width for Create/Edit forms; `calc(100vw - 32px)` on small screens.
- **Anatomy:**
  - Header: Level-1 dialog heading (`aria-labelledby`), close button (`aria-label="Close dialog"`).
  - Body: Single-column form fields or clear consequence statement (e.g., *"Removing Alex from this project will unassign their 2 tasks and revoke access immediately."*).
  - Footer: Right-aligned action row with Secondary **Cancel** and Primary **Emerald** (for creates/saves) or **Destructive Crimson** (for deletes).
- **Initial Focus Rule:** Place `autofocus` on the first form field in creation modals, and on the **Cancel** (safe) button in destructive confirmation dialogs.

---

## 12. Drawers & Side Panels

- **Task Detail Slide-Over Panel (Desktop/Tablet) & Full Sheet (Mobile):**
  - Opens from Project Task List or Dashboard *"My Assigned Tasks"* when clicking a task (or navigates to `/projects/:projectId/tasks/:taskId` with consistent two-pane/stacked layout).
  - Width: `560px`–`640px` on desktop (`#FFFFFF` background, `1px solid #E3EAE6` left border, Level 4 shadow).
  - Sections:
    1. Sticky Header: Breadcrumb (`Project Name`), Editable Task Title, Close button (`Esc` closes when clean).
    2. Metadata Grid (`2 columns` desktop, `1 column` mobile): Status selector (`To Do`, `In Progress`, `Completed`), Priority selector (`Low`, `Medium`, `High`), Assignee selector (project members only + `Unassigned`), Due Date input, Created By & Created Date.
    3. Description Block: Readable prose with inline edit/save.
    4. Discussion / Comments Thread: Chronological comments list + persistent comment composer (`<textarea>` + Emerald **Post Comment** button; supports `Cmd/Ctrl + Enter` or form submit, guarding `isComposing` for IME input).
    5. Footer/Overflow Action: **Delete Task** visible only if user is `OWNER` or `task.createdBy === currentUser`.
- **Mobile Navigation Drawer (`< 1024px`):** Deep Navy (`#172C35`) slide-in drawer triggered from the mobile top bar hamburger button.

---

## 13. Navigation & Sidebar

- **Desktop Persistent Sidebar (`248px` fixed width, `#172C35` Deep Navy):**
  - **Top Brand Header:** Minimal geometric WORKLY mark (Emerald `#087F6E` / Fresh Green `#35A995`) + **WORKLY** (`Plus Jakarta Sans` Bold `#FFFFFF`) + subtle tagline or workspace subtitle.
  - **Primary Nav Items:**
    - `Dashboard` (`/dashboard`)
    - `Projects` (`/projects`)
    - `Profile & Settings` (`/settings`)
  - **Accessible Projects Quick-List:** Compact scrollable list of the user's projects (`Projects` sub-section) for 1-click switching, capped cleanly with a `+ New Project` quick trigger.
  - **Active Nav State:** `3px` Emerald (`#087F6E`) or Soft Mint (`#A7D8CB`) accent + subtle `#087F6E` / `#1F3D47` pill background with `#FFFFFF` font-weight `600` text.
  - **Inactive Nav State:** `#CBD8D3` / `#E3EAE6` text on `#172C35`, transitioning to `#1F3945` background and `#FFFFFF` text on hover.
  - **Bottom User Footer:** User initials avatar + Full Name + Email/Job Title + accessible **Sign Out** button (`POST /api/auth/logout`).
- **Page Top Header (`64px` height, `#FFFFFF` or transparent over `#F5F7F3` with `#E3EAE6` bottom border):**
  - Left: Mobile menu button (`<1024px`), Breadcrumb (when inside a project/task), Page Title (`H1`).
  - Right: Primary Emerald action button (e.g., `+ New Project` on Dashboard/Projects, `+ New Task` inside a Project).

---

## 14. Tables & Lists

Used for the **Project Task List** (core view) and **Project Members List**:

- **Container:** `#FFFFFF` surface, `1px solid #E3EAE6` border, `12px` radius, `overflow-x: auto`.
- **Header Row (`<thead>`):** `#F5F7F3` background, `12px` `Inter` SemiBold `#65756F` text, `40px` height, `1px solid #E3EAE6` bottom border.
- **Body Rows (`<tbody>`):** `52px` min-height, `1px solid #E3EAE6` dividers, `#F9FBF8` row hover, full keyboard focusable task title link/button.
- **Task Table Columns (Desktop):** Task Title (+ comment count icon), Status Badge (with quick status `<select>` or action), Priority Indicator, Assignee (avatar + name or *Unassigned*), Due Date (`tabular-nums`), Actions (Delete if permitted).
- **Members Table Columns:** Member Avatar + Full Name + Email, Role Badge (`OWNER` / `MEMBER`), Joined Date, Action (`Remove` for Owner on Members).

---

## 15. Status Badges

Strictly limited to the **3 approved Phase 1 task statuses**. Every badge pairs a non-colour visual cue (shape/icon) with text:

| Status | Visual Cue | Text Hex | Background Hex | Border Hex |
| :--- | :--- | :--- | :--- | :--- |
| **`To Do`** | Hollow circle (`○`) | `#4A5A54` | `#F1F5F3` | `#DCE4E0` |
| **`In Progress`** | Half-filled / active dot (`◐`) | `#087F6E` | `#E6F4F1` | `#A7D8CB` |
| **`Completed`** | Checkmark circle (`✓`) | `#065F52` | `#EBF7F4` | `#35A995` |

- Size: `24px` height, `4px 10px` padding, `9999px` pill radius, `12px` SemiBold `Inter`, `white-space: nowrap`.

---

## 16. Priority Indicators

Strictly limited to the **3 approved Phase 1 task priorities**. Every indicator uses a directional bar/chevron icon + text label:

| Priority | Icon Cue | Text Hex | Background Hex | Border Hex |
| :--- | :--- | :--- | :--- | :--- |
| **`Low`** | 1-bar / down-slate indicator | `#65756F` | `#F1F5F3` | `#E3EAE6` |
| **`Medium`** | 2-bar / balanced indicator | `#9A5B13` | `#FEF7EC` | `#F3DEC0` |
| **`High`** | 3-bar / up-alert indicator | `#B42318` | `#FEF3F2` | `#FECDCA` |

---

## 17. Avatars & User Identity

- **Initials Avatars:** Generated deterministically from `fullName` (first letter of first & last word, uppercase).
- **Colour Tokens:** Restrained deterministic palette drawn from WORKLY's identity (`#172C35`, `#087F6E`, `#1D5E6B`, `#356859`) with `#FFFFFF` initials text (always >= 4.5:1 contrast).
- **Sizes:** `24px` (`10px` text, compact task row), `32px` (`12px` text, sidebar/table), `36px` (`13px` text, comments), `56px` (`20px` text, Profile Settings).
- **Role Chips:**
  - `OWNER`: `#E6F4F1` fill, `#065F52` text, `#A7D8CB` border.
  - `MEMBER`: `#F1F5F3` fill, `#65756F` text, `#E3EAE6` border.

---

## 18. Progress Indicators

- **Project Completion Bar:** Uses native `<progress value={completed} max={total}>` or accessible `role="progressbar"` (`6px` height, `9999px` radius, `#E3EAE6` track, `#35A995` Fresh Green fill—turning `#087F6E` at 100%). Always paired with text such as `"4 of 10 tasks completed (40%)"`.
- **Inline Loading Spinner:** `16px` or `20px` clean stroke spinner in `#FFFFFF` (inside Emerald buttons) or `#087F6E` (inline panel loads).

---

## 19. Feedback Alerts & Inline Notifications

> **Scope Clarification:** Consistent with `docs/project-scope.md`, **this section covers UI feedback alerts, form banners, and action confirmations** for Phases 5–6. Real-time push notifications and an in-app notification bell/center remain **Phase 8 Optional Enhancements**.

- **Inline Page / Form Alert Banner:** `8px` radius, `1px` semantic border, `12px 16px` padding, left semantic icon + clear message + optional dismiss button.
  - *Example Errors:* `"Invalid email or password."`, `"No registered WORKLY user found with that email address."`, `"You do not have permission to delete this task."`
- **Transient Action Toast (Bottom-Right Desktop / Top-Center Mobile):** Max 1–2 visible, `role="status"` (`aria-live="polite"`), auto-dismisses after `4000ms` (pauses on hover/focus), used for non-blocking confirmations (*"Task updated"*, *"Member added"*, *"Profile saved"*).

---

## 20. Empty, Loading & Error States

| State | Visual & Copy Rules |
| :--- | :--- |
| **Empty State** | Centered inside `#FFFFFF` card (`48px` vertical padding), muted `#65756F` line icon in `#F5F7F3` circular badge (`48px`), concise `H3` heading, 1-sentence explanation, and Emerald primary CTA (when user has permission—e.g., *"Create your first project"*, *"Add a task to get started"*, *"No comments yet — start the discussion below"*). |
| **Loading State** | Layout-matched skeleton placeholders (`#E9EFEA` blocks on `#FFFFFF` cards, gentle opacity fade, never flashy rainbow shimmers) to prevent Cumulative Layout Shift (CLS). |
| **Error State** | Semantic Error card (`#FEF3F2` surface / `#FECDCA` border / `#B42318` heading) explaining what failed (e.g., failed to fetch project or `403 Forbidden` / `404 Not Found`) with a Secondary **Try Again** or **Back to Projects** button. |

---

## 21. Hover, Focus, Disabled & Active States Summary

- **Interactive Cards / Task Rows:** Hover shifts border from `#E3EAE6` to `#C8D5CE` and applies Level 2 shadow (cards) or `#F9FBF8` background (rows).
- **Focus Visible (Universal):** Every interactive element (`a`, `button`, `input`, `select`, `textarea`, `[tabindex="0"]`) displays `2px solid #087F6E` outline with `2px` offset (`outline-offset: 2px`) on keyboard focus (`:focus-visible`). Inside the Deep Navy sidebar, `:focus-visible` uses `#A7D8CB` (Soft Mint) so it stands out sharply against `#172C35`.
- **Disabled:** Reduced contrast (`opacity: 0.55–0.65`), `cursor: not-allowed`, no hover elevation, and `disabled` attribute so keyboard focus skips inactive actions cleanly.
- **Active / Selected:** Tabs (`Tasks` vs `Members` vs `Project Settings` inside a project) use `#087F6E` text + `2px` bottom Emerald indicator bar; sidebar uses `#087F6E` indicator + `#FFFFFF` label.

---

## 22. Accessibility & Contrast Requirements (WCAG 2.1 AA)

### Verified Colour Contrast Ratios
| Foreground on Background | Computed Ratio | Standard |
| :--- | :---: | :--- |
| `#FFFFFF` on Deep Navy (`#172C35`) | **14.50 : 1** | AAA Pass |
| Soft Mint (`#A7D8CB`) on Deep Navy (`#172C35`) | **9.20 : 1** | AAA Pass |
| Dark Text (`#24352F`) on Pure White (`#FFFFFF`) | **12.92 : 1** | AAA Pass |
| Dark Text (`#24352F`) on Warm White (`#F5F7F3`) | **11.99 : 1** | AAA Pass |
| `#FFFFFF` on Emerald (`#087F6E`) | **4.92 : 1** | AA Pass |
| Emerald (`#087F6E`) on Pure White (`#FFFFFF`) | **4.92 : 1** | AA Pass |
| Emerald (`#087F6E`) on Warm White (`#F5F7F3`) | **4.56 : 1** | AA Pass |
| Slate Text (`#65756F`) on Pure White (`#FFFFFF`) | **4.85 : 1** | AA Pass |
| Slate Text (`#65756F`) on Warm White (`#F5F7F3`) | **4.50 : 1** | AA Threshold *(prefer `#24352F` or `#52625C` for tiny `12px` text directly on `#F5F7F3`)* |
| Dark Navy (`#172C35`) on Fresh Green (`#35A995`) | **5.01 : 1** | AA Pass |
| Error Crimson (`#B42318`) on `#FEF3F2` | **6.05 : 1** | AA Pass |

### Interaction & Semantic Rules
- **Landmarks:** `<aside aria-label="Primary navigation">`, `<header>`, `<main>`, `<nav>` on every authenticated screen, plus a *"Skip to main content"* link visible on focus.
- **Live Announcements:** Toast alerts and AJAX form errors use `role="status"` (`aria-live="polite"`) or `role="alert"` where immediate attention is needed.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling slide/fade transitions.
- **No Colour-Only Meaning:** Status, priority, and form errors always pair icons/shapes + text labels.

---

## 23. Desktop, Tablet & Mobile Responsive Rules

| Breakpoint | Viewport Width | Layout & Navigation Behavior | Content Grid Rules |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 768px` | Top bar (`56px`) with hamburger menu opening Deep Navy slide-over drawer; full-screen sheets for Task Detail; `44px+` touch targets. | 1-column stack for KPI cards, project cards, and forms; Task table converts to stacked task cards. |
| **Tablet** | `768px – 1023px` | Collapsible Deep Navy drawer via header menu button; Task Detail opens as full-height `520px` slide-over panel. | 2-column grid for KPI cards and Project cards; horizontal scroll wrapper on wide tables if needed. |
| **Desktop** | `>= 1024px` | Fixed `248px` Deep Navy sidebar + fluid `#F5F7F3` workspace (`max-width: 1280px` inner container, `32px` padding). | 4-column KPI summary row, 2–3 column Project grid (`minmax(300px, 1fr)`), full multi-column Task table + `600px` Task Detail slide-over. |

---

## 24. Application Layout & Core Screen Inventory (Phase 1 Alignment)

Every planned screen maps strictly to approved Phase 1 workflows—zero unapproved features added:

1. **Auth Screens (`/login`, `/register`):** Centered `420px` Pure White card on Warm White `#F5F7F3` background with Deep Navy WORKLY branding header, tagline (*"Better work. Together."*), semantic `<form>`, inline validation, password visibility toggle, and Emerald submit CTA.
2. **Dashboard (`/dashboard`):** Deep Navy sidebar + Warm White canvas; Greeting header + Emerald `+ New Project` button; 4 KPI cards (*Accessible Projects*, *To Do*, *In Progress*, *Completed*); **"My Assigned Tasks"** card + **"Your Projects"** grid.
3. **Projects Directory (`/projects`):** Header + Emerald `+ New Project` button; responsive grid of accessible Project Cards showing `OWNER`/`MEMBER` role badge, member count, and completion progress bar.
4. **Project Workspace (`/projects/:projectId`):**
   - Header: Project Title, Description, Role Badge, and Project Tabs (**Tasks** | **Members** | **Settings** *(Settings visible to `OWNER`)*).
   - **Tasks Tab:** Emerald `+ New Task` button + clean structured Task List table (Status badge, Priority, Assignee, Due Date, quick status update, creator/owner Delete). *(Drag-and-drop Kanban & filters deferred to Phase 8.)*
   - **Members Tab:** Exact-email **Add Member** form (`OWNER` only, with clear error message if email is unregistered), Member list table, `Remove` button (`OWNER` only).
   - **Settings Tab (`OWNER` only):** Edit Project Title/Description + Danger Zone (**Delete Project** with confirmation `<dialog>`).
5. **Task Detail & Discussion (`/projects/:projectId/tasks/:taskId` or Slide-Over Drawer):** Full task fields (editable Title, Description, Status, Priority, Due Date, Project-Member Assignee), creator/timestamps, permitted Delete button, and chronological Task Comments thread with composer.
6. **User Profile & Basic Settings (`/settings`):** Read-only email display + editable Full Name and Job Title/Bio saved via `PUT /api/users/me` inside a clean `640px` Pure White panel.
