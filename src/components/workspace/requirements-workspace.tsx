"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Lightbulb, Plus, Trash2 } from "lucide-react";
import {
  buildSrs, coverage, exampleDoc, emptyDoc, fields, moscow, newRow, requirementItems, riskLevel, riskScore, sanitizeRequirementsDoc,
  sectionMeta, sectionOrder, setPriority, testSummary, toCsv, type RequirementsDoc, type Row, type Scope, type SectionId, type TableSectionId,
} from "@/lib/requirements";
import { renderMarkdown, markdownToHtmlDocument } from "@/lib/markdown-client";
import { SaveToProject, type ExportOption } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

const scopeFields: { key: keyof Scope; label: string; hint: string; rows: number }[] = [
  { key: "purpose", label: "Purpose", hint: "One or two sentences: what problem does the website solve, for whom?", rows: 3 },
  { key: "objectives", label: "Objectives", hint: "One per line. Make them measurable where you can.", rows: 3 },
  { key: "inScope", label: "In scope", hint: "Features you WILL build. One per line.", rows: 4 },
  { key: "outOfScope", label: "Out of scope", hint: "Things you will NOT build this semester.", rows: 3 },
  { key: "deliverables", label: "Deliverables", hint: "What you will hand in.", rows: 3 },
  { key: "constraints", label: "Constraints", hint: "Time, budget, technology, team size.", rows: 3 },
  { key: "assumptions", label: "Assumptions", hint: "What you believe is true but have not confirmed.", rows: 2 },
  { key: "successCriteria", label: "Success criteria", hint: "How you will know the project worked.", rows: 2 },
];
const isTable = (s: SectionId): s is TableSectionId => (["stakeholders", "functional", "nonFunctional", "stories", "useCases", "risks", "tests"] as string[]).includes(s);
const levelStyle = { Low: "bg-teal-100 text-teal-900", Medium: "bg-amber-100 text-amber-900", High: "bg-rose-100 text-rose-900" };

export default function RequirementsWorkspace({ initialSection = "scope" }: { initialSection?: SectionId }) {
  const [doc, setDoc, resetDoc] = useLocalDraft<RequirementsDoc>("requirements", () => emptyDoc());
  const [section, setSection] = useState<SectionId>(sectionOrder.includes(initialSection) ? initialSection : "scope");
  const loaded = useArtifactFromUrl("requirements", a => { const d = sanitizeRequirementsDoc(a.artifact.content.doc); if (d) setDoc(d); });
  const meta = sectionMeta[section];
  const index = sectionOrder.indexOf(section);
  const counts = useMemo(() => Object.fromEntries(sectionOrder.map(s => [s, isTable(s) ? doc.tables[s].length : s === "moscow" || s === "traceability" ? requirementItems(doc).length : null])), [doc]);

  function updateRows(s: TableSectionId, rows: Row[]) { setDoc(d => ({ ...d, tables: { ...d.tables, [s]: rows } })); }
  function loadExample() {
    if (requirementItems(doc).length && !window.confirm("Replace your current work with the worked example?")) return;
    setDoc(exampleDoc());
  }
  function clearAll() { if (window.confirm("Clear every section? Save or export first if you want to keep it.")) resetDoc(); }

  const srs = useMemo(() => (section === "srs" ? buildSrs(doc) : ""), [doc, section]);
  const exports: ExportOption[] = [
    ...(isTable(section) ? [{ label: "CSV", filename: `${section}.csv`, mime: "text/csv", data: () => toCsv(section, doc.tables[section]) }] : []),
    { label: "SRS (Markdown)", filename: "srs.md", mime: "text/markdown", data: () => buildSrs(doc) },
    { label: "SRS (HTML / print)", filename: "srs.html", mime: "text/html", data: () => markdownToHtmlDocument(`SRS — ${doc.projectName || "Project"}`, buildSrs(doc)) },
    { label: "JSON", filename: "requirements.stackveya.json", mime: "application/json", data: () => JSON.stringify(doc, null, 2) },
  ];

  return (
    <div className="space-y-4" data-testid="requirements-workspace">
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1"><label htmlFor="re-project" className="text-sm font-semibold">Project name</label>
          <input id="re-project" value={doc.projectName} maxLength={120} onChange={e => setDoc(d => ({ ...d, projectName: e.target.value }))} placeholder="e.g. Student Appointment Booking" className="input-field mt-1 w-full !py-2 text-sm" /></div>
        <button type="button" onClick={loadExample} className="btn-tertiary !py-2 text-sm"><Lightbulb size={15} aria-hidden="true" />Load worked example</button>
        <button type="button" onClick={clearAll} className="btn-tertiary !py-2 text-sm"><Trash2 size={15} aria-hidden="true" />Clear all</button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_1fr]">
        <nav aria-label="Requirements sections" className="min-w-0 rounded-2xl border border-sand bg-surface p-2">
          <ol className="flex gap-1 overflow-x-auto lg:flex-col">
            {sectionOrder.map((s, i) => (
              <li key={s} className="shrink-0">
                <button type="button" onClick={() => setSection(s)} aria-current={section === s ? "step" : undefined}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${section === s ? "bg-navy text-white" : "text-navy hover:bg-pale"}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${section === s ? "bg-white/20" : "bg-pale"}`}>{i + 1}</span>
                  <span className="whitespace-nowrap lg:whitespace-normal">{sectionMeta[s].title}</span>
                  {counts[s] ? <span className={`ml-auto rounded-full px-1.5 text-[11px] ${section === s ? "bg-white/20" : "bg-pale text-muted"}`}>{counts[s]}</span> : null}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="re-section-title" className="min-w-0 rounded-2xl border border-sand bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex-1"><h2 id="re-section-title" className="text-xl font-bold text-navy">{meta.title}</h2><p className="mt-1 text-sm text-muted">{meta.purpose}</p></div>
            <p className="max-w-sm rounded-xl bg-pale px-3 py-2 text-xs leading-5 text-ink"><strong>Tip:</strong> {meta.tip}</p>
          </div>
          <div className="mt-4">
            {section === "scope" && <ScopeEditor scope={doc.scope} onChange={scope => setDoc(d => ({ ...d, scope }))} />}
            {isTable(section) && <TableEditor section={section} rows={doc.tables[section]} onChange={rows => updateRows(section, rows)} doc={doc} />}
            {section === "moscow" && <MoscowBoard doc={doc} onChange={setDoc} />}
            {section === "traceability" && <Traceability doc={doc} onChange={setDoc} />}
            {section === "srs" && <div className="sv-prose max-h-[640px] overflow-auto rounded-xl border border-sand bg-white p-5" data-testid="srs-preview" dangerouslySetInnerHTML={{ __html: renderMarkdown(srs) }} />}
          </div>
          <div className="mt-5 flex justify-between border-t border-sand pt-3">
            {index > 0 ? <button type="button" onClick={() => setSection(sectionOrder[index - 1])} className="btn-tertiary !py-2 text-sm"><ChevronLeft size={15} aria-hidden="true" />{sectionMeta[sectionOrder[index - 1]].title}</button> : <span />}
            {index < sectionOrder.length - 1 && <button type="button" onClick={() => setSection(sectionOrder[index + 1])} className="btn-tertiary !py-2 text-sm">{sectionMeta[sectionOrder[index + 1]].title}<ChevronRight size={15} aria-hidden="true" /></button>}
          </div>
        </section>
      </div>
      <SaveToProject tool="requirements" kind="requirements-set" defaultTitle={`Requirements — ${doc.projectName || "my project"}`} loaded={loaded.loaded}
        defaultMilestone={section === "tests" ? "testing" : section === "stories" ? "stories" : "requirements"}
        getContent={() => ({ doc })} exports={exports} />
    </div>
  );
}

function ScopeEditor({ scope, onChange }: { scope: Scope; onChange: (s: Scope) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {scopeFields.map(f => (
        <div key={f.key} className={f.key === "purpose" ? "md:col-span-2" : ""}>
          <label htmlFor={`scope-${f.key}`} className="text-sm font-semibold">{f.label}</label>
          <p id={`scope-${f.key}-hint`} className="text-xs text-muted">{f.hint}</p>
          <textarea id={`scope-${f.key}`} aria-describedby={`scope-${f.key}-hint`} rows={f.rows} maxLength={4000} value={scope[f.key]} onChange={e => onChange({ ...scope, [f.key]: e.target.value })} className="input-field mt-1 w-full !py-2 text-sm" />
        </div>
      ))}
    </div>
  );
}

function TableEditor({ section, rows, onChange, doc }: { section: TableSectionId; rows: Row[]; onChange: (r: Row[]) => void; doc: RequirementsDoc }) {
  const f = fields[section];
  const refs = requirementItems(doc);
  const summary = section === "tests" ? testSummary(doc) : null;
  function set(i: number, key: string, value: string) { onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r))); }
  function move(i: number, d: -1 | 1) { const j = i + d; if (j < 0 || j >= rows.length) return; const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; onChange(next); }
  function remove(i: number) { if (window.confirm(`Delete ${rows[i].id || "this row"}?`)) onChange(rows.filter((_, j) => j !== i)); }

  return (
    <div className="space-y-3">
      {summary && <p className="flex flex-wrap gap-2 text-xs font-bold">{Object.entries(summary).map(([k, v]) => <span key={k} className={`rounded-full px-2.5 py-1 ${k === "Pass" ? "bg-teal-100 text-teal-900" : k === "Fail" ? "bg-rose-100 text-rose-900" : k === "Blocked" ? "bg-amber-100 text-amber-900" : "bg-pale text-ink"}`}>{k}: {v}</span>)}</p>}
      {rows.length === 0 && <p className="rounded-xl border-2 border-dashed border-sand p-5 text-center text-sm text-muted">Nothing here yet. Add the first one, or load the worked example.</p>}
      <ol className="space-y-3">
        {rows.map((row, i) => {
          const score = section === "risks" ? riskScore(row) : 0;
          return (
            <li key={i} className="rounded-xl border border-sand bg-white p-3" aria-label={`${row.id || `Row ${i + 1}`}`}>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-sm font-bold text-navy">{row.id || `#${i + 1}`}</span>
                {section === "risks" && <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${levelStyle[riskLevel(score)]}`}>Score {score} · {riskLevel(score)}</span>}
                <span className="ml-auto flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${row.id || "row"} up`} className="rounded-lg p-1.5 text-muted hover:bg-pale disabled:opacity-30"><ArrowUp size={14} aria-hidden="true" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${row.id || "row"} down`} className="rounded-lg p-1.5 text-muted hover:bg-pale disabled:opacity-30"><ArrowDown size={14} aria-hidden="true" /></button>
                  <button type="button" onClick={() => remove(i)} aria-label={`Delete ${row.id || "row"}`} className="rounded-lg p-1.5 text-rose-800 hover:bg-rose-50"><Trash2 size={14} aria-hidden="true" /></button>
                </span>
              </div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {f.filter(x => x.key !== "id").map(field => {
                  const id = `${section}-${i}-${field.key}`;
                  const wide = field.type === "textarea" && ["requirement", "mainFlow", "acceptance", "steps", "risk", "expectations"].includes(field.key);
                  return (
                    <div key={field.key} className={wide ? "md:col-span-2 xl:col-span-3" : ""}>
                      <label htmlFor={id} className="text-xs font-semibold text-muted">{field.label}</label>
                      {field.type === "textarea" ? <textarea id={id} rows={wide ? 3 : 2} maxLength={4000} value={row[field.key] ?? ""} placeholder={field.placeholder} onChange={e => set(i, field.key, e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm" />
                        : field.type === "select" ? <select id={id} value={row[field.key] ?? ""} onChange={e => set(i, field.key, e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm">{field.options!.map(o => <option key={o}>{o}</option>)}</select>
                        : field.type === "number" ? <input id={id} type="number" min={1} max={5} value={row[field.key] ?? ""} onChange={e => set(i, field.key, e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm" />
                        : field.type === "ref" ? <select id={id} value={row[field.key] ?? ""} onChange={e => set(i, field.key, e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm"><option value="">— choose a requirement —</option>{refs.map(r => <option key={r.id} value={r.id}>{r.id} — {r.text.slice(0, 60)}</option>)}</select>
                        : <input id={id} value={row[field.key] ?? ""} maxLength={300} placeholder={field.placeholder} onChange={e => set(i, field.key, e.target.value)} className="input-field mt-0.5 w-full !py-1.5 text-sm" />}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" onClick={() => rows.length < 300 && onChange([...rows, newRow(section, rows)])} className="primary-btn !py-2 text-sm"><Plus size={15} aria-hidden="true" />Add {sectionMeta[section].idPrefix ?? "row"}</button>
    </div>
  );
}

function MoscowBoard({ doc, onChange }: { doc: RequirementsDoc; onChange: (d: RequirementsDoc) => void }) {
  const items = requirementItems(doc);
  if (!items.length) return <p className="rounded-xl border-2 border-dashed border-sand p-5 text-center text-sm text-muted">Add functional or non-functional requirements, or user stories, first.</p>;
  const tone = { Must: "border-terracotta-dark", Should: "border-navy", Could: "border-sage", "Won't": "border-sand" } as const;
  const total = items.length, must = items.filter(i => i.priority === "Must").length;
  return (
    <div>
      <p className="mb-3 text-sm">Must: <strong>{must}</strong> of {total} ({Math.round((must / total) * 100)}%). {must / total > 0.7 && <span className="text-rose-800">That is a lot of Musts — can any wait?</span>}</p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {moscow.map((p, pi) => (
          <section key={p} aria-label={`${p} have`} className={`rounded-xl border-t-4 bg-pale p-3 ${tone[p]}`}>
            <h3 className="font-bold text-navy">{p} {p === "Won't" ? "(this time)" : "have"} <span className="text-sm font-normal text-muted">({items.filter(i => i.priority === p).length})</span></h3>
            <ul className="mt-2 space-y-2">
              {items.filter(i => i.priority === p).map(i => (
                <li key={i.id} className="rounded-lg bg-white p-2 text-sm shadow-sm">
                  <p><strong>{i.id}</strong> {i.text}</p>
                  <div className="mt-1 flex gap-1">
                    {pi > 0 && <button type="button" onClick={() => onChange(setPriority(doc, i.id, moscow[pi - 1]))} className="rounded border border-sand px-1.5 text-xs" aria-label={`Move ${i.id} to ${moscow[pi - 1]}`}>← {moscow[pi - 1]}</button>}
                    {pi < 3 && <button type="button" onClick={() => onChange(setPriority(doc, i.id, moscow[pi + 1]))} className="rounded border border-sand px-1.5 text-xs" aria-label={`Move ${i.id} to ${moscow[pi + 1]}`}>{moscow[pi + 1]} →</button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function Traceability({ doc, onChange }: { doc: RequirementsDoc; onChange: (d: RequirementsDoc) => void }) {
  const items = requirementItems(doc);
  const cov = coverage(doc);
  if (!items.length) return <p className="rounded-xl border-2 border-dashed border-sand p-5 text-center text-sm text-muted">Add requirements or user stories first.</p>;
  function set(id: string, key: "design" | "implementation" | "tests" | "status", value: string) {
    const prev = doc.trace[id] ?? { design: "", implementation: "", tests: "", status: "" };
    onChange({ ...doc, trace: { ...doc.trace, [id]: { ...prev, [key]: value } } });
  }
  return (
    <div>
      <div className="mb-3">
        <div className="flex justify-between text-sm"><span>Test coverage</span><strong>{cov.covered}/{cov.total} ({cov.percent}%)</strong></div>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-pale" role="progressbar" aria-valuenow={cov.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Requirements covered by tests"><div className="h-full bg-sage" style={{ width: `${cov.percent}%` }} /></div>
        {cov.mustUncovered.length > 0 && <p role="status" className="mt-2 text-sm text-rose-800">Must requirements without a test: {cov.mustUncovered.join(", ")}</p>}
      </div>
      <div className="overflow-x-auto rounded-xl border border-sand">
        <table className="w-full min-w-[760px] text-left text-sm">
          <caption className="sr-only">Requirements traceability matrix</caption>
          <thead className="bg-pale text-xs uppercase tracking-wide text-muted"><tr><th scope="col" className="p-2">Requirement</th><th scope="col" className="p-2">Design</th><th scope="col" className="p-2">Implementation</th><th scope="col" className="p-2">Test cases</th><th scope="col" className="p-2">Status</th></tr></thead>
          <tbody>
            {items.map(i => {
              const l = doc.trace[i.id] ?? { design: "", implementation: "", tests: "", status: "" };
              const linked = doc.tables.tests.filter(t => t.requirement === i.id).map(t => t.id);
              return (
                <tr key={i.id} className="border-t border-sand align-top">
                  <th scope="row" className="p-2 font-normal"><strong>{i.id}</strong> <span className="text-xs text-muted">{i.priority}</span><p className="text-xs text-ink">{i.text.slice(0, 90)}</p></th>
                  {(["design", "implementation"] as const).map(k => <td key={k} className="p-2"><input aria-label={`${i.id} ${k}`} value={l[k]} maxLength={300} onChange={e => set(i.id, k, e.target.value)} placeholder={k === "design" ? "Wireframe, ERD table…" : "Component, route, file…"} className="input-field w-full !py-1 text-xs" /></td>)}
                  <td className="p-2"><input aria-label={`${i.id} tests`} value={l.tests} maxLength={300} onChange={e => set(i.id, "tests", e.target.value)} placeholder="TC-1, TC-2" className="input-field w-full !py-1 text-xs" />{linked.length > 0 && <p className="mt-1 text-[11px] text-teal-900">Linked in Test Cases: {linked.join(", ")}</p>}</td>
                  <td className="p-2"><select aria-label={`${i.id} status`} value={l.status} onChange={e => set(i.id, "status", e.target.value)} className="input-field w-full !py-1 text-xs"><option value="">—</option><option>Not started</option><option>In progress</option><option>Implemented</option><option>Verified</option></select></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
