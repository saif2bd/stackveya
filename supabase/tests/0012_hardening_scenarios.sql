-- LOCAL TEST ONLY: migrations 0011-0015 (profile privacy, stack review, protected submissions,
-- file cleanup, fixed rate limits). Run by scripts/test-db-policies.sh.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('d0000000-0000-0000-0000-000000000001','h-admin@uni.edu','{"display_name":"H Admin"}'),
 ('d0000000-0000-0000-0000-000000000002','h-lect@uni.edu','{"display_name":"H Lecturer"}'),
 ('d0000000-0000-0000-0000-000000000003','h-s1@uni.edu','{"display_name":"H One"}'),
 ('d0000000-0000-0000-0000-000000000004','h-s2@uni.edu','{"display_name":"H Two"}');
insert into public.user_roles values ('d0000000-0000-0000-0000-000000000001','admin'),('d0000000-0000-0000-0000-000000000002','lecturer');
insert into public.cohorts(id,lecturer_id,name) values ('dc000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000002','H Class'),('dc000000-0000-0000-0000-000000000002','d0000000-0000-0000-0000-000000000002','H Empty');
insert into public.cohort_members values ('dc000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000003');
insert into public.assignments(id,cohort_id,lecturer_id,title,instructions,status) values
 ('da000000-0000-0000-0000-000000000001','dc000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000002','H work','Do the work please.','published'),
 ('da000000-0000-0000-0000-000000000002','dc000000-0000-0000-0000-000000000002','d0000000-0000-0000-0000-000000000002','H unused','Nobody submits this.','published');
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.fails(label text, code text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when others then raise notice '%: % (%)', case when sqlstate = code then 'PASS' else 'FAIL' end, label, left(sqlerrm, 80); end $$;
create function pg_temp.rows(label text, expected int, stmt text) returns void language plpgsql as $$
declare n int; begin execute stmt; get diagnostics n = row_count; raise notice '%: % (% rows)', case when n = expected then 'PASS' else 'FAIL' end, label, n;
exception when others then raise notice 'FAIL: % (%)', label, left(sqlerrm, 80); end $$;
create function pg_temp.steps() returns jsonb language sql as $$ select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s $$;
set role authenticated;

-- ===== 0011 profile privacy =====
select pg_temp.as_user('d0000000-0000-0000-0000-000000000001');
select pg_temp.ok('admin reads only their own profile', (select array_agg(id::text) from public.profiles) = array['d0000000-0000-0000-0000-000000000001']);
select pg_temp.ok('admin directory still shows names', (select display_name from public.admin_list_users('h-s1@uni.edu',10,0)) = 'H One');
select pg_temp.ok('admin statistics still count every user', (public.admin_statistics() ->> 'users')::int >= 4);
select pg_temp.as_user('d0000000-0000-0000-0000-000000000002');
select pg_temp.ok('lecturer roster still shows names', (select array_agg(display_name) from public.cohort_roster('dc000000-0000-0000-0000-000000000001')) = array['H One']);

-- ===== 0012 stack review =====
select pg_temp.as_user('d0000000-0000-0000-0000-000000000003');
select public.create_learner_project('H Project','booking','{"a":1}'::jsonb, pg_temp.steps()) as hp \gset
create function pg_temp.save_stack(p text, st text, comment text, reviewed text) returns text language sql as $$ select format('insert into public.project_stacks(project_id,user_id,choices,reasons,status,lecturer_comment,reviewed_by,reviewed_at) values (%L,auth.uid(),''{}'',''{}'',%L,%L,null,%L) on conflict (project_id) do update set status=excluded.status, lecturer_comment=excluded.lecturer_comment, reviewed_by=excluded.reviewed_by, reviewed_at=excluded.reviewed_at', p, st, comment, reviewed) $$;
select pg_temp.fails('student cannot create a stack with a fake comment', '42501', pg_temp.save_stack(:'hp','draft','Approved!',null));
select pg_temp.rows('student saves a stack (same upsert as the app)', 1, pg_temp.save_stack(:'hp','draft','',null));
select pg_temp.rows('student submits the stack', 1, pg_temp.save_stack(:'hp','submitted','',null));
select pg_temp.fails('student cannot write the lecturer comment', '42501', $q$update public.project_stacks set lecturer_comment='Great work'$q$);
select pg_temp.fails('student cannot fake a review date', '42501', $q$update public.project_stacks set reviewed_at=now()$q$);
select pg_temp.as_user('d0000000-0000-0000-0000-000000000002');
select public.review_project_stack(:'hp', false, 'Explain the database choice.');
select pg_temp.as_user('d0000000-0000-0000-0000-000000000003');
select pg_temp.ok('student reads the real review', (select status = 'changes_requested' and lecturer_comment = 'Explain the database choice.' from public.project_stacks));
select pg_temp.rows('student resubmits after a review', 1, pg_temp.save_stack(:'hp','submitted','',null));

-- ===== 0013 protected submissions =====
insert into public.assignment_submissions(assignment_id,student_id,status,response_text) values ('da000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000003','draft','my draft');
select pg_temp.as_user('d0000000-0000-0000-0000-000000000002');
select pg_temp.fails('class with a student draft cannot be deleted', '23503', $q$delete from public.cohorts where id='dc000000-0000-0000-0000-000000000001'$q$);
select pg_temp.fails('assignment with student work cannot be deleted', '23503', $q$delete from public.assignments where id='da000000-0000-0000-0000-000000000001'$q$);
select pg_temp.rows('class without student work can be deleted', 1, $q$delete from public.cohorts where id='dc000000-0000-0000-0000-000000000002'$q$);
select pg_temp.as_user('d0000000-0000-0000-0000-000000000003');
select pg_temp.ok('the draft is still there', (select count(*) from public.assignment_submissions) = 1);
update public.assignment_submissions set status='submitted', submitted_at=now();
delete from public.cohort_members where user_id = auth.uid();
select pg_temp.as_user('d0000000-0000-0000-0000-000000000002');
select pg_temp.ok('lecturer keeps submitted work after the student leaves', (select count(*) from public.assignment_submissions) = 1);
select pg_temp.ok('lecturer loses the project after the student leaves', (select count(*) from public.projects) = 0);

-- ===== 0014 file cleanup =====
select pg_temp.as_user('d0000000-0000-0000-0000-000000000003');
select 'm/' || :'hp' || '/d0000000-0000-0000-0000-000000000003/f0000000-0000-0000-0000-0000000000d1/a.png' as hpath \gset
select pg_temp.rows('student uploads a milestone file', 1, format('insert into storage.objects(bucket_id,name) values (''pbl-evidence'',%L)', :'hpath'));
-- 0016 file names
select pg_temp.fails('a renamed program cannot be stored', '42501', format('insert into storage.objects(bucket_id,name) values (''pbl-evidence'',%L)', replace(:'hpath','a.png','a.exe')));
select pg_temp.fails('a file without an extension cannot be stored', '42501', format('insert into storage.objects(bucket_id,name) values (''pbl-evidence'',%L)', replace(:'hpath','a.png','a')));
select pg_temp.fails('the shown name cannot be a program', '42501', format('insert into public.evidence_files(owner_id,project_id,milestone_key,storage_path,original_name,mime_type,size_bytes) values (auth.uid(),%L,''idea'',%L,''report.exe'',''image/png'',5)', :'hp', :'hpath'));
select pg_temp.fails('the shown name needs an extension', '42501', format('insert into public.evidence_files(owner_id,project_id,milestone_key,storage_path,original_name,mime_type,size_bytes) values (auth.uid(),%L,''idea'',%L,''report'',''image/png'',5)', :'hp', :'hpath'));
select pg_temp.rows('a normal file name is accepted, any letter case', 1, format('insert into public.evidence_files(owner_id,project_id,milestone_key,storage_path,original_name,mime_type,size_bytes) values (auth.uid(),%L,''idea'',%L,''My report.PNG'',''image/png'',5)', :'hp', :'hpath'));
select pg_temp.rows('student deletes the project', 1, format('delete from public.projects where id=%L', :'hp'));
select pg_temp.as_user('d0000000-0000-0000-0000-000000000004');
select pg_temp.rows('another student cannot delete the leftover file', 0, format('delete from storage.objects where name=%L', :'hpath'));
select pg_temp.as_user('d0000000-0000-0000-0000-000000000003');
select pg_temp.fails('nothing can be uploaded to a deleted project', '42501', format('insert into storage.objects(bucket_id,name) values (''pbl-evidence'',%L)', replace(:'hpath','a.png','b.png')));
select pg_temp.rows('owner deletes the leftover file', 1, format('delete from storage.objects where name=%L', :'hpath'));
select pg_temp.ok('a malformed ID is refused without an error', not public.evidence_object_access('m/' || repeat('-',36) || '/' || repeat('-',36) || '/' || repeat('-',36) || '/a.png', 'select'));

-- ===== 0015 fixed rate limits =====
select count(public.consume_rate_limit('saved_resources', 1000, 1)) from generate_series(1, 60);
select pg_temp.fails('the database limit applies whatever the caller asks', 'P0429', $q$select public.consume_rate_limit('saved_resources', 1000, 1)$q$);
reset role;
