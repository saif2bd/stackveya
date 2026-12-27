# Finish the StackVeya backend on Supabase

## Progress

- [ ] Phase 1 — Permissions (0010)
- [ ] Phase 2 — Connect Supabase and run migrations
- [ ] Phase 3 — Login and roles
- [ ] Phase 4 — Projects and milestones
- [ ] Phase 5 — Lessons and quizzes
- [ ] Phase 6 — Classes and assignments
- [ ] Phase 7 — File uploads
- [ ] Phase 8 — Videos
- [ ] Phase 9 — Admin
- [ ] Phase 10 — Security check

## Context

The backend code mostly exists, but the docs say it has never run on real Supabase. Eighteen tables from migration 0001 have no read permission (`GRANT`), so new Supabase projects will probably refuse them. There are also some bugs, such as deleting a class also deleting student work.

**Goal:** the current app working and tested on Supabase project `wyjejnohhznpzutdpnrm`, with no rebuild.

**Your decisions**
- Claude runs migrations with the Supabase plugin, not the CLI. Windows Smart App Control blocks the CLI on this computer.
- A class with student work cannot be deleted.
- A lecturer keeps submitted assignments after a student leaves.

**Still unknown:** whether that project is empty. Phase 2 checks this first, read-only. If it has any StackVeya tables, users or data, I stop and ask you.

## Rules for every phase

- Migrations 0001–0009 are never edited. The UI and folders stay the same; only wrong messages change.
- RLS stays on. No service-role key in the app. Passwords never go in chat or Git.
- I read the matching guide in `node_modules/next/dist/docs/` before changing Next.js code (AGENTS.md).
- Work stays on your current Git branch, `backend-setup`, with one commit per phase. No push.
- Before each database change I show you the project name and the exact SQL files, and wait for your "yes".
- I never reset, pause or delete your Supabase project.
- Each phase must pass its tests before the next one starts.

**Undo in general**
- App code: revert that phase's commit.
- Database: each new migration gets a matching undo script in `supabase/rollback/`, which is never run automatically. I run one only if you agree.

## New migrations

| File | Phase | Purpose |
|---|---|---|
| `0010_explicit_grants.sql` | 1 | Exact permissions for the 0001 tables |
| `0011_profile_privacy.sql` | 3 | Each user reads only their own profile |
| `0012_stack_review_guard.sql` | 4 | Students cannot write the lecturer's review |
| `0013_protect_submissions.sql` | 6 | Block deleting assignments that have submissions |
| `0014_evidence_cleanup.sql` | 7 | Let owners delete their files after a project is deleted |
| `0016_evidence_file_types.sql` | 7 | Added after live testing: evidence files need an allowed file name |
| `0015_fixed_rate_limits.sql` | 10 | Users cannot choose or reset their own limits; removes unused default permissions from two later tables |

## Phase 1 — Permissions (0010)

**Goal:** the app can use its tables on old and new Supabase projects, with only the permissions it needs.

For the 19 tables in 0001, 0010 first removes all permissions from `anon` and `authenticated`, then gives back only these. RLS still decides which rows are visible.

| Tables | Signed-in users | Visitors |
|---|---|---|
| `profiles` | read, insert, update | none |
| `user_roles`, `admin_audit_events` | read only | none |
| `projects` | read, delete, update (`name`, `website_type`, `status`, `repository_url`, `updated_at`) | none |
| `project_briefs` | read, insert | none |
| `lesson_progress` | read, insert, update | none |
| `learning_modules`, `lessons`, `quizzes` | read, insert, update, delete (RLS: admin only for writes) | read |
| `quiz_questions` | read safe columns only, never the answer or explanation; insert, update, delete (RLS: admin only) | read safe columns |
| `roadmap_steps`, `quiz_attempts`, `prompt_iterations`, `prompt_feedback`, `site_files`, `site_file_versions`, `deployment_checklists`, `deployment_records`, `ai_usage_events` | read only (writes use existing functions) | none |

It also stops visitors calling functions they don't need. `lesson_media_readable` stays open to them. Making `user_roles` and the audit log read-only closes the way to change roles without an audit record.

- **Files:** `supabase/migrations/0010_explicit_grants.sql`; `supabase/tests/00_local_auth_stub.sql` (optional mode without automatic grants); new `supabase/tests/0011_grants_scenarios.sql`; `scripts/test-db-policies.sh` (run both modes; also run the 0005 scenarios, rewritten to report PASS/FAIL).
- **Risks:** one missing permission breaks a page; one extra exposes data. The test compares every table with the list above.
- **Tests:** all database tests in both modes. Without 0010 the new mode must fail; with it, pass. Quiz answers must stay unreadable. Also run typecheck, lint, unit tests and build for a baseline.
- **Undo:** nothing is on Supabase yet, so revert the commit.
- **You:** install Node.js 22+ and PostgreSQL 16 for local tests. I give the `winget` commands. Then restart VS Code.

## Phase 2 — Connect Supabase and run migrations

**Goal:** 0001–0010 and the seed are on your project, and the app connects.

1. Read-only check with the Supabase plugin: project ID, migration history, and existing tables, users and buckets.
2. **If empty:** I show you the list (0001–0010, then the seed) and wait for your "yes". **If not empty:** stop, back up and make a separate plan. I will not guess which migrations were applied.
3. Apply the exact file contents with the plugin, one file at a time, in order. Stop at the first error.
4. Compare each stored migration with its file, then run the tests below.
5. Start the app and open `/api/health`.

- **Files:** no app files change. You fill in `.env.local`; I do not open it.
- **Risks:** wrong project (I check the project ID before applying anything); a migration stops halfway; Storage policies may behave differently from local tests.
- **Tests:** 39 tables, all with RLS on; 2 private buckets; 7 modules, 14 lessons and 7 quizzes; a visitor can read lessons but not projects.
- **Undo:** if the project was empty, delete it and create a new one. Otherwise use the backup.
- **You:**
  - Keep the Supabase plugin connected in Claude. No database password is needed.
  - Put the project URL, publishable key and `APP_URL=http://localhost:3000` in `.env.local`.

## Phase 3 — Login and roles

**Goal:** sign-up, login, logout, password reset and the three roles work.

- **Changes:** 0011 removes admin access to private profiles; admin pages already use `admin_list_users`. Login, sign-up and reset show a friendly message if Supabase is not configured. `APP_URL` may use `http` only for localhost, so the production build can be tested on your computer.
- **Files:** `0011_profile_privacy.sql`, `src/app/auth/actions.ts`, `src/app/auth/callback/route.ts`, database tests.
- **Risks:** wrong redirect URLs break email links. Supabase's built-in email is very limited and not meant for real users.
- **Tests:** all auth flows; onboarding saves; a student cannot open `/lecturer` or `/admin`; one user cannot read another's profile.
- **Undo:** revert the commit; run the 0011 undo script.
- **You:**
  - In Supabase Auth, set Site URL `http://localhost:3000`. Allow `/auth/callback` on both `http://localhost:3000` and `http://127.0.0.1:3000`, including the password-reset link.
  - Create 5 confirmed test accounts: 1 admin, 2 lecturers, 2 students.
  - Make the first admin with the SQL in `docs/SETUP_SUPABASE.md` section 5.
  - Click the real confirmation and reset emails.

## Phase 4 — Projects and milestones

**Goal:** projects, briefs, 19 milestones, stack, journal, Code Lab, saved studio work and portfolio all save correctly.

- **Changes:** 0012 tightens the student update rule on `project_stacks`, so the lecturer comment and review fields must be empty on a student save. `saveStack` already sends them empty, so it needs no change. Other code changes only if a live test fails.
- **Files:** `0012_stack_review_guard.sql`, database tests.
- **Risks:** too strict a rule could block normal stack saves.
- **Tests:** create, edit, archive and delete a project; save a milestone, Figma link, journal entry, prompt review, site file and portfolio; refresh and check. Student 2 cannot see any of it.
- **Undo:** run the 0012 undo script, which restores the old rule.
- **You:** try one project from start to finish.

## Phase 5 — Lessons and quizzes

**Goal:** lessons, quiz grading and stage progress save correctly.

- **Changes:** none expected. Stage quiz scores stay self-checks, because students can write their own progress. They must not be used as marks.
- **Files:** only `docs/SECURITY.md`, to state this clearly.
- **Risks:** someone treats self-check scores as real grades.
- **Tests:** complete a lesson; pass and fail a quiz; answers cannot be read through the API; fake `quiz_attempts` are refused; an unpublished lesson is hidden from students.
- **Undo:** revert the commit.
- **You:** check that the lesson text is right for your course.

## Phase 6 — Classes and assignments

**Goal:** the full lecturer and student journey works, and student work is never lost.

- **Changes:**
  - 0013 blocks deleting any assignment that has submissions, drafts included. This also blocks deleting its class.
  - `deleteClass` explains this and suggests closing the class.
  - The "leave class" messages say that submitted assignments stay visible to the lecturer.
  - The attempt number goes up once when returned work is edited, even if it is saved as a draft first.
  - The classroom browser test is updated to the current Figma page and wording.
- **Files:** `0013_protect_submissions.sql`, `src/app/lecturer/actions.ts`, `src/app/dashboard/actions.ts`, `src/app/dashboard/page.tsx`, `src/app/assignments/actions.ts`, `e2e/classroom.spec.ts`, database tests.
- **Risks:** deleting a lecturer's account in Supabase will also be blocked while their classes hold submissions. This is intended.
- **Tests:** `e2e/classroom.spec.ts` on Supabase; delete a class with and without submissions; return, draft, resubmit gives attempt 2; lecturer 2 and student 2 are refused.
- **Undo:** revert the commit; run the 0013 undo script.
- **You:** set the `E2E_*` test logins in your terminal, not in chat.

## Phase 7 — File uploads

**Goal:** private uploads and downloads work, and deleting a project removes its files.

- **Changes:** 0014 updates `evidence_object_access` so owners can delete their own milestone files after the project is gone, and makes its ID check stricter. `deleteProject` lists the files, deletes the project, then removes the files.
- **Files:** `0014_evidence_cleanup.sql`, `src/app/projects/actions.ts`, database tests. `src/app/evidence/actions.ts` only if a live test fails.
- **Risks:** this function protects every evidence file, so all its existing tests must still pass. If file removal fails, a private file may stay in storage.
- **Tests:** PDF accepted; `.exe`, fake PDF and oversized files refused; the lecturer can download submitted work; student 2 and lecturer 2 get 404; a download link stops working after 60 seconds; no files remain after deleting a project.
- **Undo:** revert the commit; the 0014 undo script restores the old function. Deleted files cannot be recovered.
- **You:** upload and download one real file. Keep the bucket private.

## Phase 8 — Videos

**Goal:** the 26 lessons stream from Supabase, with resume and completion.

- **Changes:** none expected. Use the existing `npm run videos:upload`. Upload one lesson, test it, then upload the rest as drafts.
- **Files:** none, unless a live test fails.
- **Risks:** about 124 MB of storage, plus download traffic that counts towards your plan. A determined student can still fake completion, so it is not a mark.
- **Tests:** visitors can watch published lessons only; seeking, captions, resume and completion work; drafts stay hidden; running the upload again makes no duplicates.
- **Undo:** archive the lessons in Admin, then delete them. The originals stay in `media/lessons/`.
- **You:** run the upload and type the admin password in your terminal. Watch the videos before publishing, because publishing records that you reviewed them.

## Phase 9 — Admin

**Goal:** every admin page works and every role change is logged.

- **Changes:** the existing question form can also edit a question (`saveQuestion` already supports this). The admin must enter the correct answer again, because answers stay hidden. The health check also covers the tables from 0007–0009 and the `lesson-media` bucket.
- **Files:** `src/app/admin/page.tsx`, `src/app/api/health/route.ts`.
- **Risks:** deleting a module also deletes student progress for it. Test only with a temporary module.
- **Tests:** add, edit, publish and delete test content; grant and remove a role and see it in the audit log; direct role changes through the API are refused; `/api/health?deep=1` is all `ok`.
- **Undo:** revert the commit. Deleted content needs a backup or the seed.
- **You:** test as admin and decide who the real admins are.

## Phase 10 — Security check

**Goal:** prove users cannot reach each other's data, and update the docs.

- **Changes:** 0015 fixes the limits inside `consume_rate_limit` for its three real actions (`workspace_save`, `saved_resources`, `video_progress`) and refuses others. App calls stay the same.
- **Files:** `0015_fixed_rate_limits.sql`, `supabase/tests/0009_premium_scenarios.sql` (it uses made-up action names), `docs/SECURITY.md`, `docs/DATABASE.md`, `docs/DEPLOYMENT.md`, `docs/FRESH_DEPLOYMENT.md`, `docs/SUPABASE_E2E_REPORT.md`.
- **Risks:** passing tests lowers risk but is not a professional security audit.
- **Tests:**
  - Call the Supabase API directly as a visitor, both students, both lecturers and the admin; try to read and write other users' data.
  - Run the Supabase Security Advisor and fix or explain each warning.
  - Run lint, typecheck, unit, database, build, `check:bundle` and browser tests.
  - Record PASS or FAIL for all 22 live journeys.
- **Undo:** revert the commit; run the 0015 undo script.
- **You:** review the Advisor results. Before real students join, set up custom SMTP, turn on email confirmation, choose a backup plan and set the live website URL.

## Final check

The backend is finished when:
1. All local tests pass, with and without automatic grants.
2. The migration history on Supabase lists 0001–0016 by name. Its version numbers are timestamps, so compare names, not numbers.
3. All 22 live journeys are recorded as PASS.
4. No user can read or change another user's private data through the API.

**Not included:** putting the site online, and live OpenAI tests, which cost money and need your key. The app's non-AI options keep working without one.
