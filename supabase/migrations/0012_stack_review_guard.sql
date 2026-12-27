-- 0012 — Students cannot write the lecturer's review of their stack (forward-only).
-- A student save must leave every review field empty, as the app already does.
-- Lecturers still review through review_project_stack().
drop policy if exists "stack owner insert" on public.project_stacks;
create policy "stack owner insert" on public.project_stacks for insert to authenticated
  with check (user_id = (select auth.uid()) and status in ('draft','submitted')
    and reviewed_by is null and reviewed_at is null and lecturer_comment = '');
drop policy if exists "stack owner update" on public.project_stacks;
create policy "stack owner update" on public.project_stacks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and status in ('draft','submitted')
    and reviewed_by is null and reviewed_at is null and lecturer_comment = '');
