-- LOCAL TEST ONLY: migration 0010 (explicit permissions for the 0001 tables).
-- Run by scripts/test-db-policies.sh, with and without automatic default grants.
\set QUIET on
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.denied(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when insufficient_privilege then raise notice 'PASS: % (%)', label, left(sqlerrm, 70);
when others then raise notice 'FAIL: % (wrong error: %)', label, left(sqlerrm, 70); end $$;
-- Runs a statement that must succeed and touch exactly one row.
create function pg_temp.one(label text, stmt text) returns void language plpgsql as $$
declare n int; begin execute stmt; get diagnostics n = row_count; raise notice '%: % (% rows)', case when n = 1 then 'PASS' else 'FAIL' end, label, n;
exception when others then raise notice 'FAIL: % (%)', label, left(sqlerrm, 90); end $$;

-- ===== Exact permissions, table by table =====
-- "cols:" lists column-only access. Letters: r=select a=insert w=update d=delete D=truncate x=references t=trigger
create temp table expected(tbl text primary key, auth text, anon text);
insert into expected values
 ('profiles','raw',''), ('lesson_progress','raw',''), ('project_briefs','ra',''),
 ('projects','rd cols:w(name,repository_url,status,updated_at,website_type)',''),
 ('user_roles','r',''), ('admin_audit_events','r',''), ('roadmap_steps','r',''), ('quiz_attempts','r',''),
 ('prompt_iterations','r',''), ('prompt_feedback','r',''), ('site_files','r',''), ('site_file_versions','r',''),
 ('deployment_checklists','r',''), ('deployment_records','r',''), ('ai_usage_events','r',''),
 ('learning_modules','rawd','r'), ('lessons','rawd','r'), ('quizzes','rawd','r'),
 ('quiz_questions','awd cols:r(id,options,position,question,quiz_id)','cols:r(id,options,position,question,quiz_id)');
create function pg_temp.actual(tbl text, who text) returns text language sql as $$
  select trim(
    (select coalesce(string_agg(k.l, '' order by k.n) filter (where has_table_privilege(who, ('public.' || tbl)::regclass, k.p)), '')
     from (values (1,'r','select'),(2,'a','insert'),(3,'w','update'),(4,'d','delete'),(5,'D','truncate'),(6,'x','references'),(7,'t','trigger')) k(n,l,p))
    || coalesce((select ' cols:' || string_agg(c.l || '(' || c.names || ')', ' ' order by c.n) from (
       select k.n, k.l, string_agg(a.attname::text, ',' order by a.attname::text collate "C") as names
       from (values (1,'r','select'),(2,'a','insert'),(3,'w','update'),(4,'x','references')) k(n,l,p)
       join pg_attribute a on a.attrelid = ('public.' || tbl)::regclass and a.attnum > 0 and not a.attisdropped
       where not has_table_privilege(who, a.attrelid, k.p) and has_column_privilege(who, a.attrelid, a.attnum, k.p)
       group by k.n, k.l) c), '')) $$;
select pg_temp.ok('signed-in permissions on ' || tbl || ' = ' || auth || case when pg_temp.actual(tbl,'authenticated') = auth then '' else ' but got: ' || pg_temp.actual(tbl,'authenticated') end, pg_temp.actual(tbl,'authenticated') = auth) from expected order by tbl;
select pg_temp.ok('visitor permissions on ' || tbl || ' = ' || coalesce(nullif(anon,''),'none') || case when pg_temp.actual(tbl,'anon') = anon then '' else ' but got: ' || pg_temp.actual(tbl,'anon') end, pg_temp.actual(tbl,'anon') = anon) from expected order by tbl;

-- ===== Whole schema =====
select pg_temp.ok('all 39 tables have RLS switched on', (select count(*) = 39 and bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'));
select pg_temp.ok('rate_limit_events is the only table signed-in users cannot read',
 (select array_agg(relname::text) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not has_any_column_privilege('authenticated', oid, 'select')) = array['rate_limit_events']);
select pg_temp.ok('nobody can truncate any table through the API roles',
 (select count(*) = 0 from pg_class c cross join unnest(array['anon','authenticated']) r where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and has_table_privilege(r, c.oid, 'truncate, references, trigger')));
select pg_temp.ok('visitors can call only lesson_media_readable',
 (select array_agg(proname::text) from pg_proc where pronamespace = 'public'::regnamespace and prosecdef and has_function_privilege('anon', oid, 'execute')) = array['lesson_media_readable']);
select pg_temp.ok('signed-in users can call every non-trigger app function',
 (select bool_and(has_function_privilege('authenticated', oid, 'execute')) from pg_proc where pronamespace = 'public'::regnamespace and prosecdef and prorettype <> 'trigger'::regtype));

-- ===== What the app really does, as real users =====
insert into auth.users(id,email,raw_user_meta_data) values
 ('b0000000-0000-0000-0000-000000000001','g-admin@uni.edu','{"display_name":"G Admin"}'),
 ('b0000000-0000-0000-0000-000000000002','g-s1@uni.edu','{"display_name":"G One"}'),
 ('b0000000-0000-0000-0000-000000000003','g-s2@uni.edu','{"display_name":"G Two"}');
insert into public.user_roles values ('b0000000-0000-0000-0000-000000000001','admin');
select id as lesson from public.lessons where is_published order by id limit 1 \gset
select id as module from public.learning_modules where is_published order by id limit 1 \gset

set role authenticated;
select pg_temp.as_user('b0000000-0000-0000-0000-000000000002');
select public.create_learner_project('Grants','education','{"a":1}'::jsonb,(select jsonb_agg(jsonb_build_object('stage',s,'title','t','description','d')) from unnest(array['plan','prompt','design','build','test','deploy','reflect']) s)) as project \gset
select pg_temp.one('student reads own project', 'select id from public.projects');
select pg_temp.one('student renames, archives and links own project', format('update public.projects set name=''New'', status=''active'', website_type=''education'', repository_url=null, updated_at=now() where id=%L', :'project'));
select pg_temp.denied('student cannot move a project to another owner', $q$update public.projects set user_id='b0000000-0000-0000-0000-000000000003'$q$);
select pg_temp.denied('student cannot create a project without its roadmap', $q$insert into public.projects(user_id,name,website_type) values ('b0000000-0000-0000-0000-000000000002','x','education')$q$);
select pg_temp.one('student saves onboarding (profile upsert)', $q$insert into public.profiles(id,display_name) values ('b0000000-0000-0000-0000-000000000002','G One') on conflict (id) do update set id=excluded.id, display_name=excluded.display_name$q$);
select pg_temp.one('student completes a lesson (same upsert as the app)', format('insert into public.lesson_progress(user_id,project_id,lesson_id,status,reflection,started_at,completed_at,updated_at) values (auth.uid(),%L,%L,''completed'','''',now(),now(),now()) on conflict (user_id,lesson_id,project_id) do update set user_id=excluded.user_id, project_id=excluded.project_id, lesson_id=excluded.lesson_id, status=excluded.status, updated_at=excluded.updated_at', :'project', :'lesson'));
select pg_temp.ok('student reads questions without answers', (select count(*) from (select id,quiz_id,question,options,position from public.quiz_questions) q) > 0);
select pg_temp.denied('student cannot read correct answers', 'select correct_option from public.quiz_questions');
select pg_temp.denied('student cannot read explanations', 'select explanation from public.quiz_questions');
select pg_temp.denied('student cannot fake a quiz attempt', 'insert into public.quiz_attempts default values');
select pg_temp.denied('student cannot give themselves a role', $q$insert into public.user_roles values ('b0000000-0000-0000-0000-000000000002','admin')$q$);
select pg_temp.denied('student cannot add curriculum (RLS)', $q$insert into public.learning_modules(slug,title,description,position) values ('g-x','x','x',98)$q$);
select pg_temp.as_user('b0000000-0000-0000-0000-000000000003');
select pg_temp.ok('another student sees none of it', (select count(*) from public.projects) + (select count(*) from public.lesson_progress) + (select count(*) from public.roadmap_steps) = 0);
select pg_temp.as_user('b0000000-0000-0000-0000-000000000001');
select pg_temp.one('admin edits curriculum', format('update public.learning_modules set title=title where id=%L', :'module'));
select pg_temp.ok('the audit trigger still records it', (select count(*) from public.admin_audit_events where actor_user_id='b0000000-0000-0000-0000-000000000001') = 1);
select pg_temp.denied('admin cannot change roles without the audited function', $q$insert into public.user_roles values ('b0000000-0000-0000-0000-000000000003','admin')$q$);
select pg_temp.denied('admin cannot write or erase the audit log', 'delete from public.admin_audit_events');
select pg_temp.ok('admin grants a role through the audited function', public.admin_set_role('b0000000-0000-0000-0000-000000000003','lecturer',true) is not null);
select pg_temp.as_user('b0000000-0000-0000-0000-000000000002');
select pg_temp.one('student deletes own project', format('delete from public.projects where id=%L', :'project'));

reset role; set role anon; select pg_temp.as_user('');
select pg_temp.ok('visitor reads published modules, lessons, quizzes and questions', (select count(*) from public.learning_modules) > 0 and (select count(*) from public.lessons) > 0 and (select count(*) from public.quizzes) > 0 and (select count(id) from public.quiz_questions) > 0);
select pg_temp.denied('visitor cannot read correct answers', 'select correct_option from public.quiz_questions');
select pg_temp.denied('visitor cannot read projects', 'select id from public.projects');
select pg_temp.denied('visitor cannot read profiles', 'select id from public.profiles');
select pg_temp.denied('visitor cannot call admin functions', 'select public.admin_statistics()');
reset role;
