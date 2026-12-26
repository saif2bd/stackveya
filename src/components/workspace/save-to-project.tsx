"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Download, Save } from "lucide-react";
import { pblMilestones } from "@/content/practices";
import { artifactToolInfo, type ArtifactTool } from "@/lib/artifacts";
import { saveArtifact } from "@/app/playground/artifact-actions";
import type { LoadedArtifact } from "@/components/workspace/use-workspace";

type Projects = { signedIn: boolean; configured?: boolean; projects: { id: string; name: string }[]; error?: string };
export type ExportOption = { label: string; filename: string; mime: string; data: () => string | Blob | Promise<Blob> };

export function downloadFile(filename: string, data: string | Blob, mime = "text/plain") {
  const blob = typeof data === "string" ? new Blob([data], { type: `${mime};charset=utf-8` }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Shared "Export / Save to project" bar for every Developer Workspace tool.
 * Saving needs sign-in and a project; it stores JSON through the saveArtifact server action (migration 0007).
 */
type SaveProps = {
  tool: ArtifactTool; kind: string; defaultTitle: string; getContent: () => Record<string, unknown>;
  loaded?: LoadedArtifact; exports?: ExportOption[]; defaultMilestone?: string;
};

/** Context from a PBL Workspace shortcut (?project=<uuid>&milestone=<key>), validated before use. */
function urlContext(): { project?: string; milestone?: string } {
  try {
    const q = new URLSearchParams(window.location.search);
    const project = q.get("project") ?? undefined, milestone = q.get("milestone") ?? undefined;
    return {
      project: project && /^[0-9a-f-]{36}$/i.test(project) ? project : undefined,
      milestone: milestone && pblMilestones.some(m => m.key === milestone) ? milestone : undefined,
    };
  } catch { return {}; }
}

/** Remounts when saved work finishes loading, so "Update" targets the opened item instead of creating a copy. */
export function SaveToProject(props: SaveProps) {
  return <SaveToProjectInner key={props.loaded?.artifact.id ?? "new"} {...props} />;
}

function SaveToProjectInner({ tool, kind, defaultTitle, getContent, loaded, exports = [], defaultMilestone }: SaveProps) {
  const [ctx] = useState(urlContext);
  const [projects, setProjects] = useState<Projects | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(loaded?.artifact.title ?? defaultTitle);
  const [project, setProject] = useState(loaded?.artifact.project_id ?? ctx.project ?? "");
  const [milestone, setMilestone] = useState(loaded?.artifact.milestone_key ?? ctx.milestone ?? defaultMilestone ?? artifactToolInfo[tool].defaultMilestone);
  const [savedId, setSavedId] = useState<string | null>(loaded && !loaded.readOnly ? loaded.artifact.id : null);
  const [result, setResult] = useState<{ ok: boolean; text: string; href?: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!open || projects) return;
    let cancelled = false;
    fetch("/api/my-projects", { cache: "no-store" }).then(r => r.json() as Promise<Projects>)
      .then(d => { if (cancelled) return; setProjects(d); setProject(p => (d.projects.some(x => x.id === p) ? p : d.projects[0]?.id || "")); })
      .catch(() => { if (!cancelled) setProjects({ signedIn: false, projects: [], error: "Could not check your sign-in." }); });
    return () => { cancelled = true; };
  }, [open, projects]);

  function save(asNew: boolean) {
    setResult(null);
    start(async () => {
      let content: Record<string, unknown>;
      try { content = getContent(); } catch { setResult({ ok: false, text: "Could not read your work." }); return; }
      const res = await saveArtifact({ id: asNew ? undefined : savedId ?? undefined, project_id: project, milestone_key: milestone, tool, kind, title, content });
      if (res.ok) { setSavedId(res.id); setResult({ ok: true, text: res.message, href: res.workspaceUrl }); }
      else setResult({ ok: false, text: res.error });
    });
  }

  async function runExport(option: ExportOption) {
    try { const data = await option.data(); downloadFile(option.filename, data, option.mime); }
    catch (e) { setResult({ ok: false, text: e instanceof Error ? `Export failed: ${e.message}` : "Export failed." }); }
  }

  return (
    <div className="rounded-2xl border border-sand bg-surface p-3" data-testid="save-to-project">
      <div className="flex flex-wrap items-center gap-2">
        {exports.map(x => <button key={x.label} type="button" onClick={() => runExport(x)} className="btn-tertiary !px-3 !py-2 text-sm"><Download size={14} aria-hidden="true" />{x.label}</button>)}
        {loaded?.readOnly
          ? <span className="text-sm text-muted">Viewing a student&apos;s saved work (read-only).</span>
          : <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="primary-btn !px-4 !py-2 text-sm"><Save size={14} aria-hidden="true" />{savedId ? "Saved — update" : "Save to project"}</button>}
      </div>
      {open && !loaded?.readOnly && (
        <div className="mt-3 border-t border-sand pt-3">
          {!projects ? <p role="status" className="text-sm text-muted">Checking your projects…</p>
            : !projects.signedIn ? <p className="text-sm"><Link href="/sign-in" className="font-semibold text-terracotta-dark underline">Sign in</Link> to save this to a project. Your work is kept in this browser until then.{projects.configured === false ? " (Saving is not available on this deployment.)" : ""}</p>
            : projects.projects.length === 0 ? <p className="text-sm">{projects.error ?? "You have no projects yet."} <Link href="/projects/new" className="font-semibold text-terracotta-dark underline">Create a project</Link> first.</p>
            : (
              <form onSubmit={e => { e.preventDefault(); save(false); }} className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-end">
                <div><label htmlFor={`${tool}-title`} className="text-sm font-semibold">Title</label><input id={`${tool}-title`} value={title} onChange={e => setTitle(e.target.value)} maxLength={120} className="input-field mt-1 w-full !py-2 text-sm" /></div>
                <div><label htmlFor={`${tool}-project`} className="text-sm font-semibold">Project</label>
                  <select id={`${tool}-project`} value={project} onChange={e => { setProject(e.target.value); setSavedId(null); }} className="input-field mt-1 w-full !py-2 text-sm">{projects.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label htmlFor={`${tool}-milestone`} className="text-sm font-semibold">Milestone</label>
                  <select id={`${tool}-milestone`} value={milestone} onChange={e => setMilestone(e.target.value)} className="input-field mt-1 w-full !py-2 text-sm">{pblMilestones.map((m, i) => <option key={m.key} value={m.key}>{i + 1}. {m.title}</option>)}</select></div>
                <div className="flex gap-2">
                  <button disabled={pending} className="primary-btn !px-4 !py-2 text-sm">{pending ? "Saving…" : savedId ? "Update" : "Save"}</button>
                  {savedId && <button type="button" disabled={pending} onClick={() => save(true)} className="btn-tertiary !px-3 !py-2 text-sm">Save as new</button>}
                </div>
              </form>
            )}
        </div>
      )}
      {result && <p role={result.ok ? "status" : "alert"} className={`mt-2 rounded-xl p-2.5 text-sm ${result.ok ? "bg-teal-50 text-teal-900" : "bg-rose-50 text-rose-800"}`}>{result.text} {result.href && <Link href={result.href} className="font-semibold underline">View in your PBL Workspace</Link>}</p>}
    </div>
  );
}
