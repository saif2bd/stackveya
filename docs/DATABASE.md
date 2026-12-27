# Database design

`0001_initial_schema.sql` creates 19 tables covering user profiles, trusted roles, projects, brief versions, roadmap steps, modules and lessons, lesson progress, quizzes and attempts, prompts and feedback, generated files and versions, deployment records, AI usage and admin audit events.

`0002_learning_workflows.sql` adds a 20th table (`site_templates`), composite ownership foreign keys, safe project and roadmap RPC functions, privileged quiz grading and aggregate admin counts. It also restricts direct access to quiz answer keys and blocks forged quiz-attempt writes.

`0003_ai_codelab.sql` adds `generation_source` and revision `source` metadata, revokes client-direct writes to prompt/file/usage tables, and defines five authenticated SECURITY DEFINER RPCs:

- `record_prompt_review` — locks the owned project, increments prompt version and saves score/feedback atomically.
- `write_site_files` — writes or explicitly replaces HTML/CSS files and appends both revision records atomically.
- `save_site_file` — appends a new manual revision while updating the current file content.
- `reserve_ai_request` — locks the profile row, verifies the owned project, caps reservations at 10 per rolling 24 hours, and inserts the reserved event.
- `finish_ai_request` — finalizes a reserved event with safe, bounded usage metadata.

`0004_launch_portfolio.sql` adds a 21st table, `project_reflections`, with an ownership-enforced composite foreign key and private read policy. It creates an index for deployment history and revokes direct client mutations on `deployment_checklists`, `deployment_records` and `project_reflections`. Three authenticated SECURITY DEFINER functions verify project ownership and transactional writes:

- `upsert_launch_checklist` — save one allowlisted test/deployment checklist item and optional note.
- `record_launch_deployment` — save a self-reported HTTPS URL and the hosting provider as an append-only deployment record.
- `save_project_reflection` — upsert six validated reflection fields, one record per owned project.

All learner-owned rows have `user_id` and RLS ownership checks. Related rows cannot reference a project, prompt iteration or site file owned by another learner. Anonymous visitors can read only published curriculum/template content; curriculum writes require a trusted admin. Admin roles cannot be changed through client profile updates.

Apply `0001` to `0016` in order (see `docs/SETUP_SUPABASE.md` for fresh vs existing databases), then the idempotent `supabase/seed/seed.sql` file. Do not rerun migrations blindly on a populated database. No live database migration or RLS test has been run in this environment. See `SETUP_SUPABASE.md`.


## 0005 — learning platform

`stage_progress`, `pbl_milestones`, `ai_journal_entries`, `cohorts`, `cohort_members`, `milestone_feedback`; `projects.repository_url`; `lecturer` role; helper functions `is_cohort_lecturer`, `is_cohort_member`, `is_lecturer_of`, `join_cohort`, `cohort_roster`, `admin_set_lecturer`. Lecturers get read-only access to a student's work only after the student joins their class.

## 0006 — classroom workflows

| Table / object | Purpose | Who can write | Who can read |
|---|---|---|---|
| `profiles` (+ `website_type`, `website_problem`, `website_features`) | Onboarding answers | Owner | Owner |
| `pbl_milestones` key check | Adds `flows`, `repository`, `api_testing` (19 keys) | — | — |
| `project_stacks` | Technology-stack decision | Owner (draft/submitted only); lecturer via `review_project_stack()` | Owner, class lecturer |
| `assignments` | Lecturer activities linked to a stage/milestone | Owning lecturer of the class | Owning lecturer; targeted class members when published/closed |
| `assignment_targets` | "Selected students" audience | Owning lecturer (members only) | Lecturer; the targeted student |
| `assignment_submissions` | Student work: text, links, status, attempt | Student (column grants: content/status only, while draft/returned and the assignment is published); lecturer via `review_submission()` for feedback/grade/status | Student; owning lecturer (never drafts) |
| `evidence_files` | Metadata for uploaded files | Owner, while the submission is editable / on own project | Owner; owning lecturer (submitted work) or class lecturer (milestone files) |
| `storage.objects` in bucket `pbl-evidence` | The files (private bucket, 25 MB hard cap, allowed MIME list) | Policies via `evidence_object_access()`; no UPDATE policy (no overwrite) | Same as `evidence_files`; downloads via 60-second signed URLs |
| `video_reports` | Broken/outdated video reports | Signed-in reporter | Reporter; admins (resolve) |
| `video_lesson_progress` | Learner-declared lesson completion | Owner | Owner |

Admin and lecturer permissions are deliberately separate: the admin role alone grants no access to assignments, submissions or evidence. All new tables have Supabase's default grants revoked before precise grants are applied.


## 0007 — Developer Workspace saved work

`workspace_artifacts(id, user_id, project_id, milestone_key, tool, kind, title, content jsonb, created_at, updated_at)`

| Rule | How it is enforced |
|---|---|
| Owner only can create, read, update, delete | RLS policies `auth.uid() = user_id`; composite FK `(project_id, user_id) → projects(id, user_id)` so items can only attach to the owner's own project |
| Class lecturer can read, never write | `is_lecturer_of(user_id)` select policy |
| No ownership change, no chosen ids | Column grants: insert (user_id, project_id, milestone_key, tool, kind, title, content); update (milestone_key, title, content, updated_at) only |
| Valid data only | Checks: tool enum (code, diagram, requirements, api, docs, git, prompt, deploy, sql), kind pattern, the 19 milestone keys, title 1–120 chars, `content` must be a JSON object ≤ 256 KB |
| Bounded storage | Trigger `workspace_artifacts_limit()` rejects the 201st item in one project |

Nothing in 0007 alters existing tables. The application treats a missing table as "saved work unavailable" and keeps working.

## 0008 — premium platform

| Object | Purpose | Access |
|---|---|---|
| `workspace_artifacts.tool` check | adds `testing` (Testing Studio) and `uiux` (UI/UX Studio) | unchanged RLS |
| `saved_resources` | student bookmarks of stages, tools, videos, project ideas and studios; unique per user; max 300 | owner select/insert/delete; insert grants only (resource_type, resource_slug), `user_id` defaults to `auth.uid()` |
| `rate_limit_events` + `consume_rate_limit(action, max, window)` | sliding-window limits (workspace saves 30/min, bookmarks 60/min) | table has RLS and no grants; only the function writes |
| `admin_list_users(search, limit, offset)` | user directory with roles, sign-in date and project count | admins only |
| `admin_set_role(user, role, grant)` | grant/revoke `lecturer` or `admin`; cannot remove own admin; writes `admin_audit_events` | admins only |
| `cohort_analytics(cohort)` | per-student stages, milestones, submissions, saved work and last activity | the class's own lecturer only |

## 0009 — StackVeya Original video lessons

* `lesson_videos` — one row per original lesson (`kind` = `stage` for the ten stage lessons, `lesson` for originals that replace one of the sixteen existing lessons via `replaces_lesson_slug`). Holds title, stage, description, objectives, chapters, summary, code examples (with their real executed output), exercise, studio link (must start with `/playground`), transcript, WebVTT captions, duration, media paths in the private `lesson-media` bucket, narration type, `ai_generated` label, renderer QA checks and status (`draft` / `published` / `archived`).
* Publish gate (CHECK constraint + trigger): a lesson can be published only with an uploaded video and thumbnail that exist in Storage, valid captions, a transcript, a duration, passing QA (`qa_passed` is always recomputed from the checks) and an admin review (`reviewed_by`, `reviewed_at`). Only one published original may replace a given lesson. Published lessons cannot be deleted (archive first); media of published lessons cannot be deleted.
* RLS: everyone (including visitors) reads published rows only; admins read and manage all. Every insert, update, publish, media replacement and delete writes an `admin_audit_events` row.
* `lesson_video_progress` — per student and lesson: `position_seconds` (resume), `furthest_seconds`, `completed_at`. Not directly writable: `record_lesson_video_progress(video, position)` (rate limited) clamps the position, only lets `furthest` grow at real playback speed, completes at 90 % and mirrors completion into `video_lesson_progress` so dashboards count it.
* Storage bucket `lesson-media` (private, 50 MB, MP4/JPEG/PNG/WebP): admins upload; anyone may read media belonging to a published lesson (the site hands out 6-hour signed URLs); draft media stays private. No UPDATE policy: replacing media uploads a new versioned folder.

## 0010 to 0016 — permissions and hardening

| Migration | Change |
|---|---|
| `0010_explicit_grants` | Exact grants for the 19 tables from 0001. New Supabase projects grant nothing automatically. `user_roles` and `admin_audit_events` are read-only through the API. |
| `0011_profile_privacy` | A profile is readable only by its owner. Admin pages use `admin_list_users()`. |
| `0012_stack_review_guard` | A student save must leave the lecturer's comment, reviewer and review date empty. |
| `0013_protect_submissions` | `assignment_submissions.assignment_id` is `on delete restrict`: an assignment with submissions, its class and its lecturer's account cannot be deleted. |
| `0014_evidence_cleanup` | `evidence_object_access()` lets an owner delete their milestone files after the project is gone, and requires real UUIDs in the path. |
| `0015_fixed_rate_limits` | `consume_rate_limit()` ignores the caller's numbers: `workspace_save` 30, `saved_resources` 60 and `video_progress` 40 per minute; other actions are refused. Removes unused default permissions from `site_templates` and `project_reflections`. |
| `0016_evidence_file_types` | Stored and shown file names must end in the same allowed extension, so a program cannot be attached as a "PDF" by calling the API directly. |

Undo scripts for 0011–0016 are in `supabase/rollback/`. They are never run automatically.
