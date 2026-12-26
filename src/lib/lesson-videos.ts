import { z } from "zod";
import { videos } from "@/content/videos";

/**
 * StackVeya Original lessons: shared types and pure helpers (no I/O).
 * Rendered by video-production/render.mjs, uploaded by an admin, stored in
 * public.lesson_videos (migration 0009) with media in the private 'lesson-media' bucket.
 */

export const SLUG = /^[a-z0-9][a-z0-9-]{2,80}$/;
export const STUDIO_HREF = /^\/playground(\/[a-z0-9-]+)?(\?[a-z0-9=&-]+)?$/;

const chapter = z.object({ title: z.string().min(1).max(120), start: z.number().min(0).max(3600) });
const codeExample = z.object({
  title: z.string().max(160).optional().default(""),
  file: z.string().max(160).optional().default(""),
  lang: z.string().max(20).optional().default("text"),
  code: z.string().max(20000),
  output: z.string().max(20000).nullable().optional().default(null),
  executed: z.boolean().optional().default(false),
});
const check = z.object({ scene: z.number().int().optional(), check: z.string().max(300), pass: z.boolean().nullable() });
export const exerciseSchema = z.object({ title: z.string().min(1).max(160), studio: z.string().max(80), steps: z.array(z.string().max(300)).max(10) });

/** manifest.json written by the renderer. Validated before anything is stored. */
export const manifestSchema = z.object({
  slug: z.string().regex(SLUG),
  stage: z.number().int().min(1).max(10),
  title: z.string().min(3).max(140),
  description: z.string().max(600).default(""),
  objectives: z.array(z.string().max(300)).max(10).default([]),
  duration_seconds: z.number().int().min(1).max(3600),
  chapters: z.array(chapter).max(40).default([]),
  studio: z.object({ label: z.string().max(80), href: z.string().regex(STUDIO_HREF) }).nullable().optional(),
  exercise: exerciseSchema.nullable().optional(),
  summary: z.array(z.string().max(300)).max(12).default([]),
  code_examples: z.array(codeExample).max(20).default([]),
  transcript: z.string().min(1).max(60000),
  narration: z.enum(["none", "say", "piper", "tts", "human"]).default("none"),
  ai_generated: z.boolean().default(true),
  verification: z.array(check).max(60).default([]),
  verified: z.boolean().optional(),
});
export type LessonManifest = z.infer<typeof manifestSchema>;

/** Slugs of the 16 existing lessons, so a stage-NN lesson is never mistaken for a replacement. */
export const lessonKindFor = (slug: string): "stage" | "lesson" => (/^stage-\d{2}-/.test(slug) ? "stage" : "lesson");

export type LessonVideo = {
  id: string; slug: string; kind: "stage" | "lesson"; stage: number; replaces_lesson_slug: string | null;
  title: string; description: string; objectives: string[]; chapters: { title: string; start: number }[];
  summary: string[]; code_examples: z.infer<typeof codeExample>[]; exercise: z.infer<typeof exerciseSchema> | null;
  studio_href: string | null; transcript: string; duration_seconds: number | null; narration: "none" | "tts" | "human";
  ai_generated: boolean; storage_provider: "supabase" | "r2"; video_path: string | null; thumbnail_path: string | null;
  status: "draft" | "published" | "archived"; qa: { check: string; pass: boolean | null }[]; qa_passed: boolean;
  reviewed_at: string | null; published_at: string | null; updated_at: string; captions_vtt?: string | null;
};

/** Columns safe to send to visitors (captions are served by their own route). */
export const PUBLIC_COLUMNS = "id,slug,kind,stage,replaces_lesson_slug,title,description,objectives,chapters,summary,code_examples,exercise,studio_href,transcript,duration_seconds,narration,ai_generated,storage_provider,video_path,thumbnail_path,status,qa,qa_passed,reviewed_at,published_at,updated_at";

/** Map a validated manifest to lesson_videos columns (metadata only; media paths are set on upload). */
export function manifestToRow(m: LessonManifest, captionsVtt: string | null) {
  const kind = lessonKindFor(m.slug);
  return {
    slug: m.slug, kind, stage: m.stage, replaces_lesson_slug: kind === "lesson" ? m.slug : null,
    title: m.title, description: m.description, objectives: m.objectives, chapters: m.chapters, summary: m.summary,
    code_examples: m.code_examples, exercise: m.exercise ?? null, studio_href: m.studio?.href ?? null,
    transcript: m.transcript, duration_seconds: m.duration_seconds,
    narration: m.narration === "none" ? "none" as const : m.narration === "human" ? "human" as const : "tts" as const,
    ai_generated: m.ai_generated, qa: m.verification.map(v => ({ check: v.check, pass: v.pass })),
    ...(captionsVtt !== null ? { captions_vtt: captionsVtt } : {}),
  };
}

export function qaSummary(qa: { pass: boolean | null }[]) {
  const passed = qa.filter(q => q.pass === true).length, failed = qa.filter(q => q.pass === false).length, notRun = qa.filter(q => q.pass === null).length;
  return { passed, failed, notRun, ok: qa.length > 0 && failed === 0 };
}

/** Versioned storage paths: replacing media never overwrites a file another lesson may reference. */
export function mediaPath(slug: string, version: string, file: "video.mp4" | "thumbnail.jpg" | "thumbnail.png" | "thumbnail.webp") {
  if (!SLUG.test(slug) || !/^[a-z0-9-]{6,64}$/.test(version)) throw new Error("Invalid media path");
  return `${slug}/${version}/${file}`;
}

export type Cue = { start: number; end: number; text: string };
const ts = (s: string) => { const p = s.trim().split(":").map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };

/** Minimal WebVTT parser (cue timings + text) for the interactive transcript. */
export function parseVtt(vtt: string): Cue[] {
  if (!vtt.startsWith("WEBVTT")) return [];
  const cues: Cue[] = [];
  for (const block of vtt.replace(/\r/g, "").split(/\n\n+/)) {
    const lines = block.split("\n"); const i = lines.findIndex(l => l.includes("-->"));
    if (i < 0) continue;
    const [a, b] = lines[i].split("-->");
    const text = lines.slice(i + 1).join(" ").replace(/<[^>]+>/g, "").trim();
    if (text) cues.push({ start: ts(a), end: ts(b.trim().split(/\s/)[0]), text });
  }
  return cues;
}

/** Group short caption cues into readable transcript paragraphs per chapter. */
export function transcriptByChapter(cues: Cue[], chapters: { title: string; start: number }[]) {
  const ch = chapters.length ? [...chapters].sort((a, b) => a.start - b.start) : [{ title: "Transcript", start: 0 }];
  return ch.map((c, i) => ({ ...c, cues: cues.filter(q => q.start >= c.start - 0.01 && (i === ch.length - 1 || q.start < ch[i + 1].start - 0.01)) }));
}

export function chapterAt(chapters: { start: number }[], t: number) {
  let idx = -1; chapters.forEach((c, i) => { if (t + 0.25 >= c.start) idx = i; }); return idx;
}

export function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec)); const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Resume only when it is useful: not in the first 10 s and not in the last 5%. */
export function resumePoint(position: number | null | undefined, duration: number | null | undefined) {
  if (!position || !duration) return null;
  return position > 10 && position < duration * 0.95 ? position : null;
}

export const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

const orderIndex = new Map(videos.map((v, i) => [v.slug, i]));
/** Curriculum order: by stage; the stage lesson first, then that stage's topic lessons in catalogue order. */
export function inCurriculumOrder<T extends Pick<LessonVideo, "slug" | "stage" | "kind">>(list: T[]): T[] {
  return [...list].sort((a, b) => a.stage - b.stage || (a.kind === b.kind ? (orderIndex.get(a.slug) ?? 99) - (orderIndex.get(b.slug) ?? 99) : a.kind === "stage" ? -1 : 1));
}

/** Where a lesson lives on the site: topic lessons keep their /videos/<lesson> page. */
export const lessonHref = (l: Pick<LessonVideo, "slug" | "replaces_lesson_slug">) => l.replaces_lesson_slug ? `/videos/${l.replaces_lesson_slug}` : `/videos/originals/${l.slug}`;
