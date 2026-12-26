import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { localLessons } from "@/lib/lesson-catalogue";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const id = z.union([z.uuid(), z.string().regex(/^local:[a-z0-9][a-z0-9-]{2,80}$/)]);
/** Bundled (local) lessons have no database row: completion goes to the lesson checklist (video_lesson_progress). */
const localLesson = (video: string) => video.startsWith("local:") ? localLessons().find(l => l.id === video) ?? null : undefined;

async function session() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return { supabase, user };
  } catch { return { supabase: null, user: null }; }
}

/** Resume position + completion for the signed-in student. */
export async function GET(request: NextRequest) {
  const video = id.safeParse(request.nextUrl.searchParams.get("video"));
  if (!video.success) return NextResponse.json({ error: "Unknown lesson" }, { status: 400, headers });
  const { supabase, user } = await session();
  if (!supabase || !user) return NextResponse.json({ signedIn: false }, { headers });
  const local = localLesson(video.data);
  if (local === null) return NextResponse.json({ error: "Unknown lesson" }, { status: 404, headers });
  if (local) {
    const slug = local.replaces_lesson_slug ?? local.slug;
    const { data } = await supabase.from("video_lesson_progress").select("completed_at").eq("user_id", user.id).eq("lesson_slug", slug).maybeSingle();
    return NextResponse.json({ signedIn: true, local: true, completed: !!data }, { headers });
  }
  const { data, error } = await supabase.from("lesson_video_progress").select("position_seconds,furthest_seconds,completed_at").eq("user_id", user.id).eq("video_id", video.data).maybeSingle();
  if (error) return NextResponse.json({ signedIn: true, error: "Progress is unavailable." }, { headers });
  return NextResponse.json({ signedIn: true, position: Number(data?.position_seconds ?? 0), completed: !!data?.completed_at }, { headers });
}

const body = z.object({ video: id, position: z.number().min(0).max(36000), furthest: z.number().min(0).max(36000).optional() });

/** Saves the playback position. Completion is decided by the database, not the browser. */
export async function POST(request: NextRequest) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid progress" }, { status: 400, headers });
  const { supabase, user } = await session();
  if (!supabase || !user) return NextResponse.json({ signedIn: false }, { status: 401, headers });
  const local = localLesson(parsed.data.video);
  if (local === null) return NextResponse.json({ error: "Lesson not found" }, { status: 404, headers });
  if (local) {
    // Resume position stays on the device; completion (90% watched in normal playback) is saved to the account.
    const done = (parsed.data.furthest ?? 0) >= (local.duration_seconds ?? Infinity) * 0.9;
    if (done) {
      const { error } = await supabase.from("video_lesson_progress").upsert({ user_id: user.id, lesson_slug: local.replaces_lesson_slug ?? local.slug, completed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_slug", ignoreDuplicates: true });
      if (error) return NextResponse.json({ error: "Could not save progress" }, { status: 500, headers });
    }
    return NextResponse.json({ signedIn: true, local: true, position: parsed.data.position, completed: done }, { headers });
  }
  const { data, error } = await supabase.rpc("record_lesson_video_progress", { p_video: parsed.data.video, p_position: parsed.data.position });
  if (error) {
    const status = error.code === "P0429" ? 429 : error.code === "P0002" ? 404 : 500;
    return NextResponse.json({ error: status === 429 ? "Too many updates" : status === 404 ? "Lesson not found" : "Could not save progress" }, { status, headers });
  }
  const row = (Array.isArray(data) ? data[0] : data) as { position_seconds: number; completed_at: string | null } | undefined;
  return NextResponse.json({ signedIn: true, position: Number(row?.position_seconds ?? parsed.data.position), completed: !!row?.completed_at }, { headers });
}
