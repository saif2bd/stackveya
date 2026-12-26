# StackVeya — UI/UX, Interactive Learning and Developer Workspace release

Date: 20 December 2026 · Base: `stackveya-classroom-main` (previous release plus the team's deployment fixes and committed `package-lock.json`).

This release is an **enhancement, not a rebuild**. The curriculum (10 stages, 19 PBL milestones, 11 website types, 10 project examples, 16-row tool matrix), the NOVA EDU palette and typography, authentication, projects, progress, lecturer classes, evidence uploads, videos and tool recommendations are unchanged and still covered by the existing tests.

---

## 1. Summary of improvements

| Area | What changed |
|---|---|
| Homepage hero | New copy ("Learn the Tools. Master the Code. Build Real Websites."), stats computed from the curriculum (10 stages · 19 milestones · 10 projects), **Start Learning** (→ sign-up; becomes **Continue Learning** → dashboard when a session exists) and **Explore Playground**. The cartoon illustration is replaced by a lightweight interactive showcase with Code / Design / Database tabs (no editor libraries on the homepage). |
| Stage pages | Objectives stay visible; the rest is split into **Understand → Explore → Practice → Build → Validate → Submit** tabs. Secondary content (full introduction, alternatives table, tool notes, supporting tools, step details) uses accessible disclosures. Each stage's Practice tab links to the matching workspace tools; Build lists the stage's PBL milestones. Old anchors (`#quiz`, `#tools`, `#activities`…) still open the right tab. Desktop page height for Stage 4 fell from 8,469 px to 3,025 px. |
| Tool profiles | Overview / Learn / Practice / Resources tabs; 4,727 px → 1,782 px. |
| Tool Playground | Now a **Developer Workspace hub**: 13 tools grouped Plan / Design / Build & test / Document & ship, each labelled honestly as *Built-in editor*, *Embedded workspace*, *Embedded preview* or *External platform*. Each tool has its own page; heavy editors are code-split and load only there. Old `/playground#sql`, `#code`, `#figma` links redirect. |
| New built-in tools | Code Editor & Web Preview, Diagram Studio (visual + Mermaid), Requirements Engineering workspace (11 builders + SRS), API Playground, Git simulator, Documentation editor, Prompt Builder, Deployment Assistant; the SQL sandbox gains saved queries and CSV export. |
| Save to project | Every tool can save its work to a project milestone (`workspace_artifacts`, migration 0007) and reopen it later. Drafts are kept in the browser until then. |
| PBL Workspace | Current-task card, visual 19-step timeline grouped by stage with "new feedback" markers, per-milestone **Work on this in StackVeya** shortcuts (opening the tool with the project and milestone preselected), **Saved work** list (open / delete with confirmation), and a revision notice when the lecturer comments after the student's last save. Lecturers see saved work read-only. |
| Navigation | Global search (Ctrl/⌘+K or "/", accessible combobox) over pages, stages, tools, workspaces, videos, projects and milestones; breadcrumbs on all workspace pages; sticky section tabs; "Next: …" buttons between tabs. |
| About | **Meet the Developers**: Nay Paing Oo, Mohammad Saiful Islam, Khin Pwint Yati Maung — equal cards, 3 columns from 768 px, stacked on phones, the team's own photos (cropped/resized only), clickable university email links, subtle hover/entrance motion that respects reduced-motion. |
| Fixes found on the way | Unlayered base CSS prevented Tailwind text-size utilities on buttons/inputs and `mt-*` on `.sv-container` (now in `@layer base`); sign-in button contrast below 4.5:1 (now `#995C48`); missing favicon (404); editor accessibility (names, target sizes). |

## 2. Editors and their real capabilities

All built-in tools run in the learner's browser. **No student code, SQL, request or prompt is executed on the StackVeya server**, and nothing is sent to a third party unless the learner presses a button that says so.

| Tool (route) | Type | What it really does | What it does not do |
|---|---|---|---|
| Code Editor & Web Preview (`/playground/code`) | Built-in editor | CodeMirror 6 with HTML/CSS/JS highlighting, line numbers, auto-indent, bracket closing, completion; up to 8 files with add/delete; live preview in an `<iframe sandbox="allow-scripts allow-modals allow-forms">` (opaque origin — verified by E2E that `parent.document` throws `SecurityError`); console + runtime errors; desktop/tablet/mobile sizes; resizable panes (mouse + keyboard); full screen; 5 templates; auto-run; reset; download ZIP or single HTML; autosave draft; save/reopen in a project | No npm packages, frameworks build step or server code (use StackBlitz or VS Code) |
| Diagram Studio (`/playground/diagrams`) | Built-in editor | React Flow canvas: 15 diagram types with their own shape palettes (19 shapes incl. actor, use case, boundary, table/ERD entity, class, decision, data store, cylinder, wireframe controls), drag-and-drop, connect any side, resize, rename (double-click/inspector), edge labels/dashed/arrows, undo/redo (Ctrl+Z/Y), grid & snap, zoom/pan/minimap, 9 project templates, clear, import JSON, export PNG / SVG / JSON. **Text mode**: Mermaid with 8 templates, strict security level, DOMPurify-sanitised SVG, export SVG/PNG/.mmd | No real-time multi-user editing; sequence diagrams are best drawn in Mermaid mode (the visual palette has no lifeline auto-layout) |
| Requirements Engineering (`/playground/requirements`) | Built-in editor | Project Scope, Stakeholder Analysis, Functional & Non-functional Requirements, User Stories (with acceptance criteria), MoSCoW board, Use Case Specification, Traceability matrix with test coverage and "Must without a test" warnings, Risk Assessment (likelihood × impact scoring), Test Case Builder (Pass/Fail/Blocked summary), SRS Builder (Markdown → preview, download .md or printable HTML). Auto IDs (FR-1, NFR-1, US-1, UC-1, R-1, TC-1). CSV export (formula-injection safe). Worked example from the "Student Appointment Booking" project | Not a substitute for a lecturer-approved SRS template if the course mandates one |
| API Playground (`/playground/api`) | Built-in editor | GET/POST/PUT/PATCH/DELETE, headers, JSON body, status/time/size, response headers, response checks (status, JSON path equals/exists, body/header contains, time) evaluated without `eval`; collections; **Practice REST API that runs inside the browser** (tasks CRUD, validation errors, 401 protected route); Postman v2.1 collection export with `pm.test` scripts | Real URLs are fetched directly from the browser — the target must allow CORS. StackVeya never proxies requests (prevents SSRF). Only `https://` or `http://localhost` |
| Database Playground (`/playground/sql`) | Built-in editor | Real PostgreSQL (PGlite/WebAssembly) per tab with sample data and 4 checked exercises; **new**: save queries to a project, export results as CSV, download .sql | Never connected to Supabase; data is temporary |
| Git Learning (`/playground/git`) | Built-in editor (simulator) | Simulated terminal: init, status, add, commit, log, diff, branch, switch/checkout (-b/-c), merge (fast-forward, three-way, **conflicts with markers**), merge --abort, branch -d; file commands; working folder / staging / commit views; commit graph; 6 missions | **Clearly labelled simulator**: no remotes (push/pull explain this), no real hashes, nothing runs on any computer |
| Documentation editor (`/playground/docs`) | Built-in editor | Markdown with split/write/preview, GitHub tables, 6 templates (README, API docs, user guide, test report, reflection, meeting notes), sanitised preview, export .md or printable HTML | — |
| Prompt Builder (`/playground/prompts`) | Built-in editor | Role / context / task / requirements / constraints / output / acceptance parts → assembled prompt; transparent rule-based 20-point checklist (the existing `prompt-coach` rubric); keep and compare versions | **Does not call any AI.** The learner copies the prompt into the tool they choose. The AI-reviewed prompt history stays on each project's Prompt page |
| Deployment Assistant (`/playground/deploy`) | Built-in editor | Checklist for the chosen hosts (Vercel/Netlify/GitHub Pages, Render/Railway, Supabase/Neon/Atlas) plus common release checks; environment-file checker that flags secrets in `NEXT_PUBLIC_`/`VITE_`/`REACT_APP_` variables, real-looking keys and passwords in URLs, localhost URLs; `.env.example` generator; live-URL evidence | **Does not deploy.** The pasted environment text is never saved or sent (verified by E2E) |
| StackBlitz starters (`/playground/stackblitz`) | Embedded workspace | Unchanged from the previous release | Starter files go to StackBlitz only when the learner opens them |
| Figma preview (`/playground/figma`) | Embedded preview | Unchanged: official view-only embed, link validation, save link as evidence | Editing happens in Figma |
| Code Lab (inside a project) | Built-in editor | Unchanged | — |

## 3. Diagram & Requirements Engineering feature report

**Diagram types** (visual palette and/or Mermaid): use case ✔, sequence ✔ (Mermaid; visual shapes available), ERD ✔, class ✔, activity ✔, DFD ✔, flowchart ✔, state ✔, sitemap ✔, user journey ✔ (Mermaid + journey palette), architecture ✔, component ✔, deployment ✔, context ✔, database schema ✔ (ERD tables), wireframes ✔.

**Editor features**: drag-and-drop ✔, connectable shapes ✔, editable labels ✔, shape libraries per type ✔, zoom/pan ✔, undo/redo ✔, grid/snap ✔, clear (confirm) ✔, templates ✔, preview (Mermaid) ✔, export PNG ✔ / SVG ✔ / JSON ✔, save & reopen ✔ (project + local draft), save as PBL evidence ✔ (milestone selection), visual and text editing ✔. Saved diagrams are validated on load (`sanitizeDiagram`: max 400 nodes / 800 edges, known fields only). Mermaid `%%{init}%%` directives are rejected and output is sanitised.

**RE builders**: all 11 requested ✔ (Stakeholder Analysis, Functional, Non-functional, User Stories, MoSCoW, Use Case Specification, Traceability, SRS Builder, Project Scope, Risk Assessment, Test Case Builder). Save / edit / export (SRS .md + HTML, per-section CSV, JSON) / attach to milestones ✔.

## 4. Security notes

* Code preview: opaque-origin sandbox (no `allow-same-origin`), per-run token on the console bridge, parent checks `event.source`. Inline `</script>` is escaped.
* No new API route executes anything; the only new route (`GET /api/artifacts/[id]`) reads through RLS and returns `no-store`.
* `workspace_artifacts` has RLS (owner CRUD, class-lecturer read), column grants (no ownership change), content limits (256 KB JSON object, 200 items per project) and a composite FK to the owner's project. 21 permission scenarios pass.
* CSP is unchanged (`frame-src` still only YouTube-nocookie, StackBlitz, embed.figma.com); srcdoc previews need no new origin.
* Markdown, Mermaid and SRS previews are sanitised with DOMPurify; links open with `noopener noreferrer`.
* CSV exports neutralise spreadsheet formulas.
* The client-bundle secret scan passes; a source test forbids service-role strings in client code (it caught and we fixed a placeholder in the Deployment Assistant).

## 5. Regression and functional test report (real runs, 20 December 2026)

| Command | Result |
|---|---|
| `npm ci` | 543 packages, lockfile unchanged |
| `npm run lint` | 0 errors, 0 warnings |
| `npm run typecheck` | pass |
| `npm test` (Vitest) | **139 passed** (11 files; 33 new in `tests/unit/workspace.test.ts`) |
| `npm run test:db` (PostgreSQL 16, local auth stub) | **88 passed, 0 failed** (21 new for `workspace_artifacts`) |
| `npm run build` | pass, 271 static pages; all 12 `/playground/*` routes are static |
| `npm run check:bundle` | no secrets in 231 client files |
| `npm run test:e2e` (production build, Chromium 1243) | **52 passed, 9 skipped, 0 failed** (61 tests). New specs: `workspace.spec.ts` (8), `navigation.spec.ts` (3), `a11y.spec.ts` (17 axe audits), plus updated `home`, `public`, `playground`, `responsive` (14 pages × 5 widths) |

Skipped, with reason: 8 classroom journeys need a disposable Supabase project's credentials (`E2E_SUPABASE_*`); 1 live StackBlitz test needs internet. Firefox/WebKit could not be installed in this environment.

## 6. Feature status

| Requirement | Status | Evidence / note |
|---|---|---|
| Audit and preserve existing features | PASS | All previous unit, DB and E2E tests still pass |
| Reduce text overload (stage pages, tool pages) | PASS | Tabs + disclosures; E2E checks tabs, keyboard, deep links, old anchors |
| Reduce text on other long pages (Learning Path overview, Software Engineering, Playground tool list) | PARTIAL | Not restructured in this release |
| Visual timelines / diagrams / checklists | PASS | Stage workflow, milestone timeline, hero showcase |
| Code editor + web preview | PASS | E2E: preview, console, errors, sandbox isolation, device size, ZIP |
| Database playground | PASS | Existing PGlite E2E + saved queries/CSV |
| API playground | PASS (practice API) / NOT VERIFIED (internet APIs) | Real-URL fetch depends on CORS; no internet in this sandbox |
| Diagram Studio | PASS | E2E: add shape, undo, SVG export, Mermaid render |
| UI/UX & wireframing | PASS | Wireframe palette/template; Figma preview unchanged |
| Requirements Engineering workspace | PASS | E2E: worked example, test cases, coverage, SRS download |
| Git learning | PASS (simulator) | Clearly labelled; E2E + unit tests incl. conflicts |
| Testing & debugging | PASS | Test Case Builder, console errors, API checks |
| Documentation editor | PASS | E2E: XSS payloads removed from preview |
| Deployment assistant | PASS | E2E: secret flagged, pasted text not persisted |
| Prompt builder | PASS | Local scoring only |
| Honest tool classification | PASS | Hub badges; E2E checks labels |
| Per-stage interactive features (section 9) | PASS | Each stage's Practice tab links to its tools (Stage 5 opens an ERD, Stage 7 an architecture diagram…) |
| Save to project / reopen / delete | PARTIAL | Database rules verified (88/88); the server action and UI were not exercised against a live Supabase project here |
| PBL workspace timeline, current task, shortcuts, saved work, feedback notices | PARTIAL | Built and type-checked; needs a signed-in check on a real Supabase project (pages require auth) |
| Global search | PASS | E2E desktop + phone |
| Continue Learning for signed-in students | PARTIAL | Logic uses existing `/api/my-projects`; signed-in path not verified live |
| About — Meet the Developers | PASS | E2E: order, names, course, university, mailto links, photos load, 3-col/stacked |
| Personal email addresses | NOT IMPLEMENTED (by choice) | Hidden until all three developers confirm; set `SHOW_PERSONAL_EMAILS = true` in `src/content/developers.ts` |
| Homepage hero (section 19) | PASS | E2E: copy, stats, CTAs, tabs + keyboard |
| Responsive 390–1440 | PASS | No horizontal overflow on 14 pages at 5 widths |
| Accessibility | PASS (automated) / NOT VERIFIED (manual screen reader) | axe-core: 0 serious/critical on 16 pages + open tabs/dialog |
| Lazy-load heavy editors | PASS | `next/dynamic` with `ssr:false`; homepage loads none |
| Cross-browser (Firefox, Safari) | BLOCKED | Browsers not installable here; run `npm run test:e2e:release` |
| Live embeds (StackBlitz, Figma, YouTube) | BLOCKED | Hosts unreachable from this sandbox |

## 7. Deploying to Vercel

1. Push the repository to GitHub (the archive excludes `node_modules`, `.next`, `.env*` and `.git`).
2. **Supabase** (back up first): check applied migrations with the query in `docs/SETUP_SUPABASE.md` §2B and apply only `supabase/migrations/0007_workspace_artifacts.sql` if 0001–0006 are already applied. Never rerun older migrations.
3. In Vercel → New Project → import the repository. Framework preset: Next.js. Build command `npm run build`, install command `npm ci`, Node.js 22.
4. Environment variables (Production and Preview), names as in `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `APP_URL`; optional `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_EVIDENCE_MAX_MB`, and server-only `OPENAI_API_KEY` / `OPENAI_MODEL` (never with `NEXT_PUBLIC_`). No new variables are needed for this release.
5. Deploy, then smoke-test: home hero, `/playground` and each tool page, sign in as a test student → create a project → open a milestone → *Work on this in StackVeya* → save → confirm it appears under *Saved work* and opens again; sign in as the class lecturer and confirm it opens read-only.
6. `public/developers/*.jpg` are served by Next.js image optimisation (built into Vercel).

## 8. Limitations and follow-ups

* Live Supabase verification of saving/reopening/deleting workspace items and of the new PBL workspace panels is still required (sections 5–6).
* Nay Paing Oo's photo (the 460 × 460 px source, person small in frame) crops to 264 × 330 px and looks softer than the others. A higher-resolution portrait can replace `public/developers/nay-paing-oo.jpg` (4:5) without code changes.
* Drafts are stored in the browser (`localStorage`). A lecturer opening a student's saved item loads it into their own browser draft for that tool.
* The visual Diagram Studio is single-user; there is no real-time collaboration.
* The API Playground cannot reach APIs that do not send CORS headers (by design: no server proxy).
* Learning Path overview and Software Engineering pages were not restructured.
