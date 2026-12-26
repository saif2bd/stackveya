import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireLecturer } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";
import { milestoneProgress } from "@/lib/pbl";
import { stagePercent } from "@/lib/stage-progress";
import { stages } from "@/content/stages";
import { removeStudent } from "@/app/lecturer/actions";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { requestTime } from "@/lib/time";

type Roster = { user_id: string; display_name: string | null; email: string; joined_at: string };
type Analytics = { user_id: string; stages_completed: number; milestones_completed: number; milestones_in_progress: number; submissions_submitted: number; submissions_returned: number; submissions_accepted: number; saved_items: number; last_activity: string | null };

export default async function ClassPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string; error?: string }> }) {
  const { id } = await params;
  const qs = await searchParams;
  const { supabase, user } = await requireLecturer();
  const { data: cohort } = await supabase.from("cohorts").select("id,name,join_code,is_open").eq("id", id).eq("lecturer_id", user.id).maybeSingle();
  if (!cohort) notFound();
  const { data: rosterData } = await supabase.rpc("cohort_roster", { p_cohort: id });
  const roster = (rosterData ?? []) as Roster[];
  const ids = roster.map(r => r.user_id);
  const [progress, milestones, projects, journal, deployments] = ids.length ? await Promise.all([
    supabase.from("stage_progress").select("user_id,stage_slug,completed_items").in("user_id", ids).then(r => r.data ?? []),
    supabase.from("pbl_milestones").select("user_id,project_id,status").in("user_id", ids).then(r => r.data ?? []),
    supabase.from("projects").select("id,user_id,name,status").in("user_id", ids).neq("status", "archived").then(r => r.data ?? []),
    supabase.from("ai_journal_entries").select("user_id").in("user_id", ids).then(r => r.data ?? []),
    supabase.from("deployment_records").select("user_id,deployed_url,created_at").in("user_id", ids).order("created_at", { ascending: false }).then(r => r.data ?? []),
  ]) : [[], [], [], [], []];
  // Class analytics (migration 0008). Missing function → the page still works without it.
  const { data: analyticsData } = ids.length ? await supabase.rpc("cohort_analytics", { p_cohort: id }) : { data: [] };
  const analytics = (analyticsData ?? []) as Analytics[];
  const { data: pendingData } = ids.length ? await supabase.from("assignment_submissions").select("id,assignments!inner(cohort_id)").eq("assignments.cohort_id", id).eq("status", "submitted") : { data: [] };
  const toReview = (pendingData ?? []).length;
  const overallOf = (uid: string) => { const sp = progress.filter(p => p.user_id === uid); return Math.round(stages.reduce((sum, s) => sum + stagePercent(s.slug, (sp.find(p => p.stage_slug === s.slug)?.completed_items as string[] | undefined) ?? []), 0) / stages.length); };
  const avgPath = roster.length ? Math.round(roster.reduce((a, r) => a + overallOf(r.user_id), 0) / roster.length) : 0;
  const now = requestTime();
  const inactive = analytics.filter(a => !a.last_activity || now - new Date(a.last_activity).getTime() > 14 * 86400000).length;
  const avgMilestones = analytics.length ? (analytics.reduce((a, r) => a + r.milestones_completed, 0) / analytics.length).toFixed(1) : "—";
  const buckets = [0, 25, 50, 75].map(lo => ({ label: lo === 75 ? "75–100%" : `${lo}–${lo + 24}%`, count: roster.filter(r => { const v = overallOf(r.user_id); return v >= lo && (lo === 75 ? v <= 100 : v < lo + 25); }).length }));
  const maxBucket = Math.max(1, ...buckets.map(b => b.count));

  return (
    <WorkspaceShell title={cohort.name} subtitle={`Join code ${cohort.join_code} · ${cohort.is_open ? "open for joining" : "closed"} · ${roster.length} student${roster.length === 1 ? "" : "s"}`}>
      <div className="mb-6 flex flex-wrap items-center gap-4"><Link href="/lecturer" className="text-sm font-semibold text-indigo-700">← All classes</Link><Link href={`/lecturer/classes/${id}/assignments`} className="primary-btn !py-2 text-sm">Assignments</Link></div>
      {qs.message && <p role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{qs.message}</p>}
      {qs.error && <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{qs.error}</p>}
      {roster.length > 0 && (
        <section aria-labelledby="analytics-h" className="mb-6">
          <h2 id="analytics-h" className="sr-only">Class analytics</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Average learning path" value={`${avgPath}%`} note={`${roster.length} student${roster.length === 1 ? "" : "s"}`} />
            <Kpi label="Milestones completed" value={avgMilestones} note="average per student (of 19)" />
            <Kpi label="Submissions to review" value={String(toReview)} note={toReview ? "waiting for your feedback" : "all caught up"} href={`/lecturer/classes/${id}/assignments`} />
            <Kpi label="Inactive 14+ days" value={analytics.length ? String(inactive) : "—"} note="no saved progress recently" />
          </div>
          <div className="mt-3 rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-bold text-navy">Learning path progress distribution</p>
            <ul className="mt-3 grid grid-cols-4 items-end gap-3" aria-label="Students by learning path progress">
              {buckets.map(b => <li key={b.label} className="flex flex-col items-center gap-1 text-xs"><span className="font-bold text-navy">{b.count}</span><span className="w-full rounded-t-lg bg-terracotta/80" style={{ height: `${Math.max(4, (b.count / maxBucket) * 96)}px` }} aria-hidden="true" /><span className="text-slate-500">{b.label}</span></li>)}
            </ul>
          </div>
        </section>
      )}
      {roster.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-semibold">No students yet</p><p className="mt-1 text-sm text-slate-500">Students join from their dashboard using code <strong className="font-mono">{cohort.join_code}</strong>.</p></div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-pale text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Learning Path</th><th className="px-5 py-3">PBL milestones (best project)</th><th className="px-5 py-3">AI journal</th><th className="px-5 py-3">Deployment</th><th className="px-5 py-3">Last active</th><th className="px-5 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {roster.map(student => {
                const overall = overallOf(student.user_id);
                const a = analytics.find(x => x.user_id === student.user_id);
                const studentProjects = projects.filter(p => p.user_id === student.user_id);
                const best = studentProjects.map(p => ({ p, m: milestoneProgress(milestones.filter(m => m.project_id === p.id)) })).sort((a, b) => b.m.percent - a.m.percent)[0];
                const deployment = deployments.find(d => d.user_id === student.user_id);
                return (
                  <tr key={student.user_id} className="border-t border-slate-100 align-top">
                    <td className="px-5 py-4"><Link href={`/lecturer/classes/${id}/students/${student.user_id}`} className="font-semibold text-navy hover:text-indigo-700">{student.display_name || student.email}</Link><p className="text-xs text-slate-500">{student.email}</p></td>
                    <td className="px-5 py-4"><span className="font-bold text-navy">{overall}%</span><span className="mt-1.5 block h-1.5 w-28 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-terracotta" style={{ width: `${overall}%` }} /></span></td>
                    <td className="px-5 py-4">{best ? <><span className="font-bold text-navy">{best.m.completed}/{best.m.total}</span> <span className="text-slate-500">· {best.p.name}</span></> : <span className="text-slate-400">No project</span>}</td>
                    <td className="px-5 py-4">{journal.filter(j => j.user_id === student.user_id).length} entries</td>
                    <td className="px-5 py-4">{deployment?.deployed_url ? <a href={deployment.deployed_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-indigo-700 underline">Live link<ExternalLink size={12} /></a> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{a?.last_activity ? new Date(a.last_activity).toLocaleDateString() : "—"}{a ? <span className="block">{a.saved_items} saved item{a.saved_items === 1 ? "" : "s"}</span> : null}</td>
                    <td className="px-5 py-4 text-right"><Link href={`/lecturer/classes/${id}/students/${student.user_id}`} className="font-semibold text-indigo-700">Review →</Link>
                      <form action={removeStudent} className="mt-2"><input type="hidden" name="cohort_id" value={id} /><input type="hidden" name="student_id" value={student.user_id} /><ConfirmSubmit message={`Remove ${student.display_name || student.email} from ${cohort.name}? They lose your feedback access until they join again.`} className="text-xs text-rose-700 hover:underline">Remove</ConfirmSubmit></form></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">Knowledge-check scores are self-checks (answers are visible to students after submitting), so use them as engagement signals rather than assessment marks.</p>
    </WorkspaceShell>
  );
}

function Kpi({ label, value, note, href }: { label: string; value: string; note: string; href?: string }) {
  const body = <><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-3xl font-extrabold text-navy">{value}</p><p className="text-xs text-slate-500">{note}</p></>;
  return href ? <Link href={href} className="rounded-3xl border border-slate-200 bg-white p-5 hover:border-terracotta">{body}</Link> : <div className="rounded-3xl border border-slate-200 bg-white p-5">{body}</div>;
}
