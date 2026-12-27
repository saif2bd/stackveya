-- 0010 — Explicit permissions for the tables created in 0001 (forward-only).
-- New Supabase projects no longer grant table access automatically, so the app could not
-- read these tables. Older projects granted far too much. Both now end up the same.
-- * Changes permissions only: no table, row or RLS policy is changed.
-- * RLS still decides WHICH ROWS a user can reach. Grants only decide which actions exist.
-- * Tables marked "read only" are written by the existing SECURITY DEFINER functions.

------------------------------------------------------------------------------
-- 1. Start from nothing (this also clears old column-level grants)
------------------------------------------------------------------------------
revoke all on
  public.profiles, public.user_roles, public.projects, public.project_briefs, public.roadmap_steps,
  public.learning_modules, public.lessons, public.lesson_progress, public.quizzes, public.quiz_questions,
  public.quiz_attempts, public.prompt_iterations, public.prompt_feedback, public.site_files,
  public.site_file_versions, public.deployment_checklists, public.deployment_records,
  public.ai_usage_events, public.admin_audit_events
from public, anon, authenticated;

------------------------------------------------------------------------------
-- 2. Signed-in users
------------------------------------------------------------------------------
-- Read only. Role changes go through admin_set_role / admin_set_lecturer, which are audited.
grant select on
  public.user_roles, public.admin_audit_events, public.roadmap_steps, public.quiz_attempts,
  public.prompt_iterations, public.prompt_feedback, public.site_files, public.site_file_versions,
  public.deployment_checklists, public.deployment_records, public.ai_usage_events
to authenticated;

grant select, insert, update on public.profiles, public.lesson_progress to authenticated;
grant select, insert on public.project_briefs to authenticated;

-- Projects are created by create_learner_project().
grant select, delete on public.projects to authenticated;
grant update (name, website_type, status, repository_url, updated_at) on public.projects to authenticated;

-- Curriculum: RLS allows writes for admins only.
grant select, insert, update, delete on public.learning_modules, public.lessons, public.quizzes to authenticated;
grant insert, update, delete on public.quiz_questions to authenticated;

------------------------------------------------------------------------------
-- 3. Published curriculum for visitors, and safe question columns for everyone
--    (correct_option and explanation are never readable)
------------------------------------------------------------------------------
grant select on public.learning_modules, public.lessons, public.quizzes to anon;
grant select (id, quiz_id, question, options, position) on public.quiz_questions to anon, authenticated;

------------------------------------------------------------------------------
-- 4. Visitors may not call the app's privileged functions, except the check that
--    lets them watch published lesson videos. Triggers keep working without EXECUTE.
------------------------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prosecdef
      and p.proowner = (select r.oid from pg_catalog.pg_roles r where r.rolname = current_user)
      and p.proname <> 'lesson_media_readable'
  loop
    execute format('revoke execute on function %s from public, anon', f);
  end loop;
end $$;
