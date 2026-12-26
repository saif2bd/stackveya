-- 0007: Saved work from the Developer Workspace tools (code, diagrams, requirements, API requests,
-- documentation, Git practice, prompts, deployment checklist, SQL).
-- Forward-only and additive: creates one new table; no existing table or row is changed.
-- Apply ONCE, after 0001–0006 (see docs/SETUP_SUPABASE.md and docs/FRESH_DEPLOYMENT.md).

create table if not exists public.workspace_artifacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  milestone_key text not null check (milestone_key in (
    'idea','objectives','users','requirements','stories','flows','wireframes','stack','environment','repository',
    'frontend','database','backend','api','integration','api_testing','testing','deployment','documentation')),
  tool text not null check (tool in ('code','diagram','requirements','api','docs','git','prompt','deploy','sql')),
  kind text not null check (kind ~ '^[a-z0-9-]{1,40}$'),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  -- Structured JSON written by StackVeya's editors. Never rendered as HTML without sanitising.
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 262144),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Ownership: the artifact's project must belong to the same user (same pattern as pbl_milestones).
  constraint workspace_artifacts_project_owner_fk foreign key (project_id, user_id)
    references public.projects (id, user_id) on delete cascade
);

create index if not exists workspace_artifacts_user_idx on public.workspace_artifacts(user_id);
create index if not exists workspace_artifacts_project_idx on public.workspace_artifacts(project_id, milestone_key);

alter table public.workspace_artifacts enable row level security;

create policy "artifacts owner read" on public.workspace_artifacts for select to authenticated
  using (user_id = (select auth.uid()));
create policy "artifacts owner insert" on public.workspace_artifacts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "artifacts owner update" on public.workspace_artifacts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "artifacts owner delete" on public.workspace_artifacts for delete to authenticated
  using (user_id = (select auth.uid()));
-- Lecturers: read-only, only for students in one of their classes.
create policy "artifacts lecturer read" on public.workspace_artifacts for select to authenticated
  using (public.is_lecturer_of(user_id));

-- Supabase grants ALL on new tables by default: revoke first, then grant exactly what the app uses.
revoke all on public.workspace_artifacts from public, anon, authenticated;
grant select, delete on public.workspace_artifacts to authenticated;
grant insert (user_id, project_id, milestone_key, tool, kind, title, content) on public.workspace_artifacts to authenticated;
grant update (milestone_key, title, content, updated_at) on public.workspace_artifacts to authenticated;

-- At most 200 saved items per project, enforced in the database as well as in the app.
create or replace function public.workspace_artifacts_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.workspace_artifacts where project_id = new.project_id) >= 200 then
    raise exception 'This project already has 200 saved workspace items. Delete some first.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.workspace_artifacts_limit() from public, anon, authenticated;
drop trigger if exists workspace_artifacts_limit on public.workspace_artifacts;
create trigger workspace_artifacts_limit before insert on public.workspace_artifacts
  for each row execute function public.workspace_artifacts_limit();
