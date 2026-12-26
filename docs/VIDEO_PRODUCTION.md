# StackVeya Original video lessons — how they work

StackVeya ships with **26 original video lessons**: one for each of the 10 curriculum stages, and one for each of the 16 topic lessons. Each lesson includes:

* a narrated MP4 (synthetic English voice, 1920×1080);
* English captions (WebVTT) that follow the voice sentence by sentence;
* a transcript;
* a thumbnail;
* a storyboard;
* a manifest with chapters, code examples (with their real output), a summary and an exercise.

## 1. Where the videos live

| Situation | Where videos come from | What you do |
| --- | --- | --- |
| **Local preview** (`npm ci`, copy `.env.example` to `.env.local`, `npm run dev`) | `media/lessons/<slug>/`, which is included in the release ZIP. The app streams it from `/media/lessons/<slug>/…`, with seeking (HTTP Range) supported. | Nothing. Every lesson page plays its video straight away. Supabase is not needed to watch. |
| **Production on Vercel** | The private Supabase Storage bucket `lesson-media`. The app hands out 6-hour signed links. | Once: apply migration 0009, then run `npm run videos:upload -- --publish` (see §4). |
| **Self-hosted `npm run build && npm start`** with `media/` present | Bundled files, unless a Supabase-published version exists | Nothing. |

The `LESSON_MEDIA_SOURCE` setting in `.env.local` controls this:

* `auto` (default): a lesson published on Supabase wins, and bundled lessons fill the gaps.
* `local`: only the bundled lessons are used.
* `supabase`: only lessons published on Supabase are used.

**Kept out of GitHub and the Vercel bundle:** `media/` is listed in `.gitignore` and `.vercelignore`, and is excluded from Next.js file tracing. Video files never go into your repository or a Vercel deployment.

**How each lesson is connected:** every lesson is matched by its slug.

* Stage lessons (`stage-01-…` to `stage-10-…`) appear on `/videos/originals/<slug>`, on the matching stage page (`/learning-path/<stage>` → Watch), and in the video library.
* The 16 topic lessons replace the earlier third-party videos on `/videos/<lesson>`. Those earlier videos stay available as optional "Supplementary video references".
* Previous/next links follow curriculum order: stage lesson first, then that stage's topic lessons.

**Unverified lessons are hidden.** Only lessons whose code checks all passed are shown. A lesson whose `manifest.json` has a failed check is hidden automatically.

## 2. Narration

The voice is **Kokoro-82M** (Apache-2.0 open model, voice `af_heart`, American English), run offline with `kokoro-onnx`. The renderer works like this:

* It synthesises each narration step sentence by sentence.
* It fits every visual step to the length of its audio, plus a short pause.
* It writes captions from the measured start and end of each sentence, so the captions stay in sync with the voice.
* Technical words get pronunciation help for the voice only (for example `Node.js` → "Node J S", `JSON` → "Jason"). Captions keep the original spelling.

Every lesson is labelled "Synthetic English voice · captions" in the player and in the MP4 metadata.

## 3. Re-rendering lessons (optional)

You only need this if you change a lesson script in `video-production/lessons/`.

**Windows (PowerShell):**

```powershell
winget install Gyan.FFmpeg                 # FFmpeg (open a new terminal afterwards)
winget install Python.Python.3.12          # Python 3.10+
winget install Git.Git                     # provides bash, used by Git/npm code examples
npx playwright install chromium            # browser that draws the frames
npm install --prefix video-production      # extra packages used by lesson code (Express)
npm run videos:voice                       # downloads the Kokoro voice model (~350 MB) from GitHub
python -m pip install kokoro-onnx soundfile
npm run videos:render -- --tts=kokoro      # all 26 lessons (about 4–5 minutes each on a laptop CPU)
npm run videos:render -- --tts=kokoro react-intro   # or only matching lessons
npm run videos:qa                          # checks every file (writes media/lessons/QA_REPORT.md)
```

**macOS / Linux:** the same commands. Install FFmpeg with `brew install ffmpeg` or `apt install ffmpeg`, and use `python3`.

**Other voice options:**

* `--tts=windows`: built-in Windows voices. No install needed, but less natural.
* `--tts=say`: macOS voices.
* `--tts=command --tts-command="… {text} {out}"`: any other engine.
* `--tts=none`: captions only.

Rendering always executes every code example. The output on screen is captured from that run. If an expected result is missing, the render fails.

## 4. Putting the lessons on Supabase (production)

1. Back up your database. Then apply only `supabase/migrations/0009_original_video_lessons.sql` (see `docs/SETUP_SUPABASE.md`). It is forward-only and only adds new things.
2. In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and (optionally) `STACKVEYA_ADMIN_EMAIL`.
3. Run:

   ```powershell
   npm run videos:upload -- --publish
   ```

   It asks for your admin password, then for each of the 26 lessons it:
   * uploads the video and thumbnail to `lesson-media/<slug>/<version>/`;
   * saves the metadata, captions, transcript, chapters, code and QA results;
   * publishes the lesson.

   It signs in as an admin, so RLS and the audit log apply. **No service-role key** is used. Running it again is safe: lessons are matched by slug, and media is replaced in a new folder.
4. On Vercel, set the same `NEXT_PUBLIC_SUPABASE_*` variables. Leave `LESSON_MEDIA_SOURCE` at `auto`.

Admins can also manage lessons one by one in **Admin → Video lessons**: import, review, publish, unpublish, archive, replace media or delete drafts. The database refuses to publish a lesson that is missing its video, thumbnail, captions, transcript or a review, or that has failed QA.

**Storage size:** the 26 lessons total roughly 150 MB. That fits the Supabase Free plan (1 GB storage, 50 MB per file). Egress is the limit to watch: 5 GB per month on Free. If views outgrow it, use Cloudflare R2 (no egress fees): set `LESSON_MEDIA_R2_PUBLIC_URL` and the lesson's `storage_provider` to `r2`.

## 5. Player

The player has:

* native controls: play/pause, volume and fullscreen;
* speed control (0.75×–2×);
* captions, on by default;
* chapters;
* a clickable transcript;
* resume from where you stopped (on the device, and on the account for Supabase lessons);
* completion at 90 % watched in normal playback, saved to the lesson checklist when signed in;
* tabs: Overview / Transcript / Code examples (real output) / Practice (exercise and a studio link);
* previous/next lesson links.

## 6. Files

* `video-production/lessons/*.mjs`: the 26 lesson scripts.
* `video-production/render.mjs`: the renderer. It uses Playwright Chromium for frames and FFmpeg for encoding, and runs the real code.
* `video-production/tts/kokoro_batch.py`: Kokoro narration.
* `video-production/setup-voice.mjs`: downloads the voice model.
* `video-production/qa.mjs`: checks every lesson file.
* `video-production/upload.mjs`: bulk upload and publish.
* `media/lessons/<slug>/`: the rendered lessons (shipped in the release ZIP).
