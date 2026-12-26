"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, Info, ShieldAlert } from "lucide-react";
import { commonChecks, platforms, scanEnv, toEnvExample } from "@/lib/deploy-assistant";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

type Draft = { frontend: string; backend: string; database: string; done: Record<string, boolean>; liveUrl: string; notes: string };
const initial = (): Draft => ({ frontend: "vercel", backend: "render", database: "supabase", done: {}, liveUrl: "", notes: "" });
const sev = { danger: { icon: ShieldAlert, cls: "bg-rose-50 text-rose-900" }, warning: { icon: AlertTriangle, cls: "bg-amber-50 text-amber-950" }, info: { icon: Info, cls: "bg-pale text-ink" } };

export default function DeployAssistant() {
  const [draft, setDraft] = useLocalDraft<Draft>("deploy", initial);
  const loaded = useArtifactFromUrl("deploy", a => { const c = a.artifact.content as Partial<Draft>; setDraft({ ...initial(), ...Object.fromEntries(Object.entries(c).filter(([k]) => k in initial())) } as Draft); });
  const [envText, setEnvText] = useState(""); // never saved or sent anywhere
  const findings = useMemo(() => scanEnv(envText), [envText]);
  const chosen = (["frontend", "backend", "database"] as const).map(layer => platforms.find(p => p.id === draft[layer])).filter(Boolean) as typeof platforms;
  const items = [...commonChecks.map(c => ({ id: c.id, title: c.title, detail: c.detail })), ...chosen.flatMap(p => p.steps.map((s, i) => ({ id: `${p.id}-${i}`, title: s, detail: p.label })))];
  const doneCount = items.filter(i => draft.done[i.id]).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="space-y-4" data-testid="deploy-assistant">
      <p className="rounded-xl bg-pale p-3 text-sm">StackVeya does not deploy for you and cannot see your hosting account. This assistant plans the steps, checks your environment file in your browser, and records your progress as evidence. Use each platform&apos;s own dashboard to deploy.</p>
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {(["frontend", "backend", "database"] as const).map(layer => (
          <div key={layer}><label htmlFor={`dep-${layer}`} className="text-sm font-semibold capitalize">{layer} host</label>
            <select id={`dep-${layer}`} value={draft[layer]} onChange={e => setDraft(d => ({ ...d, [layer]: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm">
              <option value="">Not needed</option>{platforms.filter(p => p.layer === layer).map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select></div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        <section className="rounded-2xl border border-sand bg-surface p-4" aria-labelledby="dep-check">
          <div className="flex items-center justify-between"><h2 id="dep-check" className="font-bold text-navy">Deployment checklist</h2><span className="text-sm font-semibold">{doneCount}/{items.length}</span></div>
          <div className="mt-2 h-2 rounded-full bg-pale" role="progressbar" aria-label="Checklist progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} /></div>
          <ul className="mt-3 space-y-1.5">
            {items.map(i => (
              <li key={i.id}><label className="flex cursor-pointer gap-2 rounded-lg p-1.5 text-sm hover:bg-pale">
                <input type="checkbox" checked={!!draft.done[i.id]} onChange={e => setDraft(d => ({ ...d, done: { ...d.done, [i.id]: e.target.checked } }))} className="mt-0.5 accent-[#A15F49]" />
                <span><span className={draft.done[i.id] ? "line-through decoration-muted" : "font-medium"}>{i.title}</span><span className="block text-xs text-muted">{i.detail}</span></span>
              </label></li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">{chosen.map(p => <a key={p.id} href={p.docs} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-2.5 py-1 text-xs font-semibold">{p.label} docs<ExternalLink size={11} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a>)}</div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div><label htmlFor="dep-url" className="text-sm font-semibold">Live URL</label><input id="dep-url" type="url" value={draft.liveUrl} maxLength={300} placeholder="https://my-project.vercel.app" onChange={e => setDraft(d => ({ ...d, liveUrl: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm" /></div>
            <div><label htmlFor="dep-notes" className="text-sm font-semibold">Notes / issues</label><input id="dep-notes" value={draft.notes} maxLength={1000} onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm" /></div>
          </div>
        </section>
        <section className="rounded-2xl border border-sand bg-white p-4" aria-labelledby="dep-env">
          <h2 id="dep-env" className="font-bold text-navy">Environment variable check</h2>
          <p className="mt-1 text-xs text-muted">Paste your <code>.env</code> or <code>.env.example</code>. It is checked in this browser tab only and is <strong>never saved</strong> — not in your draft, not to your project. Prefer pasting names with fake values.</p>
          <label htmlFor="dep-env-text" className="sr-only">Environment file</label>
          <textarea id="dep-env-text" rows={7} value={envText} onChange={e => setEnvText(e.target.value.slice(0, 20000))} spellCheck={false} autoComplete="off" placeholder={"NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=...\nDATABASE_URL=..."} className="input-field mt-2 w-full font-mono text-xs" />
          {envText.trim() && (findings.length === 0 ? <p role="status" className="mt-2 rounded-lg bg-teal-50 p-2 text-sm text-teal-900">No common problems found. Still double-check that real values live only in your host&apos;s settings.</p> : (
            <ul className="mt-2 space-y-1.5" aria-label="Findings" data-testid="env-findings">{findings.map((f, i) => { const S = sev[f.severity]; return <li key={i} className={`flex gap-2 rounded-lg p-2 text-xs ${S.cls}`}><S.icon size={14} className="mt-0.5 shrink-0" aria-hidden="true" /><span><strong>Line {f.line}{f.name ? ` · ${f.name}` : ""}:</strong> {f.message}</span></li>; })}</ul>
          ))}
          {envText.trim() && <button type="button" onClick={() => { const blob = new Blob([toEnvExample(envText)], { type: "text/plain" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ".env.example"; a.click(); URL.revokeObjectURL(a.href); }} className="btn-tertiary mt-2 !py-1.5 text-xs">Download .env.example (names only)</button>}
        </section>
      </div>
      <SaveToProject tool="deploy" kind="deployment-plan" defaultTitle="Deployment plan" loaded={loaded.loaded} getContent={() => ({ ...draft, progress: { done: doneCount, total: items.length } })}
        exports={[{ label: "Checklist (Markdown)", filename: "deployment-checklist.md", mime: "text/markdown", data: () => `# Deployment checklist\n\nHosts: ${chosen.map(p => p.label).join(", ")}\n${draft.liveUrl ? `\nLive URL: ${draft.liveUrl}\n` : ""}\n${items.map(i => `- [${draft.done[i.id] ? "x" : " "}] ${i.title} (${i.detail})`).join("\n")}\n${draft.notes ? `\n## Notes\n${draft.notes}\n` : ""}` }]} />
    </div>
  );
}
