import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chapterAt, formatTime, inCurriculumOrder, lessonHref, lessonKindFor, manifestSchema, manifestToRow, mediaPath, parseVtt, qaSummary, resumePoint, STUDIO_HREF, transcriptByChapter } from "@/lib/lesson-videos";
import { contentSecurityPolicy, mediaOrigins } from "@/lib/csp";
import { videos } from "@/content/videos";
import { workspaces } from "@/content/workspaces";

const vtt = `WEBVTT

1
00:00:00.000 --> 00:00:04.500
Welcome to Stage 6 of StackVeya.

2
00:00:04.500 --> 00:00:09.000
An API is a set of <b>rules</b>.

3
00:01:05.000 --> 00:01:10.250
Now we test it.
`;

const manifest = {
  slug: "react-intro", stage: 4, title: "Introduction to React", description: "d", objectives: ["a"], duration_seconds: 217,
  chapters: [{ title: "Introduction", start: 0 }, { title: "State", start: 60 }], studio: { label: "Code Studio", href: "/playground/code" },
  exercise: { title: "Build", studio: "Code Studio", steps: ["one"] }, summary: ["s"],
  code_examples: [{ title: "App", file: "App.jsx", lang: "js", code: "x", output: "<h2>Room A</h2>", executed: true }],
  transcript: "Hello", narration: "none", ai_generated: true, verification: [{ scene: 3, check: "ok", pass: true }, { scene: 4, check: "illustrative", pass: null }],
};

describe("lesson video helpers", () => {
  it("parses WebVTT cues and strips markup", () => {
    const cues = parseVtt(vtt);
    expect(cues).toHaveLength(3);
    expect(cues[1]).toEqual({ start: 4.5, end: 9, text: "An API is a set of rules." });
    expect(cues[2].start).toBe(65);
    expect(parseVtt("not a vtt")).toEqual([]);
  });
  it("groups the transcript by chapter and finds the current chapter", () => {
    const groups = transcriptByChapter(parseVtt(vtt), [{ title: "Intro", start: 0 }, { title: "Test", start: 60 }]);
    expect(groups.map(g => g.cues.length)).toEqual([2, 1]);
    expect(chapterAt([{ start: 0 }, { start: 60 }], 59)).toBe(0);
    expect(chapterAt([{ start: 0 }, { start: 60 }], 61)).toBe(1);
  });
  it("formats times and only offers useful resume points", () => {
    expect(formatTime(332)).toBe("5:32");
    expect(resumePoint(5, 300)).toBeNull();
    expect(resumePoint(150, 300)).toBe(150);
    expect(resumePoint(295, 300)).toBeNull();
  });
  it("validates renderer manifests and maps them to rows", () => {
    const m = manifestSchema.parse(manifest);
    const row = manifestToRow(m, vtt);
    expect(row.kind).toBe("lesson");
    expect(row.replaces_lesson_slug).toBe("react-intro");
    expect(row.studio_href).toBe("/playground/code");
    expect(row.narration).toBe("none");
    expect(manifestToRow({ ...m, slug: "stage-06-rest-apis" }, null).replaces_lesson_slug).toBeNull();
    expect(lessonKindFor("stage-06-rest-apis")).toBe("stage");
    expect(manifestSchema.safeParse({ ...manifest, studio: { label: "x", href: "https://evil.example" } }).success).toBe(false);
    expect(manifestSchema.safeParse({ ...manifest, slug: "../etc" }).success).toBe(false);
    expect(manifestSchema.safeParse({ ...manifest, transcript: "" }).success).toBe(false);
  });
  it("summarises QA (failed blocks, not-run is neutral)", () => {
    expect(qaSummary([{ pass: true }, { pass: null }])).toMatchObject({ ok: true, passed: 1, notRun: 1 });
    expect(qaSummary([{ pass: true }, { pass: false }]).ok).toBe(false);
    expect(qaSummary([]).ok).toBe(false);
  });
  it("builds versioned media paths and rejects traversal", () => {
    expect(mediaPath("react-intro", "1a2b3c4d-5e6f", "video.mp4")).toBe("react-intro/1a2b3c4d-5e6f/video.mp4");
    expect(() => mediaPath("../x", "1a2b3c4d", "video.mp4")).toThrow();
    expect(() => mediaPath("react-intro", "../../x", "video.mp4")).toThrow();
  });
  it("allows lesson media only from configured https origins in the CSP", () => {
    expect(mediaOrigins({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", LESSON_MEDIA_R2_PUBLIC_URL: "https://media.example.org/lessons" }))
      .toEqual(["https://abc.supabase.co", "https://media.example.org"]);
    expect(mediaOrigins({ NEXT_PUBLIC_SUPABASE_URL: "http://insecure.example", LESSON_MEDIA_R2_PUBLIC_URL: "javascript:alert(1)" })).toEqual([]);
    expect(contentSecurityPolicy({})).toContain("media-src 'self' data: blob:;");
  });
});

describe("lesson catalogue order and links", () => {
  it("orders stage lesson first, then that stage's topic lessons in catalogue order", () => {
    const list = [
      { slug: "react-intro", stage: 4, kind: "lesson" as const }, { slug: "stage-05-database", stage: 5, kind: "stage" as const },
      { slug: "google-ai-studio-frontend", stage: 4, kind: "lesson" as const }, { slug: "stage-04-frontend", stage: 4, kind: "stage" as const },
    ];
    expect(inCurriculumOrder(list).map(l => l.slug)).toEqual(["stage-04-frontend", "google-ai-studio-frontend", "react-intro", "stage-05-database"]);
  });
  it("keeps topic lessons on their existing page", () => {
    expect(lessonHref({ slug: "react-intro", replaces_lesson_slug: "react-intro" })).toBe("/videos/react-intro");
    expect(lessonHref({ slug: "stage-06-rest-apis", replaces_lesson_slug: null })).toBe("/videos/originals/stage-06-rest-apis");
  });
});

describe("StackVeya Original lesson scripts", () => {
  const dir = join(process.cwd(), "video-production/lessons");
  const files = readdirSync(dir).filter(f => f.endsWith(".mjs"));
  const sources = files.map(f => readFileSync(join(dir, f), "utf8"));
  const slugs = sources.map(s => /slug: "([a-z0-9-]+)"/.exec(s)?.[1]);
  it("covers all 10 stages and replaces all 16 existing lessons", () => {
    expect(files).toHaveLength(26);
    for (let n = 1; n <= 10; n++) expect(slugs.some(s => s?.startsWith(`stage-${String(n).padStart(2, "0")}-`)), `stage ${n}`).toBe(true);
    for (const v of videos) expect(slugs, v.slug).toContain(v.slug);
  });
  it("links every lesson to a real studio and includes objectives, summary and an exercise", () => {
    const hrefs = workspaces.map(w => w.href);
    for (const s of sources) {
      const href = /studio: \{ label: "[^"]+", href: "([^"]+)" \}/.exec(s)?.[1] ?? "";
      expect(STUDIO_HREF.test(href), href).toBe(true);
      expect(hrefs).toContain(href.split("?")[0]);
      expect(s).toMatch(/objectives: \[/);
      expect(s).toMatch(/kind: "summary"/);
      expect(s).toMatch(/exercise: \{ title:/);
    }
  });
  it("never embeds secrets or service-role keys in lesson code", () => {
    for (const s of sources) {
      expect(s).not.toMatch(/service_role|SUPABASE_SERVICE_ROLE|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}/);
    }
  });
});
