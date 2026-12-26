import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, CircleDashed, XCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { LessonMediaImporter } from "@/components/admin/lesson-media-importer";
import { formatTime, qaSummary, type LessonVideo } from "@/lib/lesson-videos";
import { deleteLesson, publishLesson, setLessonStatus } from "../actions";

export const metadata: Metadata = { title: "Review lesson video" };

export default async function AdminVideo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string; error?: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params; const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await supabase.from("lesson_videos").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const l = data as LessonVideo;
  const q = qaSummary(l.qa);
  // Admin preview of drafts: short-lived signed URLs created with the admin's own session.
  const paths = [l.video_path, l.thumbnail_path].filter((p): p is string => !!p);
  const signed = paths.length ? (await supabase.storage.from("lesson-media").createSignedUrls(paths, 3600)).data ?? [] : [];
  const url = (p: string | null) => signed.find(s => s.path === p)?.signedUrl ?? null;
  const videoUrl = url(l.video_path), thumbUrl = url(l.thumbnail_path);
  const captions = l.captions_vtt ? `data:text/vtt;charset=utf-8,${encodeURIComponent(l.captions_vtt)}` : null;
  const publicHref = l.replaces_lesson_slug ? `/videos/${l.replaces_lesson_slug}` : `/videos/originals/${l.slug}`;
  const checks = [
    ["Video and thumbnail uploaded", !!videoUrl && !!thumbUrl],
    ["English captions (WebVTT)", !!l.captions_vtt],
    ["Transcript", l.transcript.length > 0],
    ["Every executed code example passed", q.ok],
  ] as const;
  const ready = checks.every(([, ok]) => ok);

  return (
    <WorkspaceShell title={l.title} subtitle={`${l.kind === "stage" ? "Stage lesson" : `Replaces the lesson “${l.replaces_lesson_slug}”`} · Stage ${l.stage} · ${l.status}`} admin>
      <Link href="/admin/videos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy"><ArrowLeft size={15} />All video lessons</Link>
      {sp.message && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{sp.message}</p>}
      {sp.error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{sp.error}</p>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {videoUrl ? (
            <video controls preload="metadata" poster={thumbUrl ?? undefined} className="aspect-video w-full rounded-2xl bg-black" aria-label={`Preview of ${l.title}`}>
              <source src={videoUrl} type="video/mp4" />
              {captions && <track kind="captions" srcLang="en" label="English" src={captions} default />}
            </video>
          ) : <p className="rounded-2xl border border-dashed border-sand p-8 text-center text-sm text-muted">No video attached yet. Import the lesson files below.</p>}
          <section className="sv-card p-5">
            <h2 className="font-bold">Code and QA checks from the renderer</h2>
            <ul className="mt-3 space-y-1.5 text-sm">{l.qa.map((c, i) => (
              <li key={`${c.check}-${i}`} className="flex gap-2">{c.pass === true ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" /> : c.pass === false ? <XCircle size={16} className="mt-0.5 shrink-0 text-rose-700" /> : <CircleDashed size={16} className="mt-0.5 shrink-0 text-muted" />}<span>{c.check}{c.pass === null && <span className="text-muted"> (not executed)</span>}</span></li>))}</ul>
          </section>
          <section className="sv-card p-5"><h2 className="font-bold">Replace media and details</h2><p className="mt-1 text-sm text-muted">Re-render the lesson, then import its folder again. The published version keeps playing until the new files are attached.</p><div className="mt-4"><LessonMediaImporter expectSlug={l.slug} /></div></section>
        </div>
        <aside className="space-y-6">
          <section className="sv-card p-5">
            <h2 className="font-bold">Publishing checklist</h2>
            <ul className="mt-3 space-y-2 text-sm">{checks.map(([label, ok]) => <li key={label} className="flex gap-2">{ok ? <CheckCircle2 size={16} className="mt-0.5 text-emerald-700" /> : <XCircle size={16} className="mt-0.5 text-rose-700" />}{label}</li>)}</ul>
            <p className="mt-3 text-xs text-muted">{l.duration_seconds ? `Length ${formatTime(l.duration_seconds)} · ` : ""}{l.narration === "none" ? "Captions only (no voice-over)" : l.narration === "tts" ? "Synthetic voice-over" : "Narrated"} · {l.ai_generated ? "labelled AI-assisted" : "not AI-assisted"}</p>
            {l.status !== "published" ? (
              <form action={publishLesson} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={l.id} />
                <label className="flex gap-2 text-sm"><input type="checkbox" name="reviewed" required disabled={!ready} className="mt-1" />I watched the whole video and checked the narration or captions, diagrams and code for accuracy.</label>
                <button type="submit" disabled={!ready} className="w-full rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white hover:bg-terracotta-dark disabled:opacity-50">Publish lesson</button>
                {!ready && <p className="text-xs text-rose-700">Complete the checklist before publishing.</p>}
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <Link href={publicHref} className="block rounded-full border border-sand px-5 py-2 text-center text-sm font-bold text-navy">View as a student</Link>
                <form action={setLessonStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="draft" />
                  <ConfirmSubmit message="Unpublish this lesson? Students will see the previous resources again." className="w-full rounded-full border border-sand px-5 py-2 text-sm font-bold text-navy">Unpublish (back to draft)</ConfirmSubmit></form>
              </div>
            )}
          </section>
          {l.status !== "published" && (
            <section className="sv-card space-y-3 p-5">
              {l.status !== "archived" && <form action={setLessonStatus}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="archived" /><button type="submit" className="w-full rounded-full border border-sand px-5 py-2 text-sm font-bold text-navy">Archive</button></form>}
              <form action={deleteLesson}><input type="hidden" name="id" value={l.id} />
                <ConfirmSubmit message="Delete this draft and its uploaded media? This cannot be undone." className="w-full rounded-full border border-rose-200 px-5 py-2 text-sm font-bold text-rose-700">Delete draft and media</ConfirmSubmit></form>
            </section>)}
          <section className="sv-card p-5 text-sm"><h2 className="font-bold">Chapters</h2><ol className="mt-2 space-y-1">{l.chapters.map(c => <li key={`${c.title}-${c.start}`}><span className="font-mono text-xs text-muted">{formatTime(c.start)}</span> {c.title}</li>)}</ol></section>
        </aside>
      </div>
    </WorkspaceShell>
  );
}
