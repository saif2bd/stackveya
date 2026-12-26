#!/usr/bin/env node
/**
 * Checks every lesson in media/lessons (npm run videos:qa) and writes QA_REPORT.md + qa.json there.
 * Uses ffprobe on the real files; nothing is assumed.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "media", "lessons");
const probe = f => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,sample_rate", "-of", "json", f], { encoding: "utf8" }));
const sec = t => { const [h, m, s] = t.split(":"); return Number(h) * 3600 + Number(m) * 60 + Number(s); };
const rows = [];
for (const slug of readdirSync(out).filter(d => existsSync(join(out, d, "manifest.json"))).sort()) {
  const dir = join(out, slug), m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const p = probe(join(dir, "video.mp4"));
  const v = p.streams.find(s => s.codec_type === "video"), a = p.streams.find(s => s.codec_type === "audio"), sub = p.streams.find(s => s.codec_type === "subtitle");
  const duration = Number(p.format.duration);
  const vtt = readFileSync(join(dir, "captions.en.vtt"), "utf8");
  const cues = [...vtt.matchAll(/(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})/g)].map(x => [sec(x[1]), sec(x[2])]);
  const ordered = cues.every((c, i) => c[0] < c[1] && (i === 0 || c[0] >= cues[i - 1][0] - 0.001));
  const squash = t => t.replace(/\s+/g, "");
  const captionText = vtt.split("\n").filter(l => l && !/^\d+$/.test(l) && !l.includes("-->") && l !== "WEBVTT").join(" ");
  const splitToken = /(^|\n)\S*\.\n\d\d:/.test(vtt) && /[a-z]\.\n[^\n]*-->[^\n]*\n[a-z]/.test(vtt); // a caption that ends mid-word like "Node." / "js"
  const loud = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", join(dir, "video.mp4"), "-vn", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const meanDb = Number(/mean_volume: (-?[\d.]+) dB/.exec(loud.stderr ?? "")?.[1] ?? NaN);
  const checks = {
    "narration audible (or labelled captions-only)": m.narration === "none" ? true : meanDb !== null && meanDb > -35,
    "length 3–8 min": duration >= 180 && duration <= 480,
    "1920×1080 H.264": v?.codec_name === "h264" && v.width === 1920 && v.height === 1080,
    "AAC audio track": a?.codec_name === "aac",
    "embedded English subtitles": sub?.codec_name === "mov_text",
    "WebVTT captions valid and in order": vtt.startsWith("WEBVTT") && cues.length > 20 && ordered,
    "captions end within the video": cues.length > 0 && cues[cues.length - 1][1] <= duration + 0.5,
    "captions = full narration": squash(captionText) === squash(readFileSync(join(dir, "transcript.txt"), "utf8")) && !splitToken,
    "thumbnail + storyboard": existsSync(join(dir, "thumbnail.jpg")) && existsSync(join(dir, "storyboard.md")) && existsSync(join(dir, "contact-sheet.jpg")),
    "objectives, chapters, summary, exercise": m.objectives.length >= 3 && m.chapters.length >= 3 && m.summary.length >= 3 && !!m.exercise,
    "no failed code checks": m.verification.every(c => c.pass !== false),
  };
  rows.push({ meanDb, slug, stage: m.stage, title: m.title, duration: Math.round(duration), sizeMB: +(statSync(join(dir, "video.mp4")).size / 1048576).toFixed(1), cues: cues.length, executed: m.verification.filter(c => c.pass === true).length, notRun: m.verification.filter(c => c.pass === null).length, failed: m.verification.filter(c => c.pass === false).map(c => c.check), narration: m.narration, checks });
}
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const names = Object.keys(rows[0]?.checks ?? {});
const md = [`# Rendered lesson QA (${new Date().toISOString().slice(0, 10)})`, "", `${rows.length} lessons · total ${fmt(rows.reduce((a, r) => a + r.duration, 0))} · ${rows.reduce((a, r) => a + r.sizeMB, 0).toFixed(1)} MB`, "",
  "| Lesson | Stage | Length | MB | Caption cues | Code checks passed | Not run | Failed | Narration | Mean loudness | All checks |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map(r => `| ${r.slug} | ${r.stage} | ${fmt(r.duration)} | ${r.sizeMB} | ${r.cues} | ${r.executed} | ${r.notRun} | ${r.failed.join("; ") || "0"} | ${r.narration === "none" ? "captions only" : "voice"} | ${Number.isFinite(r.meanDb) ? r.meanDb.toFixed(1) + " dB" : "—"} | ${Object.values(r.checks).every(Boolean) ? "✓" : "✗ " + Object.entries(r.checks).filter(([, ok]) => !ok).map(([k]) => k).join(", ")} |`),
  "", "Checks per lesson: " + names.join(" · ")].join("\n");
writeFileSync(join(out, "QA_REPORT.md"), md + "\n"); writeFileSync(join(out, "qa.json"), JSON.stringify(rows, null, 2));
console.log(md);
const bad = rows.filter(r => !Object.values(r.checks).every(Boolean));
console.log(`\n${rows.length - bad.length}/${rows.length} lessons pass every check.`);
