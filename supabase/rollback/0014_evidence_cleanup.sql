-- UNDO 0014. Not run automatically. Restores the function from 0006.
create or replace function public.evidence_object_access(p_name text, p_action text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(p_name, '/');
  v_kind text; v_parent uuid; v_owner uuid; v_uid uuid := auth.uid();
begin
  if v_uid is null or p_name !~ '^(a|m)/[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$' then return false; end if;
  v_kind := parts[1]; v_parent := parts[2]::uuid; v_owner := parts[3]::uuid;
  if p_action in ('insert','delete') then
    if v_owner <> v_uid then return false; end if;
    if v_kind = 'a' then
      return public.can_submit_assignment(v_parent) and exists (
        select 1 from public.assignment_submissions s where s.assignment_id = v_parent and s.student_id = v_uid and s.status in ('draft','returned'));
    else
      return exists (select 1 from public.projects p where p.id = v_parent and p.user_id = v_uid);
    end if;
  elsif p_action = 'select' then
    if v_owner = v_uid then return true; end if;
    if v_kind = 'a' then
      return public.is_assignment_lecturer(v_parent) and exists (
        select 1 from public.assignment_submissions s where s.assignment_id = v_parent and s.student_id = v_owner and s.status <> 'draft');
    else
      return public.is_lecturer_of(v_owner);
    end if;
  end if;
  return false;
end;
$$;
