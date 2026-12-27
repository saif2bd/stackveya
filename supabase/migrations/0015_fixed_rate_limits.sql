-- 0015 — Rate limits are decided by the database, not the caller (forward-only).
-- p_max and p_window_seconds stay in the signature so existing calls keep working, but
-- they are ignored: a user could raise the limit, or pass a 1-second window to erase history.
create or replace function public.consume_rate_limit(p_action text, p_max integer, p_window_seconds integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid(); v_count integer; v_max integer;
  v_window constant interval := interval '60 seconds';
begin
  if v_user is null then raise exception 'Not signed in'; end if;
  v_max := case p_action when 'workspace_save' then 30 when 'saved_resources' then 60 when 'video_progress' then 40 end;
  if v_max is null then raise exception 'Invalid rate limit'; end if;
  delete from public.rate_limit_events where user_id = v_user and action = p_action and created_at < now() - v_window;
  select count(*) into v_count from public.rate_limit_events where user_id = v_user and action = p_action;
  if v_count >= v_max then
    raise exception 'Too many requests. Please wait a moment and try again.' using errcode = 'P0429';
  end if;
  insert into public.rate_limit_events (user_id, action) values (v_user, p_action);
end;
$$;

-- Two later tables kept unused default permissions (such as TRUNCATE). Keep only what the app uses.
revoke all on public.site_templates, public.project_reflections from public, anon, authenticated;
grant select, insert, update, delete on public.site_templates to authenticated;
grant select on public.site_templates to anon;
grant select on public.project_reflections to authenticated;
