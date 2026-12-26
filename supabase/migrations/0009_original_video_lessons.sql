-- 0009 — StackVeya Original video lessons (forward-only, additive).
-- * lesson_videos: metadata for original, programmatically produced lessons (10 stage
--   lessons + original replacements for the 16 existing lessons).
-- * lesson_video_progress: per-student playback position and completion.
-- * Private Storage bucket 'lesson-media' (video + thumbnail). Captions are stored as
--   text in the row and served same-origin, so no cross-origin <track> is needed.
-- * A lesson can only be PUBLISHED when its media exists, captions are valid WebVTT,
--   QA passed and an admin recorded a review. No placeholder rows can go live.
-- No existing table, row or policy is changed or removed.

------------------------------------------------------------------------------
-- 1. Lesson metadata
------------------------------------------------------------------------------
create table if not exists public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,80}$'),
  kind text not null check (kind in ('stage','lesson')),
  stage smallint not null check (stage between 1 and 10),
  replaces_lesson_slug text check (replaces_lesson_slug is null or replaces_lesson_slug ~ '^[a-z0-9][a-z0-9-]{2,80}$'),
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '' check (char_length(description) <= 600),
  objectives jsonb not null default '[]'::jsonb check (jsonb_typeof(objectives) = 'array'),
  chapters jsonb not null default '[]'::jsonb check (jsonb_typeof(chapters) = 'array'),
  summary jsonb not null default '[]'::jsonb check (jsonb_typeof(summary) = 'array'),
  code_examples jsonb not null default '[]'::jsonb check (jsonb_typeof(code_examples) = 'array'),
  exercise jsonb check (exercise is null or jsonb_typeof(exercise) = 'object'),
  studio_href text check (studio_href is null or studio_href ~ '^/playground(/[a-z0-9-]+)?(\?[a-z0-9=&-]+)?$'),
  transcript text not null default '' check (char_length(transcript) <= 60000),
  captions_vtt text check (captions_vtt is null or (left(captions_vtt, 6) = 'WEBVTT' and char_length(captions_vtt) <= 200000)),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 3600),
  storage_provider text not null default 'supabase' check (storage_provider in ('supabase','r2')),
  video_path text check (video_path is null or video_path ~ '^[a-z0-9][a-z0-9-]{2,80}/[a-z0-9-]{6,64}/[a-z0-9._-]{1,60}\.mp4$'),
  thumbnail_path text check (thumbnail_path is null or thumbnail_path ~ '^[a-z0-9][a-z0-9-]{2,80}/[a-z0-9-]{6,64}/[a-z0-9._-]{1,60}\.(jpg|jpeg|png|webp)$'),
  narration text not null default 'none' check (narration in ('none','tts','human')),
  ai_generated boolean not null default true,
  production_notes text not null default '' check (char_length(production_notes) <= 2000),
  qa jsonb not null default '[]'::jsonb check (jsonb_typeof(qa) = 'array'),
  qa_passed boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lesson_videos_replacement_kind check (kind = 'lesson' or replaces_lesson_slug is null),
  -- Nothing empty or unchecked can be published.
  constraint lesson_videos_publishable check (
    status <> 'published' or (
      video_path is not null and thumbnail_path is not null and captions_vtt is not null
      and duration_seconds is not null and char_length(transcript) > 0
      and qa_passed and reviewed_at is not null and reviewed_by is not null and published_at is not null))
);
create unique index if not exists lesson_videos_replaces_published_idx
  on public.lesson_videos (replaces_lesson_slug) where status = 'published' and replaces_lesson_slug is not null;
create index if not exists lesson_videos_status_stage_idx on public.lesson_videos (status, stage);

create or replace function public.lesson_videos_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  -- QA result is derived from the checks, never typed in.
  new.qa_passed := jsonb_array_length(new.qa) > 0 and not exists (
    select 1 from jsonb_array_elements(new.qa) e where e ->> 'pass' = 'false');
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := now();
    if new.storage_provider = 'supabase' and (
      not exists (select 1 from storage.objects o where o.bucket_id = 'lesson-media' and o.name = new.video_path)
      or not exists (select 1 from storage.objects o where o.bucket_id = 'lesson-media' and o.name = new.thumbnail_path)) then
      raise exception 'Upload the video and thumbnail before publishing' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists lesson_videos_guard on public.lesson_videos;
create trigger lesson_videos_guard before insert or update on public.lesson_videos
  for each row execute function public.lesson_videos_guard();

create or replace function public.lesson_videos_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.lesson_videos;
begin
  r := coalesce(new, old);
  insert into public.admin_audit_events (actor_user_id, action, entity_type, entity_id, metadata)
  values (auth.uid(),
    case when tg_op = 'INSERT' then 'LESSON_VIDEO_CREATE' when tg_op = 'DELETE' then 'LESSON_VIDEO_DELETE'
         when new.status is distinct from old.status then 'LESSON_VIDEO_' || upper(new.status)
         when new.video_path is distinct from old.video_path then 'LESSON_VIDEO_REPLACE_MEDIA'
         else 'LESSON_VIDEO_UPDATE' end,
    'lesson_video', r.id, jsonb_build_object('slug', r.slug, 'status', r.status));
  return null;
end $$;
drop trigger if exists lesson_videos_audit on public.lesson_videos;
create trigger lesson_videos_audit after insert or update or delete on public.lesson_videos
  for each row execute function public.lesson_videos_audit();

alter table public.lesson_videos enable row level security;
drop policy if exists "lesson videos public read" on public.lesson_videos;
drop policy if exists "lesson videos admin read" on public.lesson_videos;
drop policy if exists "lesson videos admin insert" on public.lesson_videos;
drop policy if exists "lesson videos admin update" on public.lesson_videos;
drop policy if exists "lesson videos admin delete" on public.lesson_videos;
create policy "lesson videos public read" on public.lesson_videos for select to anon, authenticated using (status = 'published');
create policy "lesson videos admin read" on public.lesson_videos for select to authenticated using (public.has_role((select auth.uid()), 'admin'));
create policy "lesson videos admin insert" on public.lesson_videos for insert to authenticated with check (public.has_role((select auth.uid()), 'admin'));
create policy "lesson videos admin update" on public.lesson_videos for update to authenticated
  using (public.has_role((select auth.uid()), 'admin')) with check (public.has_role((select auth.uid()), 'admin'));
-- Only drafts and archived lessons can be deleted; published lessons are archived first.
create policy "lesson videos admin delete" on public.lesson_videos for delete to authenticated
  using (public.has_role((select auth.uid()), 'admin') and status <> 'published');
revoke all on public.lesson_videos from public, anon, authenticated;
grant select on public.lesson_videos to anon, authenticated;
grant insert, update, delete on public.lesson_videos to authenticated;
-- qa_passed and published_at are always recomputed by lesson_videos_guard.

------------------------------------------------------------------------------
-- 2. Playback progress
------------------------------------------------------------------------------
create table if not exists public.lesson_video_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.lesson_videos(id) on delete cascade,
  position_seconds numeric(8,2) not null default 0 check (position_seconds >= 0),
  furthest_seconds numeric(8,2) not null default 0 check (furthest_seconds >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
alter table public.lesson_video_progress enable row level security;
drop policy if exists "video progress owner read" on public.lesson_video_progress;
drop policy if exists "video progress owner delete" on public.lesson_video_progress;
create policy "video progress owner read" on public.lesson_video_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "video progress owner delete" on public.lesson_video_progress for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.lesson_video_progress from public, anon, authenticated;
grant select, delete on public.lesson_video_progress to authenticated;
-- Writes go through record_lesson_video_progress so completion cannot be faked by
-- jumping straight to the end: it needs 90% of the lesson actually reached in order.

create or replace function public.record_lesson_video_progress(p_video uuid, p_position numeric)
returns table (position_seconds numeric, furthest_seconds numeric, completed_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare uid uuid := auth.uid(); v public.lesson_videos; pos numeric; prev public.lesson_video_progress; furthest numeric;
begin
  if uid is null then raise exception 'Sign in to save progress' using errcode = '42501'; end if;
  perform public.consume_rate_limit('video_progress', 40, 60);
  select * into v from public.lesson_videos where id = p_video and status = 'published';
  if not found then raise exception 'Lesson not found' using errcode = 'P0002'; end if;
  pos := least(greatest(coalesce(p_position, 0), 0), v.duration_seconds);
  select * into prev from public.lesson_video_progress p where p.user_id = uid and p.video_id = p_video;
  -- "furthest" only grows by what could really have been watched since the last save (+ a 30 s allowance).
  furthest := greatest(coalesce(prev.furthest_seconds, 0),
    least(pos, coalesce(prev.furthest_seconds, 0) + extract(epoch from (now() - coalesce(prev.updated_at, now()))) * 2 + 30));
  insert into public.lesson_video_progress as lp (user_id, video_id, position_seconds, furthest_seconds, completed_at, updated_at)
  values (uid, p_video, pos, furthest, case when furthest >= v.duration_seconds * 0.9 then now() end, now())
  on conflict (user_id, video_id) do update set
    position_seconds = excluded.position_seconds,
    furthest_seconds = excluded.furthest_seconds,
    completed_at = coalesce(lp.completed_at, excluded.completed_at),
    updated_at = now();
  -- Mirror completion into the existing lesson checklist so dashboards count it.
  if furthest >= v.duration_seconds * 0.9 then
    insert into public.video_lesson_progress (user_id, lesson_slug) values (uid, coalesce(v.replaces_lesson_slug, v.slug))
    on conflict do nothing;
  end if;
  return query select p.position_seconds, p.furthest_seconds, p.completed_at from public.lesson_video_progress p where p.user_id = uid and p.video_id = p_video;
end $$;
revoke all on function public.record_lesson_video_progress(uuid, numeric) from public, anon;
grant execute on function public.record_lesson_video_progress(uuid, numeric) to authenticated;

------------------------------------------------------------------------------
-- 3. Private media bucket: admins upload; anyone may read media of PUBLISHED lessons
--    (the app hands out short-lived signed URLs). Drafts stay private.
------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-media', 'lesson-media', false, 52428800, array['video/mp4','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.lesson_media_readable(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role(auth.uid(), 'admin') or exists (
    select 1 from public.lesson_videos v where v.status = 'published' and p_name in (v.video_path, v.thumbnail_path));
$$;
revoke all on function public.lesson_media_readable(text) from public;
grant execute on function public.lesson_media_readable(text) to anon, authenticated;

drop policy if exists "lesson media read" on storage.objects;
drop policy if exists "lesson media admin insert" on storage.objects;
drop policy if exists "lesson media admin delete" on storage.objects;
create policy "lesson media read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'lesson-media' and public.lesson_media_readable(name));
create policy "lesson media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'lesson-media' and public.has_role((select auth.uid()), 'admin'));
create policy "lesson media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'lesson-media' and public.has_role((select auth.uid()), 'admin')
    and not exists (select 1 from public.lesson_videos v where v.status = 'published' and name in (v.video_path, v.thumbnail_path)));
-- No UPDATE policy: media is never overwritten in place. "Replace" uploads a new
-- versioned path, points the lesson at it, then removes the old object.
