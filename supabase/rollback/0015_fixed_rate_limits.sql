-- UNDO 0015. Not run automatically. Callers choose their own limits again (from 0008).
-- The unused default permissions removed by 0015 are not given back.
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
