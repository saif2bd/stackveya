"use client";

import { useMemo } from "react";
import { ClipboardCopy, Plus, Trash2 } from "lucide-react";
import { evaluatePrompt, promptExamples } from "@/lib/prompt-coach";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

/**
 * Stage 2 Prompt Builder. Builds a structured prompt from parts and scores it with the transparent
 * rule-based rubric (no AI call, nothing leaves the browser). Learners paste the prompt into the AI
 * tool of their choice themselves; the AI review with history stays in each project's Prompt page.
 */
type Parts = { role: string; context: string; task: string; requirements: string; constraints: string; output: string; acceptance: string };
type Version = { id: string; label: string; text: string };
type Draft = { parts: Parts; versions: Version[] };

const partFields: { key: keyof Parts; label: string; hint: string; placeholder: string }[] = [
  { key: "role", label: "Role", hint: "Who should the AI act as?", placeholder: "Act as a patient front-end mentor for second-year students." },
  { key: "context", label: "Context", hint: "Project, users and what already exists.", placeholder: "I am building a student appointment booking website for my university clinic. Users are students on phones." },
  { key: "task", label: "Task", hint: "One clear thing to do.", placeholder: "Create the booking page layout." },
  { key: "requirements", label: "Requirements", hint: "Sections, features, technologies. One per line.", placeholder: "Header with logo and navigation\nList of free time slots as cards\nBook button on each card\nUse semantic HTML and CSS only" },
  { key: "constraints", label: "Constraints", hint: "What to avoid; accessibility, responsiveness, scope.", placeholder: "Do not use any framework\nMust be keyboard accessible with visible focus\nMust work at 375px wide" },
  { key: "output", label: "Output format", hint: "Exactly what you want back.", placeholder: "Return index.html and styles.css in separate code blocks, then a 3-line explanation." },
  { key: "acceptance", label: "Acceptance checks", hint: "How you will verify it worked.", placeholder: "The page opens without errors\nNo sideways scrolling on a 375px screen\nAll buttons reachable with Tab" },
];
const emptyParts = (): Parts => ({ role: "", context: "", task: "", requirements: "", constraints: "", output: "", acceptance: "" });
const bullets = (s: string) => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => `- ${l.replace(/^[-*]\s*/, "")}`).join("\n");

export function assemblePrompt(p: Parts): string {
  return [
    p.role.trim(),
    p.context.trim() && `Context: ${p.context.trim()}`,
    p.task.trim() && `Task: ${p.task.trim()}`,
    p.requirements.trim() && `Requirements:\n${bullets(p.requirements)}`,
    p.constraints.trim() && `Constraints:\n${bullets(p.constraints)}`,
    p.output.trim() && `Output: ${p.output.trim()}`,
    p.acceptance.trim() && `The result must pass these checks:\n${bullets(p.acceptance)}`,
  ].filter(Boolean).join("\n\n");
}

export default function PromptBuilder() {
  const [draft, setDraft] = useLocalDraft<Draft>("prompt-builder", () => ({ parts: emptyParts(), versions: [] }));
  const loaded = useArtifactFromUrl("prompt", a => {
    const c = a.artifact.content as { parts?: Partial<Parts>; versions?: Version[] };
    const parts = emptyParts(); for (const k of Object.keys(parts) as (keyof Parts)[]) parts[k] = typeof c.parts?.[k] === "string" ? c.parts[k]!.slice(0, 3000) : "";
    const versions = Array.isArray(c.versions) ? c.versions.filter(v => v && typeof v.text === "string").slice(0, 10).map((v, i) => ({ id: String(v.id ?? i), label: String(v.label ?? `Version ${i + 1}`).slice(0, 60), text: v.text.slice(0, 5000) })) : [];
    setDraft({ parts, versions });
  });
  const prompt = useMemo(() => assemblePrompt(draft.parts), [draft.parts]);
  const rubric = useMemo(() => evaluatePrompt(prompt), [prompt]);
  const set = (k: keyof Parts, v: string) => setDraft(d => ({ ...d, parts: { ...d.parts, [k]: v.slice(0, 3000) } }));

  function snapshot() { if (!prompt.trim()) return; setDraft(d => ({ ...d, versions: [...d.versions, { id: `v${Date.now()}`, label: `Version ${d.versions.length + 1}`, text: prompt }].slice(-10) })); }
  function loadExample(text: string) {
    if (Object.values(draft.parts).some(Boolean) && !window.confirm("Replace your current parts with this example?")) return;
    setDraft(d => ({ ...d, parts: { ...emptyParts(), role: "", task: text } }));
  }

  return (
    <div className="space-y-4" data-testid="prompt-builder">
      <p className="rounded-xl bg-pale p-3 text-sm">Build the prompt here, then copy it into the AI tool you choose (ChatGPT, Claude, Gemini, Google AI Studio…). <strong>Nothing is sent to an AI from this page.</strong> The score uses transparent rules and is a teaching aid, not an AI quality rating. Never paste passwords, API keys or private personal data into an AI tool.</p>
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5"><span className="text-xs font-semibold text-muted">Examples:</span>{promptExamples.map(e => <button key={e.title} type="button" onClick={() => loadExample(e.text)} className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs hover:bg-pale">{e.title}</button>)}</div>
          {partFields.map(f => (
            <div key={f.key}>
              <label htmlFor={`pb-${f.key}`} className="text-sm font-semibold">{f.label} <span className="font-normal text-muted">— {f.hint}</span></label>
              <textarea id={`pb-${f.key}`} rows={["requirements", "constraints", "acceptance"].includes(f.key) ? 3 : 2} value={draft.parts[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} className="input-field mt-1 w-full !py-2 text-sm" />
            </div>
          ))}
        </div>
        <aside className="space-y-3 xl:sticky xl:top-24 xl:self-start">
          <section className="rounded-2xl border border-sand bg-surface p-4" aria-labelledby="pb-score">
            <h2 id="pb-score" className="flex items-baseline justify-between font-bold text-navy">Prompt checklist <span className="text-2xl" data-testid="prompt-score">{rubric.total}<span className="text-sm text-muted">/20</span></span></h2>
            <ul className="mt-2 space-y-2">
              {rubric.dimensions.map(d => (
                <li key={d.name} className="text-sm">
                  <div className="flex justify-between"><span className="font-semibold">{d.name}</span><span>{d.score}/4</span></div>
                  <div className="mt-0.5 h-1.5 rounded-full bg-pale" aria-hidden="true"><div className="h-full rounded-full bg-terracotta" style={{ width: `${(d.score / 4) * 100}%` }} /></div>
                  {d.score < 4 && <p className="mt-0.5 text-xs text-muted">{d.nextStep}</p>}
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-sand bg-white p-4" aria-labelledby="pb-preview">
            <div className="flex items-center justify-between"><h2 id="pb-preview" className="font-bold text-navy">Your prompt</h2>
              <div className="flex gap-1">
                <button type="button" onClick={() => void navigator.clipboard?.writeText(prompt)} disabled={!prompt} className="btn-tertiary !px-2 !py-1 text-xs"><ClipboardCopy size={13} aria-hidden="true" />Copy</button>
                <button type="button" onClick={snapshot} disabled={!prompt} className="btn-tertiary !px-2 !py-1 text-xs"><Plus size={13} aria-hidden="true" />Keep version</button>
              </div></div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-pale p-3 text-xs">{prompt || "Fill in the parts on the left."}</pre>
          </section>
          {draft.versions.length > 0 && (
            <section className="rounded-2xl border border-sand bg-white p-4" aria-labelledby="pb-versions">
              <h2 id="pb-versions" className="font-bold text-navy">Compare versions</h2>
              <ol className="mt-2 space-y-2">{draft.versions.map(v => { const r = evaluatePrompt(v.text); return (
                <li key={v.id} className="rounded-lg border border-sand p-2 text-xs">
                  <div className="flex items-center gap-2"><strong>{v.label}</strong><span className="rounded-full bg-pale px-2">{r.total}/20</span><span className="text-muted">{v.text.length} chars</span>
                    <button type="button" onClick={() => setDraft(d => ({ ...d, versions: d.versions.filter(x => x.id !== v.id) }))} aria-label={`Delete ${v.label}`} className="ml-auto text-muted hover:text-rose-800"><Trash2 size={12} aria-hidden="true" /></button></div>
                  <details><summary className="cursor-pointer text-terracotta-dark">Show text</summary><pre className="mt-1 whitespace-pre-wrap">{v.text}</pre></details>
                </li>); })}</ol>
            </section>
          )}
        </aside>
      </div>
      <SaveToProject tool="prompt" kind="prompt" defaultTitle={draft.parts.task.slice(0, 60) || "AI prompt"} loaded={loaded.loaded} getContent={() => ({ parts: draft.parts, versions: draft.versions, prompt, score: rubric.total })}
        exports={[{ label: "Text", filename: "prompt.txt", mime: "text/plain", data: () => prompt }]} />
    </div>
  );
}
