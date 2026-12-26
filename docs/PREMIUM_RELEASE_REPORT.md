# StackVeya — Premium redesign & full-stack release

Date: 22 December 2026 · Builds on the UI/UX enhancement release (migration 0007). Forward-only migration added: **0008_premium_platform.sql**.

## 1. Audit summary (what was found)

The audit read every route (64 pages/handlers), the eight migrations, components and dependencies.

- **Already genuine backend:** Supabase Auth (sign-up, email confirmation, sign-in/out, forgot/reset password), RLS on every table, classes with join codes and consent, assignments/submissions with review and grades (`review_submission`), milestone feedback, evidence uploads to private Storage, stage/lesson progress, AI usage journal, admin content console, video issue reports, audit events, workspace artifacts (0007).
- **Missing or incomplete:** no profile/password management page; no saved resources; no admin user directory or role administration beyond one email form; no class-level analytics; no rate limiting on workspace saves; Testing and UI/UX studios did not exist (they pointed at other tools); no automatic diagram layout or guided diagram exercises; authenticated pages crashed with a 500 when Supabase variables were missing.
- **Stale or wrong content:** dashboard and learning path still said "sixteen/16 milestones" (there are 19).
- **Security/UX gaps:** "Leave class" and "Remove student" had no confirmation; sign-up allowed 8-character passwords while reset required 10; the hero's tool rail broke ARIA tab structure; low-contrast code comments.

## 2. Bug-fix report

| # | Problem | Cause | Fix |
|---|---|---|---|
| 1 | Dashboard and Learning Path said 16 milestones | Hard-coded text from before migration 0006 | Uses `pblMilestones.length` / "nineteen" |
| 2 | `/dashboard`, `/account` etc. returned HTTP 500 when `NEXT_PUBLIC_SUPABASE_*` were missing | `createClient()` threw inside `requireUser()` | Redirects to sign-in with a clear "not connected to its database" message |
| 3 | `/api/saved-resources` 500 without Supabase config | same | Treated as signed out (401) |
| 4 | Password rules inconsistent (8 at sign-up, 10 at reset) | Separate schemas | New passwords need 10 everywhere; sign-in accepts any existing password so no one is locked out |
| 5 | No confirmation before leaving a class / removing a student / changing roles / signing out everywhere | Plain submit buttons | `ConfirmSubmit` on every destructive form |
| 6 | Hero tablist contained links (axe: aria-required-children, critical) | Mixed tabs and links in one `role=tablist` | Tabs and "More studios" nav separated |
| 7 | Code-preview text contrast below 4.5:1 | `text-white/35–40` | Raised to `/60` |
| 8 | Sign-in E2E selectors ambiguous after adding "Show password" | Label substring match | Exact label selectors |
| 9 | Old `/playground#…`, "Tool Playground" naming inconsistent with the brief | Naming | Unified as Developer Workspace with eleven named studios; old anchors still redirect |

## 3. Feature implementation report

**Design system.** Tokens aligned to the brief: cream `#F4EEE7`, navy `#1D2D40`, terracotta `#A15F49` (white text 4.94:1), terracotta-dark `#8A4F3C` for text (5.6:1 on cream), sage-light `#C5CBC0`. Every hard-coded old hex was migrated.

**Homepage.** Hero "Learn. Design. Develop. / Build Beyond the Classroom.", CTAs *Start Learning* (→ sign-up, or *Continue Learning* when signed in) and *Explore Workspace*; a product-window showcase (Code / Design / Database tabs with a studio rail) instead of an illustration; stats 10 stages · 19 milestones · 11 website types computed from content; "How it works" 3-step timeline; studios bento on navy; roadmap by phase; lecturer section; CTA. No editor libraries load on the homepage (verified).

**App shell.** New navy sidebar with grouped navigation (Learn / Build / AI / Teaching / Admin / Account), active states, mobile menu, page header with actions.

**Pages redesigned.** Learning Path (visual 10-node roadmap rail by phase, compact stage cards with primary tools and studios), Video Lessons (search + stage filter, modern cards), Software Engineering (four practical activities linked to guided exercises and studios; habits as disclosures), Student Dashboard (progress ring, revision notice, recent saved work, latest lecturer feedback, saved resources), Lecturer class page (KPIs, progress distribution chart, last activity), Authentication (split-screen layout, show/hide password, lecturer guidance), Account settings (new).

**Developer Workspace — eleven studios.** Code, Diagram, Database, API, Requirements, UI/UX (**new**), Prompt, Git Workspace, Testing (**new**), Documentation, Deployment Assistant; plus StackBlitz (embedded) and Figma (preview), each labelled honestly.
- *Testing Studio:* test cases (type, requirement, preconditions, steps, data, expected/actual), one-click Pass/Fail/Blocked with run dates, defect tracker (severity, priority, status workflow, environment, assignee), "log defect from failed test", execution/pass-rate dashboard, release-readiness rule, report (Markdown/HTML) and CSV exports, save to project.
- *UI/UX Studio:* multi-screen mobile/desktop wireframes, 12 element types, click or drag to add, move/resize on an 8 px grid (pointer and keyboard), link elements to screens, Prototype mode with back navigation, reachability/broken-link check, two templates, PNG and JSON export, save to project.
- *Diagram Studio:* **Auto-arrange** (layered layout, top-down or left-right, cycles handled, containers kept), **guided exercises** (use case, ERD, flowchart, class) whose steps are checked live against the canvas.

**Backend (migration 0008).** Saved resources; rate limiting (`consume_rate_limit`; used for workspace saves and bookmarks; in-memory per-email limit on sign-in); admin user directory (`/admin/users`, search, paging) and role administration (`admin_set_role`, audited, cannot remove own admin); audit log page (`/admin/audit`, filters); class analytics (`cohort_analytics`); account page (display name, password change with re-authentication, sign out on all devices); Testing/UI-UX saved work.

## 4. Test results (real runs, 22 December 2026)

| Check | Result |
|---|---|
| `npm run lint` | 0 problems |
| `npm run typecheck` | pass |
| `npm test` (Vitest) | **152 passed** (12 files; 16 new in `premium.test.ts`) |
| `npm run test:db` (PostgreSQL 16) | **115 passed, 0 failed** (27 new for 0008) |
| `npm run build` | pass, 277 static pages |
| `npm run check:bundle` | no secrets in client JavaScript |
| `npm run test:e2e` (production build, Chromium) | **56 passed, 9 skipped, 0 failed** (see final numbers in the handover message) |

Skipped: 8 classroom journeys need disposable Supabase test accounts; 1 live StackBlitz test needs internet. New E2E: Testing Studio, UI/UX Studio prototype, Diagram auto-arrange + exercise, signed-out access to account/admin/bookmarks; axe-core audits 16 pages.

## 5. Known limitations

- **Not verified against a live Supabase project here:** registration and email verification, lecturer and admin workflows, saving/bookmarking, analytics and role changes run against a real Auth/Storage only after you deploy (the database rules themselves are verified by 115 SQL scenarios). Run the classroom E2E suite with `E2E_SUPABASE_*` variables on a disposable project.
- Dashboard, lecturer and admin pages could not be screenshotted here (they require a signed-in Supabase session).
- Lecturer access is granted by an administrator (authorised invitation model); there is no self-service lecturer sign-up by design.
- Sign-in rate limiting in the app is per server instance; Supabase Auth's own limits remain the primary protection.
- Firefox/Safari and live embeds (YouTube, StackBlitz, Figma) were not reachable from this sandbox.
- Diagram auto-arrange is a layered layout; very dense diagrams may still need manual tidying.
