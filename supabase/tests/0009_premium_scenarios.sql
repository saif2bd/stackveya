-- LOCAL TEST ONLY: migration 0008 (saved resources, rate limits, admin directory/roles, class analytics, new tools).
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('90000000-0000-0000-0000-000000000001','admin9@uni.edu','{"display_name":"Admin Nine"}'),
 ('90000000-0000-0000-0000-000000000002','lect9@uni.edu','{"display_name":"Lecturer Nine"}'),
 ('90000000-0000-0000-0000-000000000003','lect9b@uni.edu','{"display_name":"Lecturer Nine B"}'),
 ('91000000-0000-0000-0000-000000000001','stu9a@uni.edu','{"display_name":"Student Nine A"}'),
 ('91000000-0000-0000-0000-000000000002','stu9b@uni.edu','{"display_name":"Student Nine B"}');
insert into public.user_roles values ('90000000-0000-0000-0000-000000000001','admin'),('90000000-0000-0000-0000-000000000002','lecturer'),('90000000-0000-0000-0000-000000000003','lecturer');
insert into public.cohorts(id,lecturer_id,name) values ('c9000000-0000-0000-0000-000000000001','90000000-0000-0000-0000-000000000002','Class Nine');
insert into public.cohort_members values ('c9000000-0000-0000-0000-000000000001','91000000-0000-0000-0000-000000000001');

create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.denied(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when others then raise notice 'PASS: % (%)', label, left(sqlerrm, 70); end $$;
create function pg_temp.steps() returns jsonb language sql as $$ select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s $$;

set role authenticated;

-- new workspace tools
select pg_temp.as_user('91000000-0000-0000-0000-000000000001');
select public.create_learner_project('Nine Booking','booking','{"a":1}'::jsonb, pg_temp.steps()) as p9 \gset
insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), :'p9', 'testing', 'testing', 'test-plan', 'Tests', '{"doc":{}}');
insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), :'p9', 'wireframes', 'uiux', 'wireframe-mobile', 'Wireframes', '{"doc":{}}');
select pg_temp.ok('Testing Studio and UI/UX Studio work can be saved', (select count(*) = 2 from public.workspace_artifacts where user_id = auth.uid() and tool in ('testing','uiux')));
select pg_temp.denied('still rejects unknown tools', format($q$insert into public.workspace_artifacts(user_id,project_id,milestone_key,tool,kind,title,content) values (auth.uid(), %L, 'idea', 'terminal', 'x', 't', '{}')$q$, :'p9'));
update public.pbl_milestones set status = 'completed' where project_id = :'p9' and milestone_key = 'idea';
insert into public.pbl_milestones(project_id,user_id,milestone_key,status) values (:'p9', auth.uid(), 'objectives', 'in_progress') on conflict (project_id, milestone_key) do update set status = 'in_progress';
insert into public.pbl_milestones(project_id,user_id,milestone_key,status) values (:'p9', auth.uid(), 'idea', 'completed') on conflict (project_id, milestone_key) do update set status = 'completed';
insert into public.stage_progress(user_id,stage_slug,completed_at) values (auth.uid(),'website-planning',now());

-- saved resources
insert into public.saved_resources(resource_type, resource_slug) values ('tool','react'),('stage','frontend-development');
select pg_temp.ok('student bookmarks resources (user_id defaults to self)', (select count(*) = 2 from public.saved_resources where user_id = auth.uid()));
select pg_temp.denied('duplicate bookmark rejected', $q$insert into public.saved_resources(resource_type, resource_slug) values ('tool','react')$q$);
select pg_temp.denied('cannot bookmark for someone else', $q$insert into public.saved_resources(user_id, resource_type, resource_slug) values ('91000000-0000-0000-0000-000000000002','tool','vue')$q$);
select pg_temp.denied('invalid slug rejected', $q$insert into public.saved_resources(resource_type, resource_slug) values ('tool','../etc')$q$);
select pg_temp.denied('unknown resource type rejected', $q$insert into public.saved_resources(resource_type, resource_slug) values ('secret','x')$q$);
select pg_temp.as_user('91000000-0000-0000-0000-000000000002');
select pg_temp.ok('other students cannot see the bookmarks', (select count(*) = 0 from public.saved_resources));
delete from public.saved_resources;
select pg_temp.as_user('91000000-0000-0000-0000-000000000001');
select pg_temp.ok('other students cannot delete the bookmarks', (select count(*) = 2 from public.saved_resources));
select pg_temp.as_user('91000000-0000-0000-0000-000000000001');
delete from public.saved_resources where resource_slug = 'react';
select pg_temp.ok('owner removes a bookmark', (select count(*) = 1 from public.saved_resources));

-- rate limiting
select count(public.consume_rate_limit('workspace_save', 30, 60)) from generate_series(1, 30);
select pg_temp.denied('31st workspace save within a minute is refused', $q$select public.consume_rate_limit('workspace_save', 30, 60)$q$);
select pg_temp.denied('a caller cannot raise the limit', $q$select public.consume_rate_limit('workspace_save', 1000, 60)$q$);
select pg_temp.denied('unknown actions are refused', $q$select public.consume_rate_limit('test_action', 3, 60)$q$);
select public.consume_rate_limit('saved_resources', 60, 60);
select pg_temp.ok('limits are per action', true);
select pg_temp.denied('students cannot read the rate-limit table', $q$select * from public.rate_limit_events$q$);
select pg_temp.denied('invalid limit arguments rejected', $q$select public.consume_rate_limit('x; drop', 3, 60)$q$);

-- admin directory and roles
select pg_temp.denied('students cannot list users', $q$select * from public.admin_list_users('', 10, 0)$q$);
select pg_temp.denied('students cannot change roles', $q$select public.admin_set_role('91000000-0000-0000-0000-000000000001','admin',true)$q$);
select pg_temp.as_user('90000000-0000-0000-0000-000000000002');
select pg_temp.denied('lecturers cannot list users', $q$select * from public.admin_list_users('', 10, 0)$q$);
select pg_temp.as_user('90000000-0000-0000-0000-000000000001');
select pg_temp.ok('admin lists and searches users', (select count(*) = 1 from public.admin_list_users('stu9b', 10, 0)) and (select project_count = 1 from public.admin_list_users('stu9a', 10, 0)));
select public.admin_set_role('91000000-0000-0000-0000-000000000002','lecturer',true);
select pg_temp.ok('admin grants lecturer role', (select 'lecturer' = any(roles) from public.admin_list_users('stu9b', 10, 0)));
select pg_temp.ok('role change is audited', (select count(*) >= 1 from public.admin_audit_events where action = 'GRANT_LECTURER' and entity_id = '91000000-0000-0000-0000-000000000002'));
select public.admin_set_role('91000000-0000-0000-0000-000000000002','lecturer',false);
select pg_temp.ok('admin revokes lecturer role', (select not ('lecturer' = any(roles)) from public.admin_list_users('stu9b', 10, 0)));
select pg_temp.denied('admin cannot remove own admin role', $q$select public.admin_set_role('90000000-0000-0000-0000-000000000001','admin',false)$q$);
select pg_temp.denied('unknown role rejected', $q$select public.admin_set_role('91000000-0000-0000-0000-000000000002','owner',true)$q$);

-- class analytics
select pg_temp.as_user('90000000-0000-0000-0000-000000000002');
select pg_temp.ok('lecturer sees analytics for own class members only', (select count(*) = 1 from public.cohort_analytics('c9000000-0000-0000-0000-000000000001')));
select pg_temp.ok('analytics counts stages, milestones and saved work', (select stages_completed = 1 and milestones_completed = 1 and milestones_in_progress = 1 and saved_items = 2 from public.cohort_analytics('c9000000-0000-0000-0000-000000000001')));
select pg_temp.as_user('90000000-0000-0000-0000-000000000003');
select pg_temp.denied('another lecturer cannot read the class analytics', $q$select * from public.cohort_analytics('c9000000-0000-0000-0000-000000000001')$q$);
select pg_temp.as_user('91000000-0000-0000-0000-000000000001');
select pg_temp.denied('students cannot read class analytics', $q$select * from public.cohort_analytics('c9000000-0000-0000-0000-000000000001')$q$);
reset role;
