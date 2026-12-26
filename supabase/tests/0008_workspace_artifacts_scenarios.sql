-- LOCAL TEST ONLY: saved Developer Workspace work (migration 0007).
-- Run after 00_local_auth_stub.sql, all migrations and seed.sql on a throwaway database.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('80000000-0000-0000-0000-000000000001','wl1@uni.edu','{"display_name":"WS Lecturer One"}'),
 ('80000000-0000-0000-0000-000000000002','wl2@uni.edu','{"display_name":"WS Lecturer Two"}'),
 ('81000000-0000-0000-0000-000000000001','ws1@uni.edu','{"display_name":"WS Student One"}'),
 ('81000000-0000-0000-0000-000000000002','ws2@uni.edu','{"display_name":"WS Student Two"}');
insert into public.user_roles values ('80000000-0000-0000-0000-000000000001','lecturer'),('80000000-0000-0000-0000-000000000002','lecturer');
insert into public.cohorts(id,lecturer_id,name) values ('c8000000-0000-0000-0000-000000000001','80000000-0000-0000-0000-000000000001','WS Class');
insert into public.cohort_members values ('c8000000-0000-0000-0000-000000000001','81000000-0000-0000-0000-000000000001');

create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.denied(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when others then raise notice 'PASS: % (%)', label, left(sqlerrm, 70); end $$;
create function pg_temp.zero(label text, stmt text) returns void language plpgsql as $$
declare n int; begin execute stmt; get diagnostics n = row_count; raise notice '%: % (% rows)', case when n = 0 then 'PASS' else 'FAIL' end, label, n;
exception when others then raise notice 'PASS: % (rejected: %)', label, left(sqlerrm, 60); end $$;
create function pg_temp.steps() returns jsonb language sql as $$ select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s $$;

set role authenticated;
select pg_temp.as_user('81000000-0000-0000-0000-000000000001');
select public.create_learner_project('WS1 Booking','booking','{"a":1}'::jsonb, pg_temp.steps()) as wp1 \gset
insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content)
  values (auth.uid(), :'wp1', 'flows', 'diagram', 'use-case', 'Booking use cases', '{"nodes":[],"edges":[]}');
insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content)
  values (auth.uid(), :'wp1', 'requirements', 'requirements', 'functional', 'Functional requirements', '{"rows":[{"id":"FR-1"}]}');
select pg_temp.ok('student saves diagram and requirements to own project', (select count(*) = 2 from public.workspace_artifacts where user_id = auth.uid()));
update public.workspace_artifacts set title = 'Booking use cases v2', content = '{"nodes":[1]}', updated_at = now() where kind = 'use-case';
select pg_temp.ok('owner can update title and content', (select title = 'Booking use cases v2' and content = '{"nodes":[1]}' from public.workspace_artifacts where kind = 'use-case'));
select pg_temp.denied('owner cannot move an artifact to another project/owner (no column grant)', $q$update public.workspace_artifacts set user_id = '81000000-0000-0000-0000-000000000002' where kind = 'use-case'$q$);
select pg_temp.denied('unknown tool rejected', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'shell', 'x', 't', '{}')$q$, :'wp1'));
select pg_temp.denied('unknown milestone rejected', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'nope', 'code', 'x', 't', '{}')$q$, :'wp1'));
select pg_temp.denied('content must be a JSON object', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'code', 'x', 't', '[1,2]')$q$, :'wp1'));
select pg_temp.denied('content over 256 KB rejected', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'docs', 'x', 't', jsonb_build_object('md', repeat('a', 270000)))$q$, :'wp1'));
select pg_temp.denied('blank title rejected', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'docs', 'x', '   ', '{}')$q$, :'wp1'));
select pg_temp.denied('student cannot choose the id', format($q$insert into public.workspace_artifacts(id,user_id,project_id,milestone_key,tool,kind,title,content) values (gen_random_uuid(), auth.uid(), %L, 'idea', 'docs', 'x', 't', '{}')$q$, :'wp1'));

-- Student Two
select pg_temp.as_user('81000000-0000-0000-0000-000000000002');
select public.create_learner_project('WS2 Shop','ecommerce','{"a":1}'::jsonb, pg_temp.steps()) as wp2 \gset
select pg_temp.ok('student B cannot read student A''s artifacts', (select count(*) = 0 from public.workspace_artifacts));
select pg_temp.denied('student B cannot save into student A''s project (own user id)', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'docs', 'x', 't', '{}')$q$, :'wp1'));
select pg_temp.denied('student B cannot save as student A', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values ('81000000-0000-0000-0000-000000000001', %L, 'idea', 'docs', 'x', 't', '{}')$q$, :'wp1'));
select pg_temp.zero('student B cannot update student A''s artifacts', $q$update public.workspace_artifacts set title = 'hacked'$q$);
select pg_temp.zero('student B cannot delete student A''s artifacts', $q$delete from public.workspace_artifacts$q$);

-- Lecturers
select pg_temp.as_user('80000000-0000-0000-0000-000000000001');
select pg_temp.ok('class lecturer can read the member''s artifacts', (select count(*) = 2 from public.workspace_artifacts));
select pg_temp.zero('lecturer cannot edit a student''s artifact', $q$update public.workspace_artifacts set title = 'lecturer edit'$q$);
select pg_temp.zero('lecturer cannot delete a student''s artifact', $q$delete from public.workspace_artifacts$q$);
select pg_temp.as_user('80000000-0000-0000-0000-000000000002');
select pg_temp.ok('other lecturer cannot read them', (select count(*) = 0 from public.workspace_artifacts));
reset role;
set role anon;
select pg_temp.denied('anonymous users cannot read artifacts', $q$select count(*) from public.workspace_artifacts$q$);
reset role;

-- 200-item limit per project (inserted as table owner to keep the test fast; the trigger applies to everyone).
insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content)
  select '81000000-0000-0000-0000-000000000001', :'wp1', 'idea', 'docs', 'bulk', 'Item '||g, '{}' from generate_series(1,198) g;
select pg_temp.denied('201st item in one project rejected', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values ('81000000-0000-0000-0000-000000000001', %L, 'idea', 'docs', 'x', 'over', '{}')$q$, :'wp1'));

set role authenticated;
select pg_temp.as_user('81000000-0000-0000-0000-000000000001');
delete from public.workspace_artifacts where kind = 'use-case';
select pg_temp.ok('owner can delete own artifact', (select count(*) = 0 from public.workspace_artifacts where kind = 'use-case'));
reset role;
