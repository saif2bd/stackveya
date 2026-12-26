-- 0008 — Premium platform release (forward-only, additive).
-- * Two new Developer Workspace tools for saved work: Testing Studio ('testing') and UI/UX Studio ('uiux').
-- * Saved resources (bookmarks) for students.
-- * Database-backed rate limiting for write-heavy actions.
-- * Admin user directory and role administration with audit events.
-- * Class learning analytics for lecturers.
-- No existing row is deleted or rewritten.

------------------------------------------------------------------------------
-- 1. New workspace tools
------------------------------------------------------------------------------
alter table public.workspace_artifacts drop constraint if exists workspace_artifacts_tool_check;
alter table public.workspace_artifacts add constraint workspace_artifacts_tool_check
  check (tool in ('code','diagram','requirements','api','docs','git','prompt','deploy','sql','testing','uiux'));

------------------------------------------------------------------------------
-- 2. Saved resources (bookmarks)
------------------------------------------------------------------------------
create table if not exists public.saved_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  resource_type text not null check (resource_type in ('stage','tool','video','project','workspace')),
  resource_slug text not null check (resource_slug ~ '^[a-z0-9][a-z0-9-]{0,80}$'),
  created_at timestamptz not null default now(),
  unique (user_id, resource_type, resource_slug)
);
create index if not exists saved_resources_user_idx on public.saved_resources (user_id, created_at desc);
alter table public.saved_resources enable row level security;
drop policy if exists "saved resources owner read" on public.saved_resources;
drop policy if exists "saved resources owner insert" on public.saved_resources;
drop policy if exists "saved resources owner delete" on public.saved_resources;
create policy "saved resources owner read" on public.saved_resources for select to authenticated using (user_id = (select auth.uid()));
create policy "saved resources owner insert" on public.saved_resources for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved resources owner delete" on public.saved_resources for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.saved_resources from public, anon, authenticated;
grant select, delete on public.saved_resources to authenticated;
grant insert (resource_type, resource_slug) on public.saved_resources to authenticated;

create or replace function public.saved_resources_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.saved_resources where user_id = new.user_id) >= 300 then
    raise exception 'You can save up to 300 resources. Remove some first.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists saved_resources_limit on public.saved_resources;
create trigger saved_resources_limit before insert on public.saved_resources for each row execute function public.saved_resources_limit();

------------------------------------------------------------------------------
-- 3. Rate limiting (sliding window per user and action)
------------------------------------------------------------------------------
create table if not exists public.rate_limit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action ~ '^[a-z][a-z0-9_]{1,40}$'),
  created_at timestamptz not null default now()
);
create index if not exists rate_limit_events_lookup on public.rate_limit_events (user_id, action, created_at desc);
alter table public.rate_limit_events enable row level security;  -- no policies: only the function below touches it
revoke all on public.rate_limit_events from public, anon, authenticated;

create or replace function public.consume_rate_limit(p_action text, p_max integer, p_window_seconds integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_count integer;
begin
  if v_user is null then raise exception 'Not signed in'; end if;
  if p_action !~ '^[a-z][a-z0-9_]{1,40}$' or p_max not between 1 and 1000 or p_window_seconds not between 1 and 86400 then
    raise exception 'Invalid rate limit';
  end if;
  delete from public.rate_limit_events where user_id = v_user and action = p_action and created_at < now() - make_interval(secs => p_window_seconds);
  select count(*) into v_count from public.rate_limit_events where user_id = v_user and action = p_action;
  if v_count >= p_max then
    raise exception 'Too many requests. Please wait a moment and try again.' using errcode = 'P0429';
  end if;
  insert into public.rate_limit_events (user_id, action) values (v_user, p_action);
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

------------------------------------------------------------------------------
-- 4. Administration: user directory and roles (admins only, every change audited)
------------------------------------------------------------------------------
create or replace function public.admin_list_users(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns table (user_id uuid, email text, display_name text, roles text[], created_at timestamptz, last_sign_in_at timestamptz, project_count integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  return query
    select u.id, u.email::text, p.display_name,
      coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}')::text[],
      u.created_at, u.last_sign_in_at,
      (select count(*)::integer from public.projects pr where pr.user_id = u.id)
    from auth.users u left join public.profiles p on p.id = u.id
    where coalesce(p_search, '') = '' or u.email ilike '%' || p_search || '%' or p.display_name ilike '%' || p_search || '%'
    order by u.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0);
end;
$$;
revoke all on function public.admin_list_users(text, integer, integer) from public;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;

create or replace function public.admin_set_role(p_user uuid, p_role text, p_grant boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  if p_role not in ('lecturer', 'admin') then raise exception 'Unknown role'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'No such user'; end if;
  if p_role = 'admin' and not p_grant and p_user = auth.uid() then raise exception 'You cannot remove your own admin role'; end if;
  if p_grant then
    insert into public.user_roles (user_id, role) values (p_user, p_role) on conflict do nothing;
  else
    delete from public.user_roles where user_id = p_user and role = p_role;
  end if;
  insert into public.admin_audit_events (actor_user_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), (case when p_grant then 'GRANT_' else 'REVOKE_' end) || upper(p_role), 'user_roles', p_user, jsonb_build_object('role', p_role));
  return case when p_grant then 'granted' else 'revoked' end;
end;
$$;
revoke all on function public.admin_set_role(uuid, text, boolean) from public;
grant execute on function public.admin_set_role(uuid, text, boolean) to authenticated;

create index if not exists admin_audit_events_created_idx on public.admin_audit_events (created_at desc);

------------------------------------------------------------------------------
-- 5. Class analytics for lecturers (only members of the lecturer's own class)
------------------------------------------------------------------------------
create or replace function public.cohort_analytics(p_cohort uuid)
returns table (user_id uuid, display_name text, email text, joined_at timestamptz,
  stages_completed integer, quizzes_taken integer, milestones_completed integer, milestones_in_progress integer,
  submissions_submitted integer, submissions_returned integer, submissions_accepted integer, saved_items integer, last_activity timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_cohort_lecturer(p_cohort) then raise exception 'Not authorized'; end if;
  return query
    select m.user_id, p.display_name, u.email::text, m.joined_at,
      (select count(*)::integer from public.stage_progress s where s.user_id = m.user_id and s.completed_at is not null),
      (select count(*)::integer from public.stage_progress s where s.user_id = m.user_id and s.quiz_attempted_at is not null),
      (select count(*)::integer from public.pbl_milestones pm where pm.user_id = m.user_id and pm.status = 'completed'),
      (select count(*)::integer from public.pbl_milestones pm where pm.user_id = m.user_id and pm.status = 'in_progress'),
      (select count(*)::integer from public.assignment_submissions sub join public.assignments a on a.id = sub.assignment_id
        where sub.student_id = m.user_id and a.cohort_id = p_cohort and sub.status in ('submitted','returned','accepted')),
      (select count(*)::integer from public.assignment_submissions sub join public.assignments a on a.id = sub.assignment_id
        where sub.student_id = m.user_id and a.cohort_id = p_cohort and sub.status = 'returned'),
      (select count(*)::integer from public.assignment_submissions sub join public.assignments a on a.id = sub.assignment_id
        where sub.student_id = m.user_id and a.cohort_id = p_cohort and sub.status = 'accepted'),
      (select count(*)::integer from public.workspace_artifacts w where w.user_id = m.user_id),
      greatest(
        (select max(s.updated_at) from public.stage_progress s where s.user_id = m.user_id),
        (select max(pm.updated_at) from public.pbl_milestones pm where pm.user_id = m.user_id),
        (select max(w.updated_at) from public.workspace_artifacts w where w.user_id = m.user_id))
    from public.cohort_members m
    join auth.users u on u.id = m.user_id
    left join public.profiles p on p.id = m.user_id
    where m.cohort_id = p_cohort
    order by coalesce(p.display_name, u.email::text);
end;
$$;
revoke all on function public.cohort_analytics(uuid) from public;
grant execute on function public.cohort_analytics(uuid) to authenticated;
