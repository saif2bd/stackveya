"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { manifestSchema, manifestToRow, mediaPath } from "@/lib/lesson-videos";

const back = (path: string, kind: "message" | "error", text: string): never => redirect(`${path}?${new URLSearchParams({ [kind]: text })}`);
const refresh = (slug?: string, replaces?: string | null) => {
  revalidatePath("/admin/videos"); revalidatePath("/videos");
  if (replaces) revalidatePath(`/videos/${replaces}`);
  if (slug) revalidatePath(`/videos/originals/${slug}`);
  revalidatePath("/learning-path/[slug]", "page");
};

export type ImportResult = { ok: true; id: string; slug: string; version: string } | { ok: false; error: string };

/**
 * Step 1 of an import/replace: validate the renderer's manifest.json and captions, then create
 * or update the lesson's metadata (as a draft if new). Returns a fresh media version folder.
 */
export async function importLessonMetadata(manifestText: string, captionsText: string): Promise<ImportResult> {
  const { supabase } = await requireAdmin();
  if (manifestText.length > 400_000 || captionsText.length > 200_000) return { ok: false, error: "Files are too large." };
  let json: unknown; try { json = JSON.parse(manifestText); } catch { return { ok: false, error: "manifest.json is not valid JSON." }; }
  const parsed = manifestSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: `manifest.json is not a StackVeya lesson manifest (${parsed.error.issues[0]?.path.join(".") || "format"}).` };
  const vtt = captionsText.replace(/^\uFEFF/, "");
  if (!vtt.startsWith("WEBVTT")) return { ok: false, error: "Captions must be a WebVTT file (captions.en.vtt)." };
  const row = manifestToRow(parsed.data, vtt);
  const { data: existing } = await supabase.from("lesson_videos").select("id").eq("slug", row.slug).maybeSingle();
  const q = existing
    ? supabase.from("lesson_videos").update(row).eq("id", existing.id).select("id,slug").single()
    : supabase.from("lesson_videos").insert({ ...row, status: "draft" }).select("id,slug").single();
  const { data, error } = await q;
  if (error || !data) return { ok: false, error: error?.message.includes("lesson_videos") ? "Could not save the lesson. Is migration 0009 applied?" : "Could not save the lesson." };
  refresh(data.slug, row.replaces_lesson_slug);
  return { ok: true, id: data.id, slug: data.slug, version: randomUUID().slice(0, 13) };
}

const attachSchema = z.object({ id: z.uuid(), version: z.string().regex(/^[a-z0-9-]{6,64}$/), thumb: z.enum(["jpg", "png", "webp"]) });

/** Step 2: after the browser uploaded video + thumbnail to lesson-media/<slug>/<version>/, point the lesson at them. */
export async function attachLessonMedia(input: z.infer<typeof attachSchema>): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireAdmin();
  const parsed = attachSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid media details." };
  const { id, version, thumb } = parsed.data;
  const { data: lesson } = await supabase.from("lesson_videos").select("id,slug,replaces_lesson_slug,video_path,thumbnail_path").eq("id", id).single();
  if (!lesson) return { ok: false, error: "Lesson not found." };
  const video = mediaPath(lesson.slug, version, "video.mp4"), image = mediaPath(lesson.slug, version, `thumbnail.${thumb}`);
  const { data: files } = await supabase.storage.from("lesson-media").list(`${lesson.slug}/${version}`);
  const names = new Set((files ?? []).map(f => f.name));
  if (!names.has("video.mp4") || !names.has(`thumbnail.${thumb}`)) return { ok: false, error: "The uploaded files were not found in storage. Upload again." };
  const { error } = await supabase.from("lesson_videos").update({ video_path: video, thumbnail_path: image, storage_provider: "supabase" }).eq("id", id);
  if (error) return { ok: false, error: "Could not attach the media." };
  // Old versions are no longer referenced; remove them so storage does not grow with every replacement.
  const old = [lesson.video_path, lesson.thumbnail_path].filter((p): p is string => !!p && p !== video && p !== image);
  if (old.length) await supabase.storage.from("lesson-media").remove(old);
  refresh(lesson.slug, lesson.replaces_lesson_slug);
  return { ok: true };
}

const idSchema = z.object({ id: z.uuid() });

export async function publishLesson(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const parsed = idSchema.extend({ reviewed: z.literal("on") }).safeParse(Object.fromEntries(formData));
  const id = String(formData.get("id") ?? "");
  const path = `/admin/videos/${/^[0-9a-f-]{36}$/.test(id) ? id : ""}`;
  if (!parsed.success) back(path, "error", "Confirm that you watched the video and checked captions and code before publishing.");
  const { data: lesson } = await supabase.from("lesson_videos").select("slug,replaces_lesson_slug").eq("id", parsed.data!.id).single();
  const { error } = await supabase.from("lesson_videos").update({ status: "published", reviewed_by: user.id, reviewed_at: new Date().toISOString() }).eq("id", parsed.data!.id);
  if (error) back(path, "error", error.message.includes("Upload") ? "Upload the video and thumbnail before publishing." : error.message.includes("lesson_videos_publishable") ? "This lesson cannot be published yet: it needs media, captions, a transcript and passing QA checks." : error.message.includes("replaces_published") ? "Another published lesson already replaces this lesson. Archive it first." : "Could not publish the lesson.");
  refresh(lesson?.slug, lesson?.replaces_lesson_slug);
  back(path, "message", "Published. Students can watch it now.");
}

export async function setLessonStatus(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = idSchema.extend({ status: z.enum(["draft", "archived"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("/admin/videos", "error", "Invalid request.");
  const { id, status } = parsed.data!;
  const { data: lesson } = await supabase.from("lesson_videos").select("slug,replaces_lesson_slug").eq("id", id).single();
  const { error } = await supabase.from("lesson_videos").update({ status }).eq("id", id);
  if (error) back(`/admin/videos/${id}`, "error", "Could not change the status.");
  refresh(lesson?.slug, lesson?.replaces_lesson_slug);
  back(`/admin/videos/${id}`, "message", status === "draft" ? "Unpublished. The lesson is a draft again." : "Archived. It is hidden from students.");
}

export async function deleteLesson(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) back("/admin/videos", "error", "Invalid request.");
  const { data: lesson } = await supabase.from("lesson_videos").select("slug,status,video_path,thumbnail_path").eq("id", parsed.data!.id).single();
  if (!lesson) back("/admin/videos", "error", "Lesson not found.");
  if (lesson!.status === "published") back(`/admin/videos/${parsed.data!.id}`, "error", "Unpublish or archive the lesson before deleting it.");
  const { error } = await supabase.from("lesson_videos").delete().eq("id", parsed.data!.id);
  if (error) back(`/admin/videos/${parsed.data!.id}`, "error", "Could not delete the lesson.");
  const media = [lesson!.video_path, lesson!.thumbnail_path].filter((p): p is string => !!p);
  if (media.length) await supabase.storage.from("lesson-media").remove(media);
  refresh(lesson!.slug);
  back("/admin/videos", "message", "Draft deleted with its media.");
}
