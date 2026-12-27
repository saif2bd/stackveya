-- 0016 — Evidence files must have an allowed file name (forward-only).
-- The app and the bucket already refuse other types, but a student calling the API directly
-- could store "file.exe" labelled as a PDF. The name must now end in an allowed extension,
-- and the name shown to the lecturer must have the same extension as the stored file.
-- Same policies as 0006 with only these checks added.
drop policy if exists "pbl evidence insert" on storage.objects;
create policy "pbl evidence insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'pbl-evidence' and public.evidence_object_access(name, 'insert')
    and name ~* '\.(pdf|png|jpg|jpeg|docx|xlsx|pptx|zip|txt|md|csv)$');
drop policy if exists "evidence owner insert" on public.evidence_files;
create policy "evidence owner insert" on public.evidence_files for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.evidence_object_access(storage_path, 'insert')
    and (submission_id is null or exists (select 1 from public.assignment_submissions s where s.id = submission_id and s.student_id = (select auth.uid())
         and storage_path like 'a/' || s.assignment_id::text || '/%'))
    and (project_id is null or storage_path like 'm/' || project_id::text || '/%')
    and storage_path ~* '\.(pdf|png|jpg|jpeg|docx|xlsx|pptx|zip|txt|md|csv)$'
    and lower(substring(original_name from '\.([A-Za-z0-9]+)$')) = lower(substring(storage_path from '\.([A-Za-z0-9]+)$')));
