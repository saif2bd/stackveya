import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";
import { LessonMediaImporter } from "@/components/admin/lesson-media-importer";
import { formatTime, qaSummary } from "@/lib/lesson-videos";
import { videos } from "@/content/videos";
import { localLessons, mediaSource } from "@/lib/lesson-catalogue";

export const metadata: Metadata = { title: "Video lessons" };

type Row = { id: string; slug: string; kind: string; stage: number; title: string; status: string; qa: { pass: boolean | null }[]; duration_seconds: number | null; video_path: string | null; narration: string; reviewed_at: string | null; updated_at: string };
const badge: Record<string, string> = { published: "bg-sage text-navy", draft: "bg-sand text-navy", archived: "bg-slate-200 text-slate-700" };

export default async function AdminVideos({ searchParams }: { searchParams: Promise<{ message?: string; error?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const { data, error } = await supabase.from("lesson_videos").select("id,slug,kind,stage,title,status,qa,duration_seconds,video_path,narration,reviewed_at,updated_at").order("stage").order("kind", { ascending: false }).order("title");
  const rows = (data ?? []) as Row[];
  const published = rows.filter(r => r.status === "published");
  const replaced = new Set(published.map(r => r.slug));
  const pending = videos.filter(v => !replaced.has(v.slug)).length;
  const bundled = localLessons();
  return (
    <WorkspaceShell title="Video lessons" subtitle="StackVeya Original lessons: import rendered lessons, review them, then publish. Students only ever see published lessons with all media attached." admin>
      {sp.message && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{sp.message}</p>}
      {sp.error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{sp.error}</p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Lesson videos could not be loaded. Apply migration 0009_original_video_lessons.sql.</p>}
      <dl className="mb-6 grid gap-3 sm:grid-cols-4">
        {[["Published", published.length], ["Drafts", rows.filter(r => r.status === "draft").length], ["Archived", rows.filter(r => r.status === "archived").length], ["Lessons still using third-party videos", pending]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-sand bg-white p-4"><dt className="text-xs font-semibold text-muted">{k}</dt><dd className="mt-1 text-2xl font-extrabold text-navy">{v}</dd></div>))}
      </dl>
      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <caption className="sr-only">Lesson videos</caption>
          <thead className="bg-pale text-xs uppercase tracking-wide text-slate-500"><tr>
            <th scope="col" className="px-5 py-3">Lesson</th><th scope="col" className="px-5 py-3">Stage</th><th scope="col" className="px-5 py-3">Status</th>
            <th scope="col" className="px-5 py-3">QA checks</th><th scope="col" className="px-5 py-3">Length</th><th scope="col" className="px-5 py-3">Narration</th><th scope="col" className="px-5 py-3">Updated</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="px-5 py-8 text-center text-muted">No lessons imported yet. Render them with <code>node video-production/render.mjs</code>, then import each folder below.</td></tr>}
            {rows.map(r => { const q = qaSummary(r.qa); return (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-5 py-3"><Link href={`/admin/videos/${r.id}`} className="font-bold text-navy underline">{r.title}</Link><div className="font-mono text-xs text-muted">{r.slug}{r.kind === "lesson" ? " · replaces lesson" : " · stage lesson"}</div></td>
                <td className="px-5 py-3">{r.stage}</td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge[r.status]}`}>{r.status}</span>{!r.video_path && <div className="mt-1 text-xs text-rose-700">no media</div>}</td>
                <td className="px-5 py-3">{q.ok ? <span className="text-emerald-700">{q.passed} passed</span> : <span className="text-rose-700">{q.failed} failed</span>}{q.notRun > 0 && <span className="text-muted"> · {q.notRun} not run</span>}</td>
                <td className="px-5 py-3">{r.duration_seconds ? formatTime(r.duration_seconds) : "—"}</td>
                <td className="px-5 py-3">{r.narration === "none" ? "Captions only" : r.narration === "tts" ? "Synthetic voice" : "Narrated"}</td>
                <td className="px-5 py-3 text-xs text-muted">{new Date(r.updated_at).toLocaleDateString("en-GB")}</td>
              </tr>); })}
          </tbody>
        </table>
      </div>
      <section className="sv-card mt-8 p-6" aria-labelledby="bundled-heading">
        <h2 id="bundled-heading" className="text-lg font-bold">Lessons bundled with this installation</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {bundled.length
            ? <>{bundled.length} verified lessons are in <code>media/lessons/</code> and play on this server right now (media source: <code>{mediaSource()}</code>). A published Supabase lesson with the same slug always takes priority.</>
            : <>No bundled lessons on this server (normal on Vercel, which never receives <code>media/</code>). Students see the lessons published below.</>}
        </p>
        <p className="mt-3 text-sm leading-6 text-ink">To put every bundled lesson on Supabase Storage for production in one step, run this on the machine that has the release files (it asks for your admin password):</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-navy p-3 text-sm text-white"><code>npm run videos:upload -- --publish</code></pre>
      </section>
      <section className="sv-card mt-8 p-6" aria-labelledby="import-heading">
        <h2 id="import-heading" className="text-lg font-bold">Import or replace one lesson</h2>
        <div className="mt-4"><LessonMediaImporter /></div>
      </section>
    </WorkspaceShell>
  );
}
