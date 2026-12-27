-- Undo 0016: restore the 0006 policies. Never run automatically.
drop policy if exists "pbl evidence insert" on storage.objects;
create policy "pbl evidence insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'pbl-evidence' and public.evidence_object_access(name, 'insert'));
drop policy if exists "evidence owner insert" on public.evidence_files;
create policy "evidence owner insert" on public.evidence_files for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.evidence_object_access(storage_path, 'insert')
    and (submission_id is null or exists (select 1 from public.assignment_submissions s where s.id = submission_id and s.student_id = (select auth.uid())
         and storage_path like 'a/' || s.assignment_id::text || '/%'))
    and (project_id is null or storage_path like 'm/' || project_id::text || '/%'));
