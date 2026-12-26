# StackVeya — Ultimate release (integrated, narrated video lessons)

Date: 24 December 2026 · Package `stackveya-ultimate-release.zip` · Migrations 0001–0009 (no new migration in this release).

## 1. What changed in this release

| Area | Change |
| --- | --- |
| **Videos integrated** | All 26 StackVeya Original lessons ship in `media/lessons/<slug>/`, which contains the MP4, thumbnail, captions, transcript, storyboard and manifest. They play straight after `npm ci` → `Copy-Item .env.example .env.local` → `npm run dev`, with no import step. They are served by `/media/lessons/<slug>/<file>`, which supports HTTP Range so seeking works. |
| **Narration** | All 26 lessons now have a synthetic English voice: Kokoro-82M (Apache-2.0), voice `af_heart`, at a slightly slow, beginner-friendly pace. Captions are timed from the measured audio of each sentence. **No lesson is captions-only.** |
| **Express lesson fixed** | The `node-express-intro` lesson's Express API was started for real and tested: 200 for the list, 201 when creating a room, and 400 for invalid seats. Every lesson now passes all of its code checks. |
| **Lesson assignment** | The 10 stage lessons appear on `/videos/originals/<slug>`, on their stage page (Watch section) and in the video library. Each of the 16 topic lessons replaces the third-party video on its own `/videos/<lesson>` page, and the earlier verified videos stay as optional "Supplementary video references". |
| **Lesson navigation** | Previous/next lesson links follow curriculum order: the stage lesson first, then that stage's topic lessons. Each lesson has a **Try It Yourself** button that opens the matching studio, for example Stage 4 → Code Studio, ERD → Diagram Studio exercise, SQL → Database Studio, REST → API Studio, Git → Git Workspace. |
| **Progress** | Resume works on the device for everyone. When a student is signed in, watching 90 % of a lesson in normal playback marks it complete in the lesson checklist. Lessons published to Supabase keep the server-side progress rules from migration 0009. |
| **Production** | `npm run videos:upload -- --publish` signs in as an admin (password prompt, no service-role key). It then uploads all 26 lessons to the private Supabase Storage bucket and publishes them. Running it again is safe. `media/` is never committed or deployed: it is in `.gitignore` and `.vercelignore`, and Next.js file tracing excludes it (checked in `.nft.json`). |
| **Homepage** | The hero now reads "Learn by Doing. / Build with Confidence.". The stats are 10 learning stages, 11 development studios and 19 PBL milestones. There is a six-step "Learn, watch, practise, build, test, submit" section, and a new featured project examples section. |
| **Navigation** | The main menu is Home · Learn · Tools · Workspace · Projects · Resources · About. "Learn" stays highlighted on the roadmap, stage, video and software engineering pages. |
| **Workspace** | The 11 studios are grouped into the four requested categories: Design & Planning, Development, Professional Tools, and Quality & Delivery. |
| **Admin** | The Video lessons page now shows the bundled lessons and the one-line bulk upload command. Import, review, publish, unpublish, archive and replace still work as before. |
| **Fixes** | The site proxy no longer runs a Supabase session refresh on every video range request. The lesson "back" link no longer runs into the stage label on mobile. Thumbnail labels are no longer duplicated. Scrollable code blocks are keyboard-focusable. |

## 2. Lesson QA (`npm run videos:qa`, real `ffprobe` and `ffmpeg` measurements)

**26/26 lessons pass every check.** In total there are 92:41 of video (124 MB), each lesson 3:05–5:09, all 1920×1080 H.264 with AAC.

Each lesson was checked for:

* narration that can be heard: mean loudness is between −23.0 and −23.3 dB in every lesson;
* embedded English subtitles;
* valid WebVTT, in order and ending within the video;
* captions that match the narration text exactly;
* a thumbnail and storyboard;
* objectives, chapters, a summary and an exercise;
* no failed code checks.

The full table is in `media/lessons/QA_REPORT.md`.

**Caption timing:** I spot-checked it with silence detection on Stage 6. Each caption starts within about 0.03 s of its sentence's audio.

**Not verified by ear:** I could not listen to the narration. Pronunciation of technical terms was helped with a respelling list (for example "Node J S", "Soopa-base", "Jason"). Please watch a few lessons before the demonstration and tell me about any word that sounds wrong; that lesson can be re-rendered in about 4 minutes.

## 3. Test results (all real runs, 24 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | 0 problems |
| `npm run typecheck` | pass |
| `npm test` | **164 passed** (13 files) |
| `npm run test:db` (PostgreSQL 16) | **149 passed, 0 failed** |
| `npm run build` | pass |
| `npm run check:bundle` | no secrets in client JavaScript |
| `npm run test:e2e` (production build, Chromium) | **65 passed, 9 skipped, 0 failed** |

The new E2E tests:

* play all 26 lesson pages, each with metadata and more than 10 caption cues loaded;
* check the Stage 6 lesson in full: narration label, 3–8 minute duration, captions track, speed, chapter seek, transcript seek, code output, Try It/studio link, previous/next, resume after reload, Range 206 and WebVTT;
* check the library shows 10 stage cards and 16 topic cards, and that every thumbnail loads;
* check the topic page keeps its supplementary references;
* check the stage page card;
* check that unknown lessons, manifests and path traversal return 404;
* check admin protection and progress API validation.

The 9 skipped tests are the same ones as before: 8 need Supabase test credentials, and 1 needs live StackBlitz.

The axe accessibility audit (WCAG 2.x A/AA) passes on the homepage, the roadmap, stage pages, all studios, the video library, a stage lesson in all four tabs, and a topic lesson.

Layout was checked at 1440, 768 and 390 px for these pages: home, roadmap, Stage 4, video library, Stage 4 lesson, React lesson, workspace and About. No page has horizontal overflow. Screenshots are in `docs/screenshots/final/`.

The clean extraction test is described in §5.

## 4. Supervisor demonstration path

These steps are verified locally without Supabase:

1. `/`
2. Learn → Roadmap
3. Stage 3 and Stage 4 (`/learning-path/development-environment`, `/learning-path/frontend-development`) → Watch
4. Play "Frontend Development Fundamentals"
5. Try It Yourself → Code Studio (HTML/CSS/JS)
6. Diagram Studio (use case or ERD exercise)
7. Database Studio (run SQL)
8. Projects (PBL roadmap)
9. About

Student and lecturer journeys need a configured Supabase project (see §6).

## 5. Clean extraction (Linux, from the delivered ZIP)

`npm ci` installed 608 packages, `.env.example` was copied to `.env.local` (no values filled in), and `npm run dev` was started. The results are in the delivery message.

Windows itself could not be tested here. The lockfile includes the Windows builds of Next.js (SWC), esbuild, sharp, lightningcss and the Tailwind engine.

## 6. External configuration that is still needed

* **Supabase** (for sign-in, saving work, classes, admin pages and account progress):
  1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
  2. Back up the database.
  3. Apply only the missing migrations, which is 0009 if your database is on 0008 (`docs/SETUP_SUPABASE.md`).
  4. Grant your account the admin role.
* **Production videos:** run `npm run videos:upload -- --publish` once.
* **Personal email addresses:** they are kept in `src/content/developers.ts` but stay hidden (`SHOW_PERSONAL_EMAILS = false`). Set it to `true` to show them. Student IDs are not shown because there are none in the project data, and I did not invent any.

## 7. What was not done in this release

These items from the master prompt were left out on purpose, because the supervisor demo is close and large rewrites would be risky:

* a full Technology Library comparison redesign;
* new diagram types beyond the existing set;
* a dashboard rebuild;
* renaming the lesson tabs to Watch/Resources/Complete.

The existing working versions of all of these are kept.
