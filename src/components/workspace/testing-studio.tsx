"use client";

import { useId, useMemo, useState } from "react";
import { Bug, CheckCircle2, CircleSlash, Lightbulb, ListChecks, Plus, Trash2, XCircle } from "lucide-react";
import {
  caseTypes, casesCsv, defectStatuses, defectsCsv, emptyTestingDoc, exampleTestingDoc, newCase, newDefect, priorities, recordResult,
  sanitizeTestingDoc, severities, summary, testReportMarkdown, type CaseStatus, type Defect, type TestCase, type TestingDoc,
} from "@/lib/testing-studio";
import { markdownToHtmlDocument } from "@/lib/markdown-client";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

const statusTone: Record<string, string> = {
  Pass: "bg-teal-100 text-teal-900", Fail: "bg-rose-100 text-rose-900", Blocked: "bg-amber-100 text-amber-950", "Not run": "bg-pale text-ink",
  Critical: "bg-rose-600 text-white", High: "bg-rose-100 text-rose-900", Medium: "bg-amber-100 text-amber-950", Low: "bg-pale text-ink",
};
const statusIcon = { Pass: CheckCircle2, Fail: XCircle, Blocked: CircleSlash, "Not run": ListChecks } as const;

export default function TestingStudio() {
  const [doc, setDoc, reset] = useLocalDraft<TestingDoc>("testing-studio", emptyTestingDoc);
  const loaded = useArtifactFromUrl("testing", a => { const d = sanitizeTestingDoc(a.artifact.content.doc); if (d) setDoc(d); });
  const [view, setView] = useState<"cases" | "defects">("cases");
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const s = useMemo(() => summary(doc), [doc]);

  const setCase = (id: string, patch: Partial<TestCase>) => setDoc(d => ({ ...d, cases: d.cases.map(c => (c.id === id ? { ...c, ...patch } : c)) }));
  const setDefect = (id: string, patch: Partial<Defect>) => setDoc(d => ({ ...d, defects: d.defects.map(x => (x.id === id ? { ...x, ...patch } : x)) }));

  function result(c: TestCase, status: CaseStatus) {
    const r = recordResult(doc, c.id, status);
    setDoc(r.doc);
    setNotice(r.needsDefect ? `${c.id} failed. Log a defect so the bug is tracked until it is fixed.` : null);
    if (r.needsDefect) setOpenId(c.id);
  }
  function logDefect(from?: TestCase) {
    const d = newDefect(doc, from);
    setDoc(x => ({ ...x, defects: [...x.defects, d].slice(0, 500) }));
    setView("defects"); setOpenId(d.id); setNotice(null);
  }
  function addCase() { const c = newCase(doc); setDoc(x => ({ ...x, cases: [...x.cases, c].slice(0, 500) })); setOpenId(c.id); }
  function removeCase(id: string) { if (window.confirm(`Delete ${id}?`)) setDoc(x => ({ ...x, cases: x.cases.filter(c => c.id !== id) })); }
  function removeDefect(id: string) { if (window.confirm(`Delete ${id}?`)) setDoc(x => ({ ...x, defects: x.defects.filter(c => c.id !== id) })); }

  return (
    <div className="space-y-4" data-testid="testing-studio">
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1"><label htmlFor="ts-project" className="text-sm font-semibold">Project</label><input id="ts-project" value={doc.project} maxLength={120} onChange={e => setDoc(d => ({ ...d, project: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm" placeholder="e.g. Student Appointment Booking" /></div>
        <div className="w-44"><label htmlFor="ts-build" className="text-sm font-semibold">Build / version</label><input id="ts-build" value={doc.build} maxLength={60} onChange={e => setDoc(d => ({ ...d, build: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm" placeholder="v1.0 staging" /></div>
        <button type="button" onClick={() => { if (!doc.cases.length || window.confirm("Replace your work with the worked example?")) setDoc(exampleTestingDoc()); }} className="btn-tertiary !py-2 text-sm"><Lightbulb size={15} aria-hidden="true" />Load worked example</button>
        <button type="button" onClick={() => { if (window.confirm("Clear all test cases and defects?")) reset(); }} className="btn-tertiary !py-2 text-sm"><Trash2 size={15} aria-hidden="true" />Clear</button>
      </div>

      {/* dashboard */}
      <section aria-label="Test summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Executed" value={`${s.executed}/${s.total}`} bar={s.executionRate} />
        <Stat label="Pass rate" value={`${s.passRate}%`} bar={s.passRate} tone="bg-sage" />
        <div className="rounded-2xl border border-sand bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">Results</p>
          <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-pale" role="img" aria-label={`Pass ${s.byStatus.Pass}, Fail ${s.byStatus.Fail}, Blocked ${s.byStatus.Blocked}, Not run ${s.byStatus["Not run"]}`}>
            {(["Pass", "Fail", "Blocked"] as const).map(k => s.total ? <span key={k} style={{ width: `${(s.byStatus[k] / s.total) * 100}%` }} className={k === "Pass" ? "bg-teal-600" : k === "Fail" ? "bg-rose-600" : "bg-amber-500"} /> : null)}
          </div>
          <p className="mt-2 text-xs text-muted">Pass {s.byStatus.Pass} · Fail {s.byStatus.Fail} · Blocked {s.byStatus.Blocked} · Not run {s.byStatus["Not run"]}</p></div>
        <div className={`rounded-2xl border p-4 ${s.releaseReady ? "border-teal-300 bg-teal-50" : "border-sand bg-surface"}`}><p className="text-xs font-bold uppercase tracking-wide text-muted">Open defects</p><p className="mt-1 text-2xl font-extrabold text-navy">{s.openDefects}</p>
          <p className="text-xs text-muted">Critical {s.bySeverity.Critical} · High {s.bySeverity.High} · Medium {s.bySeverity.Medium} · Low {s.bySeverity.Low}</p>
          <p className={`mt-1 text-xs font-bold ${s.releaseReady ? "text-teal-900" : "text-ink"}`} data-testid="release-decision">{s.releaseReady ? "Ready to release" : "Not ready to release"}</p></div>
      </section>

      {notice && <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{notice}<button type="button" onClick={() => logDefect(doc.cases.find(c => c.id === openId))} className="ml-auto rounded-full bg-rose-700 px-3 py-1 text-xs font-bold text-white"><Bug size={12} className="mr-1 inline" aria-hidden="true" />Log defect</button></p>}

      <div role="tablist" aria-label="Testing Studio views" className="sv-tablist !static">
        <button type="button" role="tab" aria-selected={view === "cases"} onClick={() => setView("cases")} className="sv-tab"><ListChecks size={15} aria-hidden="true" />Test cases<span className="sv-tab-badge">{doc.cases.length}</span></button>
        <button type="button" role="tab" aria-selected={view === "defects"} onClick={() => setView("defects")} className="sv-tab"><Bug size={15} aria-hidden="true" />Defects<span className="sv-tab-badge">{doc.defects.length}</span></button>
      </div>

      {view === "cases" ? (
        <section aria-label="Test cases" className="space-y-2">
          {doc.cases.length === 0 && <Empty text="No test cases yet. Write one per behaviour you need to check, then run it against your site." />}
          {doc.cases.map(c => { const Icon = statusIcon[c.status]; const open = openId === c.id; return (
            <article key={c.id} className="rounded-2xl border border-sand bg-white" aria-label={c.id}>
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button type="button" onClick={() => setOpenId(open ? null : c.id)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <Icon size={17} className={c.status === "Pass" ? "text-teal-700" : c.status === "Fail" ? "text-rose-700" : c.status === "Blocked" ? "text-amber-700" : "text-muted"} aria-hidden="true" />
                  <span className="font-mono text-xs font-bold text-muted">{c.id}</span><span className="truncate font-semibold text-navy">{c.title || "Untitled test"}</span>
                  {c.requirement && <span className="rounded bg-pale px-1.5 text-[11px] font-semibold">{c.requirement}</span>}
                </button>
                <div className="flex gap-1" role="group" aria-label={`Result for ${c.id}`}>
                  {(["Pass", "Fail", "Blocked"] as const).map(st => <button key={st} type="button" aria-pressed={c.status === st} onClick={() => result(c, c.status === st ? "Not run" : st)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.status === st ? statusTone[st] : "border border-sand text-muted hover:bg-pale"}`}>{st}</button>)}
                </div>
              </div>
              {open && (
                <div className="grid gap-2 border-t border-sand p-3 md:grid-cols-2">
                  <Field label="Test title" value={c.title} onChange={v => setCase(c.id, { title: v })} wide />
                  <Select label="Type" value={c.type} options={caseTypes} onChange={v => setCase(c.id, { type: v })} />
                  <Field label="Requirement (e.g. FR-3)" value={c.requirement} onChange={v => setCase(c.id, { requirement: v.slice(0, 20) })} />
                  <Area label="Preconditions" value={c.preconditions} onChange={v => setCase(c.id, { preconditions: v })} />
                  <Area label="Test data" value={c.data} onChange={v => setCase(c.id, { data: v })} />
                  <Area label="Steps" value={c.steps} onChange={v => setCase(c.id, { steps: v })} wide />
                  <Area label="Expected result" value={c.expected} onChange={v => setCase(c.id, { expected: v })} />
                  <Area label="Actual result" value={c.actual} onChange={v => setCase(c.id, { actual: v })} />
                  <div className="flex flex-wrap items-center gap-2 md:col-span-2">
                    <span className="text-xs text-muted">{c.lastRun ? `Last run ${c.lastRun}` : "Not run yet"}</span>
                    {c.status === "Fail" && <button type="button" onClick={() => logDefect(c)} className="btn-tertiary !py-1.5 text-xs"><Bug size={13} aria-hidden="true" />Log defect from this test</button>}
                    <button type="button" onClick={() => removeCase(c.id)} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-800"><Trash2 size={13} aria-hidden="true" />Delete</button>
                  </div>
                </div>
              )}
            </article>
          ); })}
          <button type="button" onClick={addCase} className="primary-btn !py-2 text-sm"><Plus size={15} aria-hidden="true" />Add test case</button>
        </section>
      ) : (
        <section aria-label="Defects" className="space-y-2">
          {doc.defects.length === 0 && <Empty text="No defects logged. When a test fails, log a defect with steps to reproduce, expected and actual results." />}
          {doc.defects.map(d => { const open = openId === d.id; return (
            <article key={d.id} className="rounded-2xl border border-sand bg-white" aria-label={d.id}>
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button type="button" onClick={() => setOpenId(open ? null : d.id)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <Bug size={16} className="text-rose-700" aria-hidden="true" /><span className="font-mono text-xs font-bold text-muted">{d.id}</span><span className="truncate font-semibold text-navy">{d.title || "Untitled defect"}</span>
                </button>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusTone[d.severity]}`}>{d.severity}</span>
                <label className="sr-only" htmlFor={`st-${d.id}`}>Status of {d.id}</label>
                <select id={`st-${d.id}`} value={d.status} onChange={e => setDefect(d.id, { status: e.target.value as Defect["status"] })} className="input-field !py-1 text-xs">{defectStatuses.map(o => <option key={o}>{o}</option>)}</select>
              </div>
              {open && (
                <div className="grid gap-2 border-t border-sand p-3 md:grid-cols-2">
                  <Field label="Summary" value={d.title} onChange={v => setDefect(d.id, { title: v })} wide />
                  <Select label="Severity" value={d.severity} options={severities} onChange={v => setDefect(d.id, { severity: v as Defect["severity"] })} />
                  <Select label="Priority" value={d.priority} options={priorities} onChange={v => setDefect(d.id, { priority: v })} />
                  <Field label="Found by test" value={d.testCase} onChange={v => setDefect(d.id, { testCase: v.slice(0, 12) })} />
                  <Field label="Environment (browser, device, build)" value={d.environment} onChange={v => setDefect(d.id, { environment: v.slice(0, 200) })} />
                  <Area label="Steps to reproduce" value={d.steps} onChange={v => setDefect(d.id, { steps: v })} wide />
                  <Area label="Expected" value={d.expected} onChange={v => setDefect(d.id, { expected: v })} />
                  <Area label="Actual" value={d.actual} onChange={v => setDefect(d.id, { actual: v })} />
                  <Field label="Assigned to" value={d.assignee} onChange={v => setDefect(d.id, { assignee: v.slice(0, 80) })} />
                  <Field label="Found on" value={d.found} onChange={v => setDefect(d.id, { found: v.slice(0, 10) })} />
                  <Area label="Notes / fix" value={d.notes} onChange={v => setDefect(d.id, { notes: v })} wide />
                  <div className="md:col-span-2"><button type="button" onClick={() => removeDefect(d.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800"><Trash2 size={13} aria-hidden="true" />Delete defect</button></div>
                </div>
              )}
            </article>
          ); })}
          <button type="button" onClick={() => logDefect()} className="primary-btn !py-2 text-sm"><Plus size={15} aria-hidden="true" />Log defect</button>
        </section>
      )}

      <SaveToProject tool="testing" kind="test-plan" defaultTitle={`Tests — ${doc.project || "my project"}`} loaded={loaded.loaded} getContent={() => ({ doc })}
        exports={[
          { label: "Test report (Markdown)", filename: "test-report.md", mime: "text/markdown", data: () => testReportMarkdown(doc) },
          { label: "Test report (HTML / print)", filename: "test-report.html", mime: "text/html", data: () => markdownToHtmlDocument("Test report", testReportMarkdown(doc)) },
          { label: "Test cases CSV", filename: "test-cases.csv", mime: "text/csv", data: () => casesCsv(doc) },
          { label: "Defects CSV", filename: "defects.csv", mime: "text/csv", data: () => defectsCsv(doc) },
        ]} />
    </div>
  );
}

function Stat({ label, value, bar, tone = "bg-terracotta" }: { label: string; value: string; bar: number; tone?: string }) {
  return <div className="rounded-2xl border border-sand bg-surface p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-2xl font-extrabold text-navy">{value}</p><div className="mt-2 h-1.5 rounded-full bg-pale" aria-hidden="true"><div className={`h-full rounded-full ${tone}`} style={{ width: `${bar}%` }} /></div></div>;
}
function Empty({ text }: { text: string }) { return <p className="rounded-2xl border-2 border-dashed border-sand p-6 text-center text-sm text-muted">{text}</p>; }
const useFieldId = useId;
function Field({ label, value, onChange, wide }: { label: string; value: string; onChange: (v: string) => void; wide?: boolean }) {
  const id = useFieldId();
  return <div className={wide ? "md:col-span-2" : ""}><label htmlFor={id} className="text-xs font-semibold text-muted">{label}</label><input id={id} value={value} maxLength={200} onChange={e => onChange(e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm" /></div>;
}
function Area({ label, value, onChange, wide }: { label: string; value: string; onChange: (v: string) => void; wide?: boolean }) {
  const id = useFieldId();
  return <div className={wide ? "md:col-span-2" : ""}><label htmlFor={id} className="text-xs font-semibold text-muted">{label}</label><textarea id={id} rows={wide ? 3 : 2} value={value} maxLength={4000} onChange={e => onChange(e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm" /></div>;
}
function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (v: string) => void }) {
  const id = useFieldId();
  return <div><label htmlFor={id} className="text-xs font-semibold text-muted">{label}</label><select id={id} value={value} onChange={e => onChange(e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm">{options.map(o => <option key={o}>{o}</option>)}</select></div>;
}
