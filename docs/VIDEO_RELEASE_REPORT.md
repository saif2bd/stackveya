# StackVeya — AI-generated video learning system: release report

Date: 23 December 2026 · Branch `ui-enhancement` · Migration `0009_original_video_lessons.sql`

## 1. Summary

| Requirement | Status |
| --- | --- |
| Original videos for the 10 curriculum stages | **Rendered** (10 MP4s, 3:34–5:32 each) |
| Original replacements for all 16 existing lessons | **Rendered** (16 MP4s, 3:05–3:50 each) |
| Learning objectives, beginner explanations, animated diagrams, real code, step-by-step instructions, project examples, summary, exercise | In every lesson. The QA script checks objectives, chapters, summary and exercise. |
| Code executed with real output (no AI footage) | **Yes.** 91 executed checks pass across the 26 lessons (11 snippets that only run elsewhere are labelled "not run"). One lesson has one unverified example (see §5). |
| Natural English voice narration | **Blocked in this environment.** No TTS engine was available and none could be installed (network off). The videos are captions-only, and the site labels them that way. The pipeline supports Kokoro (Apache-2.0), macOS `say`, Piper or any cloud TTS (`docs/VIDEO_PRODUCTION.md` §4). |
| English subtitles | WebVTT for every lesson, plus an embedded `mov_text` track in each MP4. Captions are generated from the script and match the narration text exactly (checked). |
| Thumbnails, scripts, storyboards | Thumbnail, `storyboard.md`, contact sheet, transcript and manifest for every lesson. Scripts are in `video-production/lessons/`. |
| Hosting without the repo or Vercel bundle | Private Supabase Storage bucket `lesson-media` with signed URLs. Optional Cloudflare R2. `video-production/out/` is git-ignored, listed in `.vercelignore` and excluded from Next.js file tracing (verified in `.nft.json`). |
| Integrated player | Native controls (play/pause, volume, fullscreen), speed, captions, chapters, clickable transcript, resume, progress, completion, and tabs: Overview / Transcript / Code examples / Practice, with a link to the matching studio. |
| Backend metadata and progress | `lesson_videos`, `lesson_video_progress`, `record_lesson_video_progress()`, a publish gate and audit triggers |
| Admin upload / replace / manage / publish | Admin → Video lessons (import, review, publish, unpublish, archive, delete draft, versioned replace) and a bulk `upload.mjs` that signs in as an admin (no service-role key) |
| Transparent AI labelling | Shown on every lesson in the player, in MP4 metadata, on the frame footer ("AI-assisted, human-checked") and in the admin review screen |
| No empty players or fabricated URLs | Pages render an original only when a published row has resolvable media. The database refuses to publish without media, captions, transcript, passing QA and an admin review. Unpublished originals return 404. |
| Existing verified resources kept | Lessons without a published original are unchanged. When an original is published, the earlier videos remain as "Supplementary video references". |

## 2. Technology decision

Lessons are rendered programmatically. Each scene is HTML/SVG in the StackVeya design system, rendered by headless Chromium (Playwright) at 1920×1080. FFmpeg then encodes H.264/AAC with soft subtitles, using 0.3 s cross-dissolves between build steps.

* Every code example is executed while rendering: Node.js, PGlite (PostgreSQL), real HTTP servers, Git/npm, React, Tailwind CSS v4 and the Playwright test runner.
* Each output is checked against expected strings, and the render fails if an expected string is missing.
* No paid AI video service is used.
* Remotion was not needed: its free licence requires written permission for educational institutions.
* Manim does not fit UI and code content.

The full evaluation is in `docs/VIDEO_PRODUCTION.md` §2.

## 3. Rendered lessons (real `ffprobe` results, `video-production/qa.mjs`)

26 lessons · total 94:53 · 64.0 MB · all 1920×1080 H.264 + AAC + English subtitle track.

| Lesson | Stage | Length | Code checks passed / not run / failed |
| --- | --- | --- | --- |
| stage-01-website-planning | 1 | 4:32 | 2 / 0 / 0 |
| stage-02-prompt-engineering | 2 | 4:23 | 2 / 0 / 0 |
| stage-03-dev-environment | 3 | 3:50 | 6 / 0 / 0 |
| stage-04-frontend | 4 | 3:52 | 2 / 1 / 0 |
| stage-05-database | 5 | 3:37 | 7 / 0 / 0 |
| stage-06-rest-apis | 6 | 5:32 | 5 / 2 / 0 |
| stage-07-full-stack | 7 | 3:56 | 5 / 1 / 0 |
| stage-08-testing | 8 | 3:50 | 4 / 0 / 0 |
| stage-09-deployment | 9 | 3:34 | 3 / 0 / 0 |
| stage-10-professional | 10 | 3:47 | 3 / 1 / 0 |
| chatgpt-website-planning | 1 | 3:34 | 4 / 0 / 0 |
| figma-wireframing | 1 | 3:19 | 1 / 0 / 0 |
| better-prompts | 2 | 3:23 | 2 / 0 / 0 |
| google-ai-studio-intro | 2 | 3:18 | 3 / 0 / 0 |
| vscode-setup | 3 | 3:46 | 3 / 0 / 0 |
| git-github | 3 | 3:22 | 6 / 0 / 0 |
| google-ai-studio-frontend | 4 | 3:09 | 3 / 1 / 0 |
| react-intro | 4 | 3:37 | 5 / 0 / 0 |
| tailwind-intro | 4 | 3:24 | 4 / 0 / 0 |
| postgresql-intro | 5 | 3:05 | 4 / 0 / 0 |
| create-erd | 5 | 3:27 | 4 / 0 / 0 |
| node-express-intro | 6 | 3:10 | 1 / 1 / **1 (requires express)** |
| postman-api-testing | 6 | 3:05 | 3 / 1 / 0 |
| playwright-intro | 8 | 3:12 | 2 / 1 / 0 |
| deploy-vercel-render | 9 | 3:50 | 2 / 1 / 0 |
| github-actions-intro | 10 | 3:19 | 5 / 1 / 0 |

"Not run" covers snippets that only run elsewhere, and each is labelled on screen:

* a Postman test script (runs inside Postman);
* a GitHub Actions YAML file (runs on GitHub);
* a `render.yaml` blueprint (read by Render);
* code that the next scene executes.

25 of 26 lessons pass every QA check: length 3–8 min, 1080p H.264, AAC, embedded subtitles, valid and ordered WebVTT, captions ending within the video, captions equal to the narration, thumbnail and storyboard, objectives/chapters/summary/exercise, and no failed code checks.

Frames were reviewed visually on contact sheets. Readability fixes were made where code lines were too long.

## 4. Verification (all real runs, 23 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | 0 problems |
| `npm run typecheck` | pass |
| `npm test` (Vitest) | **162 passed** (13 files). The new `lesson-videos.test.ts` has 10 tests: VTT parsing, transcript grouping, resume rules, manifest validation and row mapping, QA summary, path traversal, CSP media origins, coverage of all 10 stages and 16 lessons, real studio links, no secrets in scripts. |
| `npm run test:db` (PostgreSQL 16) | **149 passed, 0 failed**, including 34 new scenarios for 0009 |
| `npm run build` | pass. `/videos` and the lesson pages use ISR (5 min). Admin and preview routes are dynamic. |
| `npm run check:bundle` | no secrets in client bundle |
| E2E (production build, Chromium) | **62 passed, 9 skipped, 0 failed.** The skips are the same as before: 8 need Supabase test credentials and 1 is the live StackBlitz test. The new tests cover the player with real media (duration, captions track with cues, speed, chapter seek, transcript seek, code output, studio link, resume after reload, HTTP Range 206, WebVTT), 404s for unpublished originals, captions and preview traversal, unchanged existing lessons, the admin-only area, and progress API validation. |
| axe (WCAG 2.x A/AA) on the player and all four tabs | no serious or critical violations. One issue was found and fixed: scrollable code blocks are now keyboard-focusable. |
| Clean extract | see §7 |

## 5. What remains blocked, and how to unblock it

1. **Voice narration.** Install Kokoro (`pip install kokoro soundfile`, plus `espeak-ng`) or use macOS `say`. Then run:
   `node video-production/render.mjs --tts=command --tts-command="python3 video-production/tts/kokoro_say.py {text} {out}"`
   Listen to one lesson before rendering all of them. These TTS paths could not be executed here.
2. **`node-express-intro`** has one Express example that was not executed (`express` was not installed, and there was no network). The lesson is marked `verified: false`, and the database will not publish it. To fix it: `npm install --prefix video-production`, then `node video-production/render.mjs node-express`.
3. **Live Supabase.** The following were verified only on local PostgreSQL with Supabase stand-ins, not on a live project:
   * Storage uploads from the admin screen;
   * signed URLs;
   * publishing;
   * progress saving.

   Next steps: back up, apply only `0009_original_video_lessons.sql`, import one lesson as a draft, publish it, and watch it as a student.
4. **Not tested:** Firefox and Safari playback, and R2 hosting (documented, not built into the admin screen).

## 6. Files

* Pipeline: `video-production/render.mjs`, `qa.mjs`, `upload.mjs`, `tts/kokoro_say.py`, `lessons/*.mjs` (26 scripts), `package.json`
* Database: `supabase/migrations/0009_original_video_lessons.sql`, `supabase/tests/0010_video_lessons_scenarios.sql`
* App:
  * libraries: `src/lib/lesson-videos.ts`, `lesson-videos-server.ts`, `lesson-preview.ts`, `csp.ts` (media-src);
  * player components: `src/components/video/original-lesson.tsx`, `original-lesson-card.tsx`, `src/components/admin/lesson-media-importer.tsx`;
  * public routes: `src/app/videos/{page.tsx,[slug]/page.tsx,originals/[slug],captions/[id],preview/[slug]}`;
  * admin and API routes: `src/app/admin/videos/*`, `src/app/api/lesson-video-progress/route.ts`;
  * stage pages: `src/app/learning-path/[slug]/page.tsx`.
* Config: `next.config.ts` (`outputFileTracingExcludes`), `.vercelignore`, `.gitignore`, `.env.example`, `playwright.config.ts`
* Docs: `docs/VIDEO_PRODUCTION.md`, this report, `docs/DATABASE.md`, `docs/SETUP_SUPABASE.md`, `docs/FRESH_DEPLOYMENT.md`, `README.md`
* Screenshots: `docs/screenshots/videos/` (player at 1440 and 390 px in every tab, plus thumbnails and contact sheets)

## 7. Clean extract

`stackveya-video-source.zip` was extracted into an empty folder. The following commands were then run there:

* `npm ci --offline`: 608 packages installed.
* `npm run lint`: 0 problems.
* `npm run typecheck`: pass.
* `npm test`: 162 passed.
* `npm run build`: pass.
* `node video-production/render.mjs s05`: rendered `stage-05-database` (3:37, 7 code checks).
* `node video-production/qa.mjs`: 1/1 lessons pass every check.

The ZIP contains no rendered media; videos are delivered separately and uploaded to Storage.
