-- 0011 — Profiles are private to their owner (forward-only).
-- 0001 let admins read every profile directly. Admin pages use admin_list_users()
-- instead, which is role-checked and returns only what the user directory needs.
drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
