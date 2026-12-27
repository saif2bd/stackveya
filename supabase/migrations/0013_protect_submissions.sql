-- 0013 — Student work is never deleted with a class or assignment (forward-only).
-- Deleting an assignment that has any submission (drafts included) is now refused.
-- Deleting its class, or its lecturer's account, is refused for the same reason.
-- Deleting a student's own account still removes that student's submissions.
alter table public.assignment_submissions
  drop constraint assignment_submissions_assignment_id_fkey,
  add constraint assignment_submissions_assignment_id_fkey
    foreign key (assignment_id) references public.assignments(id) on delete restrict;
