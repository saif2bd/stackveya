-- UNDO 0013. Not run automatically. Deleting a class deletes its submissions again.
alter table public.assignment_submissions
  drop constraint assignment_submissions_assignment_id_fkey,
  add constraint assignment_submissions_assignment_id_fkey
    foreign key (assignment_id) references public.assignments(id) on delete cascade;
