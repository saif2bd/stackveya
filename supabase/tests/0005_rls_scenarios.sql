-- LOCAL TEST ONLY: migration 0005 (progress, milestones, journal, classes, feedback).
-- Run by scripts/test-db-policies.sh.
\set QUIET on
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','lect@uni.edu','{"display_name":"Dr Lee"}'),
 ('22222222-2222-2222-2222-222222222222','s1@uni.edu','{"display_name":"Aisha"}'),
 ('33333333-3333-3333-3333-333333333333','s2@uni.edu','{"display_name":"Ben"}');
insert into public.user_roles values ('11111111-1111-1111-1111-111111111111','lecturer');
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub',u,false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.denied(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when others then raise notice 'PASS: % (%)', label, left(sqlerrm, 70); end $$;
create function pg_temp.rows(label text, expected int, stmt text) returns void language plpgsql as $$
declare n int; begin execute stmt; get diagnostics n = row_count; raise notice '%: % (% rows)', case when n = expected then 'PASS' else 'FAIL' end, label, n;
exception when others then raise notice 'FAIL: % (%)', label, left(sqlerrm, 70); end $$;
set role authenticated;
-- S1 creates a project + data
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select public.create_learner_project('Booking','education','{"a":1}'::jsonb,
 (select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s)) as s1_project \gset
insert into pbl_milestones(project_id,user_id,milestone_key,status,notes) values (:'s1_project','22222222-2222-2222-2222-222222222222','idea','completed','my notes');
insert into ai_journal_entries(user_id,project_id,problem,tool,prompt,output_summary,understanding,modifications,testing,learning) values ('22222222-2222-2222-2222-222222222222',:'s1_project','fix the nav','ChatGPT','why does my nav overlap','suggested flex-wrap','flex wraps items','changed gap','tested on phone','learned flex-wrap');
insert into stage_progress(user_id,stage_slug,completed_items) values ('22222222-2222-2222-2222-222222222222','planning-requirements','{learn-0,learn-1}');
select pg_temp.denied('T1 student cannot insert into cohort_members directly', $q$insert into cohort_members values (gen_random_uuid(),'22222222-2222-2222-2222-222222222222')$q$);
-- S2 data
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select public.create_learner_project('Shop','business','{"a":1}'::jsonb,
 (select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s)) as s2_project \gset
insert into pbl_milestones(project_id,user_id,milestone_key) values (:'s2_project','33333333-3333-3333-3333-333333333333','idea');
select pg_temp.ok('T2 S2 cannot read S1 milestones', (select count(*) from pbl_milestones where user_id='22222222-2222-2222-2222-222222222222') = 0);
select pg_temp.denied('T3 student cannot create a class', $q$insert into cohorts(lecturer_id,name) values ('33333333-3333-3333-3333-333333333333','fake')$q$);
-- Lecturer
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
insert into cohorts(lecturer_id,name) values ('11111111-1111-1111-1111-111111111111','WDT 2026') returning join_code as code, id as cohort \gset
select pg_temp.denied('T4 lecturer cannot choose a join code', $q$insert into cohorts(lecturer_id,name,join_code) values ('11111111-1111-1111-1111-111111111111','Hack class','ABCDEF12')$q$);
select pg_temp.denied('T4 lecturer cannot change a join code', $q$update cohorts set join_code='ZZZZZZZZ'$q$);
select pg_temp.ok('T5 lecturer cannot read S1 before S1 joins', (select count(*) from pbl_milestones where user_id='22222222-2222-2222-2222-222222222222') = 0);
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.ok('T6 S1 joins with a lower-case code', public.join_cohort(lower(:'code')) = 'WDT 2026');
select pg_temp.ok('T7 S1 sees the class', (select count(*) from cohorts) = 1);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok('T8 lecturer reads S1 milestones, journal, progress and projects', (select count(*) from pbl_milestones) = 1 and (select count(*) from ai_journal_entries) = 1 and (select count(*) from stage_progress) = 1 and (select count(*) from projects) = 1);
select pg_temp.ok('T9 lecturer cannot read S2, who has not joined', (select count(*) from pbl_milestones where user_id='33333333-3333-3333-3333-333333333333') = 0);
select pg_temp.rows('T10 lecturer cannot change S1 milestones', 0, $q$update pbl_milestones set notes='hacked' where user_id='22222222-2222-2222-2222-222222222222'$q$);
select pg_temp.ok('T11 roster lists Aisha', (select array_agg(display_name) from public.cohort_roster(:'cohort')) = array['Aisha']);
select pg_temp.rows('T12 lecturer gives feedback to S1', 1, format($q$insert into milestone_feedback(project_id,student_id,lecturer_id,milestone_key,body) values (%L,'22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','idea','Good problem statement')$q$, :'s1_project'));
select pg_temp.denied('T12 lecturer cannot give feedback to S2', format($q$insert into milestone_feedback(project_id,student_id,lecturer_id,milestone_key,body) values (%L,'33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111','idea','x')$q$, :'s2_project'));
select pg_temp.ok('T13 lecturer cannot read student site files', (select count(*) from site_files) = 0);
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.ok('T14 S1 reads the feedback', (select count(*) from milestone_feedback) = 1);
select pg_temp.denied('T14 student cannot open the roster', format('select * from public.cohort_roster(%L)', :'cohort'));
select pg_temp.rows('T15 S1 leaves the class', 1, $q$delete from cohort_members where user_id='22222222-2222-2222-2222-222222222222'$q$);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok('T15 lecturer loses access to milestones', (select count(*) from pbl_milestones) = 0);
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.denied('T16 unknown milestone key is refused', format($q$insert into pbl_milestones(project_id,user_id,milestone_key) values (%L,'22222222-2222-2222-2222-222222222222','hack')$q$, :'s1_project'));
select pg_temp.ok('T17 learning_assistant request is accepted', public.reserve_ai_request(:'s1_project','learning_assistant') is not null);
reset role; set role anon;
select pg_temp.denied('T18 visitor cannot read stage_progress', 'select count(*) from stage_progress');
reset role;
