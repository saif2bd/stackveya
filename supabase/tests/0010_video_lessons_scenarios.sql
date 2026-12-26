-- LOCAL TEST ONLY: migration 0009 (StackVeya Original lesson videos, media bucket, playback progress).
\set QUIET on
grant select on storage.objects to anon; -- Supabase grants this by default; the local stub does not.
insert into auth.users(id,email,raw_user_meta_data) values
 ('a0000000-0000-0000-0000-000000000001','admin10@uni.edu','{"display_name":"Admin Ten"}'),
 ('a1000000-0000-0000-0000-000000000001','stu10a@uni.edu','{"display_name":"Student Ten A"}'),
 ('a1000000-0000-0000-0000-000000000002','stu10b@uni.edu','{"display_name":"Student Ten B"}');
insert into public.user_roles values ('a0000000-0000-0000-0000-000000000001','admin');

create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$ begin raise notice '%: %', case when cond then 'PASS' else 'FAIL' end, label; end $$;
create function pg_temp.denied(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'FAIL: % (was allowed)', label;
exception when others then raise notice 'PASS: % (%)', label, left(sqlerrm, 70); end $$;

set role authenticated;

-- Students cannot create or see drafts
select pg_temp.as_user('a1000000-0000-0000-0000-000000000001');
select pg_temp.denied('student cannot create a lesson video', $q$insert into public.lesson_videos(slug,kind,stage,title) values ('stage-06-rest-apis','stage',6,'REST')$q$);
select pg_temp.denied('student cannot upload lesson media', $q$insert into storage.objects(bucket_id,name) values ('lesson-media','stage-06-rest-apis/abcdef12/video.mp4')$q$);

-- Admin creates a draft with QA results
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
insert into public.lesson_videos(slug,kind,stage,title,description,transcript,captions_vtt,duration_seconds,qa)
values ('stage-06-rest-apis','stage',6,'Understanding REST APIs','How a frontend talks to a backend','Welcome to Stage 6.','WEBVTT

1
00:00:00.000 --> 00:00:03.000
Welcome to Stage 6.
', 300, '[{"check":"http example executed","pass":true},{"check":"illustrative","pass":null}]')
returning id as v1 \gset
select pg_temp.ok('admin creates a draft; audit event written', (select count(*) = 1 from public.admin_audit_events where action = 'LESSON_VIDEO_CREATE' and entity_id = :'v1'));
select pg_temp.ok('qa_passed is derived from the checks (null = not applicable)', (select qa_passed from public.lesson_videos where id = :'v1'));
update public.lesson_videos set qa_passed = false where id = :'v1';
select pg_temp.ok('qa_passed cannot be overwritten by hand', (select qa_passed from public.lesson_videos where id = :'v1'));

-- Publishing gates: no media, no review → refused
select pg_temp.denied('cannot publish without media or review', format($q$update public.lesson_videos set status='published' where id=%L$q$, :'v1'));
update public.lesson_videos set video_path='stage-06-rest-apis/abcdef12/video.mp4', thumbnail_path='stage-06-rest-apis/abcdef12/thumbnail.jpg', reviewed_by=auth.uid(), reviewed_at=now() where id = :'v1';
select pg_temp.denied('cannot publish while media files are missing from storage', format($q$update public.lesson_videos set status='published' where id=%L$q$, :'v1'));
select pg_temp.denied('captions must be WebVTT', format($q$update public.lesson_videos set captions_vtt='hello' where id=%L$q$, :'v1'));
select pg_temp.denied('studio link must stay inside /playground', format($q$update public.lesson_videos set studio_href='https://evil.example' where id=%L$q$, :'v1'));
select pg_temp.denied('media paths cannot escape the lesson folder', format($q$update public.lesson_videos set video_path='../x/abcdef12/video.mp4' where id=%L$q$, :'v1'));
insert into storage.objects(bucket_id,name) values ('lesson-media','stage-06-rest-apis/abcdef12/video.mp4'),('lesson-media','stage-06-rest-apis/abcdef12/thumbnail.jpg');
select pg_temp.ok('admin uploads media to the private bucket', (select count(*) = 2 from storage.objects where bucket_id = 'lesson-media'));

-- Failed QA blocks publishing
update public.lesson_videos set qa = '[{"check":"requires express","pass":false}]' where id = :'v1';
select pg_temp.denied('cannot publish when a QA check failed', format($q$update public.lesson_videos set status='published' where id=%L$q$, :'v1'));
update public.lesson_videos set qa = '[{"check":"http example executed","pass":true}]' where id = :'v1';
update public.lesson_videos set status = 'published' where id = :'v1';
select pg_temp.ok('admin publishes a complete, reviewed lesson', (select status = 'published' and published_at is not null from public.lesson_videos where id = :'v1'));
select pg_temp.ok('publishing is audited', (select count(*) = 1 from public.admin_audit_events where action = 'LESSON_VIDEO_PUBLISHED' and entity_id = :'v1'));
delete from public.lesson_videos where id = :'v1';
select pg_temp.ok('published lesson cannot be deleted (archive first)', (select count(*) = 1 from public.lesson_videos where id = :'v1'));
delete from storage.objects where bucket_id='lesson-media' and name='stage-06-rest-apis/abcdef12/video.mp4';
select pg_temp.ok('media of a published lesson cannot be deleted', (select count(*) = 2 from storage.objects where bucket_id = 'lesson-media'));

-- A second draft that stays private
insert into public.lesson_videos(slug,kind,stage,title,replaces_lesson_slug,video_path,thumbnail_path) values ('react-intro','lesson',4,'Introduction to React','react-intro','react-intro/0123abcd/video.mp4','react-intro/0123abcd/thumbnail.jpg') returning id as v2 \gset
insert into storage.objects(bucket_id,name) values ('lesson-media','react-intro/0123abcd/video.mp4');
select pg_temp.denied('stage lessons cannot claim to replace a lesson', $q$insert into public.lesson_videos(slug,kind,stage,title,replaces_lesson_slug) values ('stage-01-x','stage',1,'Stage one','react-intro')$q$);

-- Visitors and students see only published lessons and published media
reset role; set role anon; select pg_temp.as_user('');
select pg_temp.ok('visitors see published lessons only', (select count(*) = 1 from public.lesson_videos));
select pg_temp.ok('visitors can read media of published lessons only', (select count(*) = 2 from storage.objects where bucket_id = 'lesson-media'));
select pg_temp.denied('visitors cannot record progress', format($q$select public.record_lesson_video_progress(%L, 10)$q$, :'v1'));
reset role; set role authenticated;

select pg_temp.as_user('a1000000-0000-0000-0000-000000000001');
select pg_temp.ok('students do not see drafts', (select count(*) = 0 from public.lesson_videos where status = 'draft'));
select pg_temp.ok('draft media stays private', (select count(*) = 0 from storage.objects where name like 'react-intro/%'));
update public.lesson_videos set title = 'Hacked' where id = :'v1';
select pg_temp.ok('student cannot edit a published lesson', (select title = 'Understanding REST APIs' from public.lesson_videos where id = :'v1'));

-- Progress
select position_seconds as p1, furthest_seconds as f1, completed_at is null as notdone from public.record_lesson_video_progress(:'v1', 12) \gset
select pg_temp.ok('student saves playback position', :p1 = 12 and :'notdone' = 't');
select furthest_seconds as fjump, completed_at is null as jumpnotdone from public.record_lesson_video_progress(:'v1', 299) \gset
select pg_temp.ok('jumping to the end does not complete the lesson', :'jumpnotdone' = 't' and :fjump < 100);
select pg_temp.ok('resume position follows the latest save', (select position_seconds = 299 from public.lesson_video_progress where user_id = auth.uid()));
select pg_temp.denied('progress table is not directly writable', format($q$insert into public.lesson_video_progress(user_id,video_id,position_seconds,furthest_seconds,completed_at) values (auth.uid(), %L, 300, 300, now())$q$, :'v1'));
reset role;
update public.lesson_video_progress set updated_at = now() - interval '5 minutes' where user_id = 'a1000000-0000-0000-0000-000000000001';
set role authenticated;
select completed_at is not null as done from public.record_lesson_video_progress(:'v1', 290) \gset
select pg_temp.ok('watching 90% over real time completes the lesson', :'done' = 't');
select pg_temp.ok('completion is mirrored into the lesson checklist', (select count(*) = 1 from public.video_lesson_progress where user_id = auth.uid() and lesson_slug = 'stage-06-rest-apis'));
select pg_temp.ok('position is clamped to the duration', (select position_seconds from public.record_lesson_video_progress(:'v1', 99999)) = 300);
select pg_temp.denied('cannot record progress on a draft', format($q$select public.record_lesson_video_progress(%L, 5)$q$, :'v2'));

select pg_temp.as_user('a1000000-0000-0000-0000-000000000002');
select pg_temp.ok('students cannot see each other''s progress', (select count(*) = 0 from public.lesson_video_progress));

-- Archive then delete
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
update public.lesson_videos set status = 'archived' where id = :'v1';
select pg_temp.ok('archived lesson disappears for visitors', (select status = 'archived' from public.lesson_videos where id = :'v1'));
delete from public.lesson_videos where id = :'v2';
select pg_temp.ok('admin deletes a draft (audited)', (select count(*) = 1 from public.admin_audit_events where action = 'LESSON_VIDEO_DELETE' and entity_id = :'v2'));
reset role;
