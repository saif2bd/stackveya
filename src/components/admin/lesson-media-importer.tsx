"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { attachLessonMedia, importLessonMetadata } from "@/app/admin/videos/actions";

const MAX_VIDEO = 50 * 1024 * 1024; // matches the lesson-media bucket limit (Supabase free plan maximum)
const MAX_IMAGE = 5 * 1024 * 1024;

/**
 * Imports one rendered lesson folder (video-production/out/<slug>/): manifest.json, captions.en.vtt,
 * video.mp4 and thumbnail.jpg. Media goes straight from the browser to the private bucket with the
 * admin's own session (Storage policies allow admins only); metadata is validated on the server.
 */
export function LessonMediaImporter({ expectSlug }: { expectSlug?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState("");
  const say = (line: string) => setLog(l => [...l, line]);

  async function submit(form: HTMLFormElement) {
    setError(""); setLog([]);
    const f = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).files?.[0];
    const manifest = f("manifest"), captions = f("captions"), video = f("video"), thumb = f("thumbnail");
    if (!manifest || !captions || !video || !thumb) { setError("Choose all four files from the lesson's output folder."); return; }
    if (video.type !== "video/mp4" || video.size > MAX_VIDEO) { setError("The video must be an MP4 file of 50 MB or less."); return; }
    const ext = thumb.type === "image/jpeg" ? "jpg" : thumb.type === "image/png" ? "png" : thumb.type === "image/webp" ? "webp" : null;
    if (!ext || thumb.size > MAX_IMAGE) { setError("The thumbnail must be a JPG, PNG or WebP image of 5 MB or less."); return; }
    setBusy(true);
    try {
      const manifestText = await manifest.text();
      if (expectSlug) { try { if (JSON.parse(manifestText).slug !== expectSlug) { setError(`This manifest is for a different lesson. Expected ${expectSlug}.`); return; } } catch { /* the server reports invalid JSON */ } }
      say("Checking manifest and captions…");
      const meta = await importLessonMetadata(manifestText, await captions.text());
      if (!meta.ok) { setError(meta.error); return; }
      say(`Saved details for ${meta.slug}. Uploading video (${(video.size / 1048576).toFixed(1)} MB)…`);
      const storage = createClient().storage.from("lesson-media");
      const base = `${meta.slug}/${meta.version}`;
      const up1 = await storage.upload(`${base}/video.mp4`, video, { contentType: "video/mp4", upsert: false, cacheControl: "31536000" });
      if (up1.error) { setError(`Video upload failed: ${up1.error.message}`); return; }
      say("Uploading thumbnail…");
      const up2 = await storage.upload(`${base}/thumbnail.${ext}`, thumb, { contentType: thumb.type, upsert: false, cacheControl: "31536000" });
      if (up2.error) { setError(`Thumbnail upload failed: ${up2.error.message}`); return; }
      const attached = await attachLessonMedia({ id: meta.id, version: meta.version, thumb: ext });
      if (!attached.ok) { setError(attached.error ?? "Could not attach the media."); return; }
      say("Done. Review the lesson, then publish it.");
      router.push(`/admin/videos/${meta.id}?message=${encodeURIComponent("Lesson imported. Review it before publishing.")}`);
      router.refresh();
    } catch { setError("Something went wrong. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  const field = "mt-1 block w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3 file:py-1 file:text-xs file:font-bold file:text-white";
  return (
    <form onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }} className="space-y-4" aria-describedby="importer-help">
      <p id="importer-help" className="text-sm text-muted">Choose the four files from <code>video-production/out/&lt;lesson&gt;/</code>. Media is versioned: replacing it never overwrites the files students are watching until the new ones are attached.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">manifest.json<input name="manifest" type="file" accept="application/json,.json" required className={field} /></label>
        <label className="text-sm font-semibold">captions.en.vtt<input name="captions" type="file" accept="text/vtt,.vtt" required className={field} /></label>
        <label className="text-sm font-semibold">video.mp4<input name="video" type="file" accept="video/mp4" required className={field} /></label>
        <label className="text-sm font-semibold">thumbnail.jpg<input name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" required className={field} /></label>
      </div>
      <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white hover:bg-terracotta-dark disabled:opacity-60"><Upload size={16} />{busy ? "Importing…" : expectSlug ? "Replace media and details" : "Import lesson as draft"}</button>
      {log.length > 0 && <ul className="space-y-1 text-sm text-ink" aria-live="polite">{log.map(l => <li key={l}>• {l}</li>)}</ul>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    </form>
  );
}
