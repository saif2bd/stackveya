import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inCurriculumOrder, manifestSchema, manifestToRow, parseVtt, SLUG, type Cue, type LessonVideo } from "./lesson-videos";
import { publishedCaptions, publishedLessons, type PlayableLesson } from "./lesson-videos-server";

/**
 * One catalogue of StackVeya Original lessons for every page.
 *
 *  - "local": lessons bundled in media/lessons/<slug>/ (shipped in the release ZIP, git-ignored).
 *    Served by /media/lessons/<slug>/<file>, so they play right after `npm ci && npm run dev`.
 *  - "supabase": lessons an admin published (media in the private lesson-media bucket).
 *
 * LESSON_MEDIA_SOURCE = auto (default) | local | supabase. In "auto", a published Supabase lesson
 * wins, and bundled lessons fill the gaps. Vercel deployments never contain media/ (.vercelignore,
 * file-tracing excludes), so production uses Supabase after `npm run videos:upload`.
 */
export type CatalogueLesson = PlayableLesson & { source: "local" | "supabase" };

export const MEDIA_ROOT = () => join(/*turbopackIgnore: true*/ process.cwd(), "media", "lessons");
export const mediaSource = () => { const v = process.env.LESSON_MEDIA_SOURCE?.trim(); return v === "local" || v === "supabase" ? v : "auto"; };
export const localMediaAllowed = () => mediaSource() !== "supabase";
export const LOCAL_FILES = { "video.mp4": ["video.mp4", "video/mp4"], "thumbnail.jpg": ["thumbnail.jpg", "image/jpeg"], "captions.vtt": ["captions.en.vtt", "text/vtt; charset=utf-8"], "transcript.txt": ["transcript.txt", "text/plain; charset=utf-8"] } as const;

function readLocal(slug: string): CatalogueLesson | null {
  const dir = join(MEDIA_ROOT(), slug);
  try {
    if (!SLUG.test(slug) || !existsSync(join(dir, "video.mp4")) || !existsSync(join(dir, "thumbnail.jpg")) || !existsSync(join(dir, "captions.en.vtt"))) return null;
    const parsed = manifestSchema.safeParse(JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")));
    if (!parsed.success || parsed.data.slug !== slug) return null;
    if (parsed.data.verified === false || parsed.data.verification.some(v => v.pass === false)) return null; // unverified code never reaches students
    const row = manifestToRow(parsed.data, null);
    const base = `/media/lessons/${slug}`;
    const lesson: LessonVideo = {
      ...row, id: `local:${slug}`, status: "published", storage_provider: "supabase", video_path: null, thumbnail_path: null,
      qa_passed: true, reviewed_at: null, published_at: null, updated_at: new Date(0).toISOString(),
    } as LessonVideo;
    return { ...lesson, source: "local", videoUrl: `${base}/video.mp4`, thumbnailUrl: `${base}/thumbnail.jpg`, captionsUrl: `${base}/captions.vtt` };
  } catch { return null; }
}

export function localLessons(): CatalogueLesson[] {
  if (!localMediaAllowed() || !existsSync(MEDIA_ROOT())) return [];
  return readdirSync(MEDIA_ROOT()).map(readLocal).filter((l): l is CatalogueLesson => !!l);
}

export async function allLessons(): Promise<CatalogueLesson[]> {
  const remote = mediaSource() === "local" ? [] : (await publishedLessons()).map(l => ({ ...l, source: "supabase" as const }));
  const taken = new Set(remote.map(l => l.slug));
  return inCurriculumOrder([...remote, ...localLessons().filter(l => !taken.has(l.slug))]);
}

export async function findLesson(by: { slug?: string; replaces?: string; stageLesson?: number }) {
  const list = await allLessons();
  const lesson = list.find(l => by.slug ? l.slug === by.slug : by.stageLesson ? l.kind === "stage" && l.stage === by.stageLesson : l.replaces_lesson_slug === by.replaces) ?? null;
  if (!lesson) return null;
  const i = list.indexOf(lesson);
  return { lesson, previous: list[i - 1] ?? null, next: list[i + 1] ?? null };
}

export async function lessonCues(lesson: CatalogueLesson): Promise<Cue[]> {
  if (lesson.source === "local") {
    try { return parseVtt(readFileSync(join(MEDIA_ROOT(), lesson.slug, "captions.en.vtt"), "utf8")); } catch { return []; }
  }
  return parseVtt((await publishedCaptions(lesson.id)) ?? "");
}

export { lessonHref } from "./lesson-videos";
