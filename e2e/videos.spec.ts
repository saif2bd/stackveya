import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The release ships 26 lessons in media/lessons/ (git-ignored). Without them (e.g. a fresh git clone in CI)
// the media tests are skipped and the site falls back to the earlier verified resources.
const bundled = existsSync(join(process.cwd(), "media", "lessons", "stage-06-rest-apis", "video.mp4"));

test.describe("Integrated StackVeya Original lessons", () => {
  test.skip(!bundled, "bundled lesson media not present (media/lessons)");

  test("stage lesson: narrated video, captions, chapters, speed, transcript, code, practice, resume, prev/next", async ({ page, request }) => {
    await page.goto("/videos/originals/stage-06-rest-apis");
    await expect(page.getByRole("heading", { level: 1, name: "Understanding REST APIs" })).toBeVisible();
    await expect(page.getByText("StackVeya Original Lesson")).toBeVisible();
    await expect(page.getByText(/AI-assisted script and visuals/)).toBeVisible();
    await expect(page.getByText("Synthetic English voice · captions")).toBeVisible();

    const video = page.getByTestId("lesson-video");
    await expect(video).toHaveAttribute("poster", "/media/lessons/stage-06-rest-apis/thumbnail.jpg");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 15000 }).toBeGreaterThanOrEqual(1);
    const duration = await video.evaluate((v: HTMLVideoElement) => v.duration);
    expect(duration).toBeGreaterThan(180);
    expect(duration).toBeLessThan(480);
    expect(await video.evaluate((v: HTMLVideoElement) => (v as HTMLVideoElement & { mozHasAudio?: boolean; webkitAudioDecodedByteCount?: number }).src || v.currentSrc)).toContain("/media/lessons/stage-06-rest-apis/video.mp4");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.cues?.length ?? 0), { timeout: 10000 }).toBeGreaterThan(10);

    await page.getByLabel("Speed").selectOption("1.5");
    expect(await video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1.5);

    await page.getByRole("button", { name: /Test the API/ }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(60);
    await video.evaluate((v: HTMLVideoElement) => v.pause());

    await page.getByRole("tab", { name: "Transcript" }).click();
    const transcript = page.getByTestId("lesson-transcript");
    await transcript.getByRole("button", { name: /Welcome to Stage 6/ }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeLessThan(5);
    await video.evaluate((v: HTMLVideoElement) => v.pause());

    await page.getByRole("tab", { name: "Code examples" }).click();
    await expect(page.getByRole("tabpanel").locator("pre", { hasText: "201 Created" }).first()).toBeVisible();
    await page.getByRole("tab", { name: "Practice" }).click();
    await expect(page.getByRole("link", { name: "Open API Studio" })).toHaveAttribute("href", "/playground/api");

    const pager = page.getByTestId("lesson-pager");
    await expect(pager.locator("a[rel=prev]")).toContainText("Stage 5");
    await expect(pager.locator("a[rel=next]")).toHaveAttribute("href", "/videos/node-express-intro");

    await video.evaluate((v: HTMLVideoElement) => { v.currentTime = 95; v.dispatchEvent(new Event("pause")); });
    await page.reload();
    await expect(page.getByRole("region", { name: "Resume lesson" })).toContainText("1:35");
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(95);

    const range = await request.get("/media/lessons/stage-06-rest-apis/video.mp4", { headers: { Range: "bytes=0-99" } });
    expect(range.status()).toBe(206);
    expect((await range.body()).length).toBe(100);
    expect((await (await request.get("/media/lessons/stage-06-rest-apis/captions.vtt")).text()).startsWith("WEBVTT")).toBe(true);
  });

  test("video library shows all ten stage lessons and every topic lesson as an original", async ({ page }) => {
    await page.goto("/videos");
    await expect(page.getByTestId("original-card")).toHaveCount(10);
    const topicCards = page.locator("li a[href^='/videos/']", { hasText: "StackVeya Original" });
    await expect(topicCards).toHaveCount(16);
    // every thumbnail actually loads
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.locator("img").evaluateAll(imgs => imgs.filter(i => (i as HTMLImageElement).src.includes("/media/lessons/") && (i as HTMLImageElement).naturalWidth === 0).length), { timeout: 15000 }).toBe(0);
    expect(await page.locator("img[src*='/media/lessons/']").count()).toBe(26);
  });

  test("topic lesson page plays its original, keeps earlier videos as optional references, and links on", async ({ page }) => {
    await page.goto("/videos/react-intro");
    await expect(page.getByTestId("original-lesson")).toBeVisible();
    await expect(page.getByTestId("lesson-video")).toHaveAttribute("poster", "/media/lessons/react-intro/thumbnail.jpg");
    await expect(page.locator("summary", { hasText: "Supplementary video references" })).toBeVisible();
    await expect(page.getByTestId("lesson-pager").locator("a[rel=prev]")).toHaveAttribute("href", "/videos/google-ai-studio-frontend");
  });

  test("every lesson page plays its own video", async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/videos");
    const hrefs = [...new Set([
      ...await page.getByTestId("original-card").evaluateAll(a => a.map(x => (x as HTMLAnchorElement).getAttribute("href")!)),
      ...await page.locator("li a[href^='/videos/']", { hasText: "StackVeya Original" }).evaluateAll(a => a.map(x => (x as HTMLAnchorElement).getAttribute("href")!)),
    ])];
    expect(hrefs).toHaveLength(26);
    for (const href of hrefs) {
      await page.goto(href);
      const video = page.getByTestId("lesson-video");
      await expect(video, href).toBeVisible();
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 15000, message: href }).toBeGreaterThanOrEqual(1);
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.cues?.length ?? 0), { timeout: 10000, message: href }).toBeGreaterThan(10);
    }
  });

  test("stage page links to its original lesson", async ({ page }) => {
    await page.goto("/learning-path/backend-development");
    await expect(page.getByTestId("original-card").first()).toHaveAttribute("href", "/videos/originals/stage-06-rest-apis");
  });
});

test.describe("Original lessons never show empty players", () => {
  test("unknown originals, captions and media are 404 (no traversal)", async ({ request }) => {
    expect((await request.get("/videos/originals/stage-99-nothing")).status()).toBe(404);
    expect((await request.get("/videos/originals/react-intro")).status()).toBe(404); // topic lessons live on /videos/<slug>
    expect((await request.get("/videos/captions/00000000-0000-0000-0000-000000000000")).status()).toBe(404);
    expect((await request.get("/media/lessons/nothing-here/video.mp4")).status()).toBe(404);
    expect((await request.get("/media/lessons/stage-06-rest-apis/manifest.json")).status()).toBe(404);
    expect((await request.get("/media/lessons/x/..%2F..%2Fpackage.json")).status()).toBe(404);
  });
  test("admin video management requires an admin", async ({ page }) => {
    await page.goto("/admin/videos");
    await expect(page).toHaveURL(/sign-in/);
  });
  test("progress API refuses bad input and signed-out writes", async ({ request }) => {
    expect((await request.get("/api/lesson-video-progress?video=nope")).status()).toBe(400);
    expect((await request.post("/api/lesson-video-progress", { data: { video: "local:stage-06-rest-apis", position: 10, furthest: 10 } })).status()).toBe(401);
    expect((await request.post("/api/lesson-video-progress", { data: { video: "x", position: -1 } })).status()).toBe(400);
  });
});
