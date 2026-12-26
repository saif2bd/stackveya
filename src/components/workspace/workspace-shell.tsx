import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark-button";
import { ChevronRight, Info } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { workspaceById, workspaceKindHelp, workspaceKindLabel, type WorkspaceKind } from "@/content/workspaces";
import { stages } from "@/content/stages";
import { pblMilestones } from "@/content/practices";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";

export const kindBadgeClass: Record<WorkspaceKind, string> = {
  "built-in": "bg-teal-100 text-teal-900", embedded: "bg-indigo-100 text-indigo-900", preview: "bg-amber-100 text-amber-950", external: "bg-slate-200 text-slate-900",
};
export function KindBadge({ kind }: { kind: WorkspaceKind }) {
  return <span title={workspaceKindHelp[kind]} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${kindBadgeClass[kind]}`}>{workspaceKindLabel[kind]}</span>;
}

/** Compact header for full-width workspace tools: breadcrumb, honest classification, privacy note, related stages. */
export function WorkspaceShell({ id, children }: { id: string; children: React.ReactNode }) {
  const w = workspaceById(id);
  if (!w) throw new Error(`Unknown workspace ${id}`);
  const stageLinks = w.stages.map(n => stages.find(s => s.number === n)).filter(Boolean) as typeof stages;
  const milestoneNames = w.milestones.map(k => { const i = pblMilestones.findIndex(m => m.key === k); return i < 0 ? null : `${i + 1}. ${pblMilestones[i].title}`; }).filter(Boolean);
  return (
    <SiteShell>
      <div className="border-b border-sand bg-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <li><Link href="/" className="hover:text-navy">Home</Link></li><ChevronRight size={14} aria-hidden="true" />
            <li><Link href="/playground" className="hover:text-navy">Developer Workspace</Link></li><ChevronRight size={14} aria-hidden="true" />
            <li aria-current="page" className="text-navy">{w.title}</li>
          </ol></nav>
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-navy text-white"><WorkspaceIcon name={w.icon} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{w.title}</h1><KindBadge kind={w.kind} /><span className="ml-auto"><BookmarkButton type="workspace" slug={w.id} title={w.title} /></span></div>
              <p className="mt-1 max-w-3xl text-sm text-muted">{w.summary}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><Info size={13} aria-hidden="true" />{w.privacy}</span>
            {stageLinks.length > 0 && <span>Stages: {stageLinks.map((s, i) => <span key={s.slug}>{i > 0 && ", "}<Link href={`/learning-path/${s.slug}`} className="font-semibold text-terracotta-dark underline">{s.number}. {s.shortTitle}</Link></span>)}</span>}
            {milestoneNames.length > 0 && <span>Milestones: {milestoneNames.join(" · ")}</span>}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">{children}</div>
    </SiteShell>
  );
}
