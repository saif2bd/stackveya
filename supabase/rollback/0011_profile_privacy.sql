-- UNDO 0011. Not run automatically. Admins can read every profile again.
drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));
