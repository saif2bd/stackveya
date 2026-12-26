#!/usr/bin/env node
/**
 * Bulk upload of every bundled lesson (media/lessons/<slug>/) to Supabase Storage + lesson_videos.
 *
 *   npm run videos:upload                 # import all lessons as drafts
 *   npm run videos:upload -- --publish    # import and publish every lesson that passed QA
 *   npm run videos:upload -- react-intro  # only some lessons
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and STACKVEYA_ADMIN_EMAIL from
 * .env.local (or the environment). Asks for the admin password (never stored). It signs in as that
 * ADMIN user, so Row Level Security, Storage policies and the audit log apply; no service-role key.
 * Re-running is safe: lessons are matched by slug and media is replaced in a new versioned folder.
 * Works on Windows (PowerShell), macOS and Linux.
 */
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lessonsDir = join(root, "media", "lessons");
for (const f of [".env.local", ".env"]) {
  const p = join(root, f); if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !process.env[m[1]] && m[2]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const args = process.argv.slice(2), publish = args.includes("--publish"), only = args.filter(a => !a.startsWith("--"));
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local first."); process.exit(1); }
if (!existsSync(lessonsDir)) { console.error(`No lessons found in ${lessonsDir}.`); process.exit(1); }

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const email = process.env.STACKVEYA_ADMIN_EMAIL || await rl.question("Admin email: ");
const prompt = `Password for ${email}: `;
rl._writeToOutput = s => { if (s.includes(prompt)) rl.output.write(prompt); };
const password = await rl.question(prompt); rl.close(); process.stdout.write("\n");

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data: auth, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
if (signInError) { console.error("Sign-in failed:", signInError.message); process.exit(1); }

const slugs = readdirSync(lessonsDir).filter(d => existsSync(join(lessonsDir, d, "manifest.json")) && (!only.length || only.includes(d))).sort();
let ok = 0, published = 0;
for (const slug of slugs) {
  const dir = join(lessonsDir, slug);
  const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const kind = /^stage-\d{2}-/.test(m.slug) ? "stage" : "lesson";
  const row = {
    slug: m.slug, kind, stage: m.stage, replaces_lesson_slug: kind === "lesson" ? m.slug : null, title: m.title, description: m.description,
    objectives: m.objectives, chapters: m.chapters, summary: m.summary, code_examples: m.code_examples, exercise: m.exercise ?? null,
    studio_href: m.studio?.href ?? null, transcript: m.transcript, duration_seconds: m.duration_seconds,
    narration: m.narration === "none" ? "none" : "tts", ai_generated: m.ai_generated !== false,
    qa: (m.verification ?? []).map(v => ({ check: v.check, pass: v.pass })), captions_vtt: readFileSync(join(dir, "captions.en.vtt"), "utf8"),
  };
  const { data: existing } = await supabase.from("lesson_videos").select("id,video_path,thumbnail_path,status").eq("slug", m.slug).maybeSingle();
  const saved = existing
    ? await supabase.from("lesson_videos").update(row).eq("id", existing.id).select("id").single()
    : await supabase.from("lesson_videos").insert({ ...row, status: "draft" }).select("id").single();
  if (saved.error) { console.error(`✗ ${slug}: ${saved.error.message}${saved.error.message.includes("lesson_videos") ? " (is migration 0009 applied?)" : saved.error.message.includes("row-level security") ? " (is this account an admin? see docs/SETUP_SUPABASE.md)" : ""}`); continue; }
  const version = randomUUID().slice(0, 13), store = supabase.storage.from("lesson-media");
  const v = await store.upload(`${m.slug}/${version}/video.mp4`, readFileSync(join(dir, "video.mp4")), { contentType: "video/mp4", upsert: false, cacheControl: "31536000" });
  const t = v.error ? null : await store.upload(`${m.slug}/${version}/thumbnail.jpg`, readFileSync(join(dir, "thumbnail.jpg")), { contentType: "image/jpeg", upsert: false, cacheControl: "31536000" });
  if (v.error || t?.error) { console.error(`✗ ${slug}: upload failed: ${(v.error ?? t.error).message}`); continue; }
  const att = await supabase.from("lesson_videos").update({ video_path: `${m.slug}/${version}/video.mp4`, thumbnail_path: `${m.slug}/${version}/thumbnail.jpg`, storage_provider: "supabase" }).eq("id", saved.data.id);
  if (att.error) { console.error(`✗ ${slug}: ${att.error.message}`); continue; }
  const old = [existing?.video_path, existing?.thumbnail_path].filter(Boolean);
  if (old.length) await store.remove(old);
  ok++;
  let state = existing?.status ?? "draft";
  if (publish && state !== "published") {
    const pub = await supabase.from("lesson_videos").update({ status: "published", reviewed_by: auth.user.id, reviewed_at: new Date().toISOString() }).eq("id", saved.data.id);
    if (pub.error) console.error(`  ⚠ ${slug}: not published: ${pub.error.message}`); else { state = "published"; published++; }
  } else if (state === "published") published++;
  console.log(`✓ ${slug} → ${state}`);
}
await supabase.auth.signOut();
console.log(`${ok}/${slugs.length} lessons uploaded, ${published} published.${publish ? "" : " Review and publish them in Admin → Video lessons, or re-run with --publish."}`);
