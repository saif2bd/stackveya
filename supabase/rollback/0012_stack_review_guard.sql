-- UNDO 0012. Not run automatically. Restores the policies from 0006.
drop policy if exists "stack owner insert" on public.project_stacks;
create policy "stack owner insert" on public.project_stacks for insert to authenticated
  with check (user_id = (select auth.uid()) and status in ('draft','submitted') and reviewed_by is null and lecturer_comment = '');
drop policy if exists "stack owner update" on public.project_stacks;
create policy "stack owner update" on public.project_stacks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and status in ('draft','submitted') and reviewed_by is null);
