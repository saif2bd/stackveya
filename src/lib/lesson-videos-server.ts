import "server-only";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { PUBLIC_COLUMNS, type LessonVideo } from "./lesson-videos";

/**
 * Read-only, cookie-less client for PUBLISHED lessons (RLS: anon may only read
 * published rows and their media). Keeps lesson pages cacheable. Uses the public
 * project URL and publishable key only — never a service-role key.
 */
function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createSupabase(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const SIGNED_URL_SECONDS = 60 * 60 * 6; // pages revalidate every 5 minutes, so links never expire while shown

export type PlayableLesson = LessonVideo & { videoUrl: string; thumbnailUrl: string; captionsUrl: string };

async function withMedia(rows: LessonVideo[]): Promise<PlayableLesson[]> {
  const supabase = publicClient();
  if (!supabase || !rows.length) return [];
  const r2 = process.env.LESSON_MEDIA_R2_PUBLIC_URL?.replace(/\/$/, "");
  const supaPaths = rows.filter(r => r.storage_provider === "supabase").flatMap(r => [r.video_path!, r.thumbnail_path!]);
  const signed = new Map<string, string>();
  if (supaPaths.length) {
    const { data } = await supabase.storage.from("lesson-media").createSignedUrls(supaPaths, SIGNED_URL_SECONDS);
    for (const d of data ?? []) if (d.signedUrl && d.path) signed.set(d.path, d.signedUrl);
  }
  const url = (r: LessonVideo, p: string | null) => !p ? null : r.storage_provider === "r2" ? (r2 ? `${r2}/${p}` : null) : signed.get(p) ?? null;
  // A lesson is only returned when every piece of media resolves: no empty players.
  return rows.flatMap(r => {
    const videoUrl = url(r, r.video_path), thumbnailUrl = url(r, r.thumbnail_path);
    return videoUrl && thumbnailUrl ? [{ ...r, videoUrl, thumbnailUrl, captionsUrl: `/videos/captions/${r.id}` }] : [];
  });
}

export async function publishedLessons(): Promise<PlayableLesson[]> {
  const supabase = publicClient(); if (!supabase) return [];
  try {
    const { data, error } = await supabase.from("lesson_videos").select(PUBLIC_COLUMNS).eq("status", "published").order("stage").order("kind", { ascending: false }).order("title");
    if (error || !data) return [];
    return withMedia(data as unknown as LessonVideo[]);
  } catch { return []; }
}

export async function publishedLesson(by: { slug?: string; replaces?: string; stageLesson?: number }): Promise<PlayableLesson | null> {
  const supabase = publicClient(); if (!supabase) return null;
  try {
    let q = supabase.from("lesson_videos").select(PUBLIC_COLUMNS).eq("status", "published").limit(1);
    q = by.slug ? q.eq("slug", by.slug) : by.stageLesson ? q.eq("kind", "stage").eq("stage", by.stageLesson) : q.eq("replaces_lesson_slug", by.replaces ?? "");
    const { data, error } = await q;
    if (error || !data?.length) return null;
    return (await withMedia(data as unknown as LessonVideo[]))[0] ?? null;
  } catch { return null; }
}

export async function publishedCaptions(id: string): Promise<string | null> {
  const supabase = publicClient(); if (!supabase) return null;
  try {
    const { data } = await supabase.from("lesson_videos").select("captions_vtt").eq("id", id).eq("status", "published").maybeSingle();
    return (data as { captions_vtt: string | null } | null)?.captions_vtt ?? null;
  } catch { return null; }
}
