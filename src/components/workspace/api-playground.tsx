"use client";

import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { editorLabel } from "@/lib/codemirror-a11y";
import { CheckCircle2, Plus, RotateCcw, Send, Trash2, XCircle } from "lucide-react";
import {
  assertionLabel, checkUrl, exampleRequests, handlePractice, initialPracticeState, methods, newRequestId, PRACTICE_BASE, practiceRoutes, runAssertions, toPostmanCollection,
  type ApiRequest, type ApiResponse, type Assertion, type AssertionResult, type KV, type Method, type PracticeState,
} from "@/lib/api-playground";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

type Draft = { collection: string; requests: ApiRequest[]; activeId: string };
const statusTone = (s: number) => (s >= 200 && s < 300 ? "bg-teal-100 text-teal-900" : s >= 400 ? "bg-rose-100 text-rose-900" : "bg-amber-100 text-amber-900");

function sanitizeRequests(input: unknown): ApiRequest[] | null {
  if (!Array.isArray(input)) return null;
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  return input.slice(0, 100).filter(r => r && typeof r === "object").map(r => {
    const x = r as Record<string, unknown>;
    return {
      id: str(x.id, 40) || newRequestId(), name: str(x.name, 120), method: (methods as readonly string[]).includes(x.method as string) ? (x.method as Method) : "GET",
      url: str(x.url, 2000), body: str(x.body, 50000),
      headers: Array.isArray(x.headers) ? x.headers.slice(0, 30).map(h => ({ key: str((h as KV).key, 200), value: str((h as KV).value, 2000), enabled: (h as KV).enabled !== false })) : [],
      tests: Array.isArray(x.tests) ? x.tests.slice(0, 30).map(t => ({ id: str((t as Assertion).id, 40) || newRequestId(), type: (["status", "bodyContains", "jsonEquals", "jsonExists", "timeBelow", "headerContains"].includes((t as Assertion).type) ? (t as Assertion).type : "status") as Assertion["type"], target: str((t as Assertion).target, 200), expected: str((t as Assertion).expected, 500) })) : [],
    };
  });
}

export default function ApiPlayground() {
  const [draft, setDraft] = useLocalDraft<Draft>("api-playground", () => { const r = exampleRequests(); return { collection: "My API tests", requests: r, activeId: r[0].id }; });
  const loaded = useArtifactFromUrl("api", a => { const r = sanitizeRequests(a.artifact.content.requests); if (r?.length) setDraft({ collection: String(a.artifact.content.collection ?? a.artifact.title).slice(0, 120), requests: r, activeId: r[0].id }); });
  const [practice, setPractice] = useState<PracticeState>(initialPracticeState);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [results, setResults] = useState<AssertionResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState<"body" | "headers" | "tests">("body");
  const [resTab, setResTab] = useState<"body" | "headers">("body");
  const req = draft.requests.find(r => r.id === draft.activeId) ?? draft.requests[0];

  function update(patch: Partial<ApiRequest>) { setDraft(d => ({ ...d, requests: d.requests.map(r => (r.id === req.id ? { ...r, ...patch } : r)) })); }
  function addRequest() { const r: ApiRequest = { id: newRequestId(), name: "New request", method: "GET", url: `${PRACTICE_BASE}/api/tasks`, headers: [], body: "", tests: [{ id: newRequestId(), type: "status", target: "", expected: "200" }] }; setDraft(d => ({ ...d, requests: [...d.requests, r].slice(0, 100), activeId: r.id })); }
  function removeRequest(id: string) { if (draft.requests.length <= 1 || !window.confirm("Delete this request?")) return; setDraft(d => { const requests = d.requests.filter(r => r.id !== id); return { ...d, requests, activeId: requests[0].id }; }); }

  async function send() {
    setError(null); setResponse(null); setResults([]);
    const check = checkUrl(req.url);
    if (!check.ok) { setError(check.error); return; }
    const headers: Record<string, string> = {};
    for (const h of req.headers) if (h.enabled && h.key.trim()) headers[h.key.trim().toLowerCase()] = h.value;
    setSending(true);
    const start = performance.now();
    try {
      let res: ApiResponse;
      if (check.practice) {
        await new Promise(r => setTimeout(r, 60 + Math.random() * 80));
        const out = handlePractice(practice, req.method, check.url, headers, req.body);
        setPractice(out.state);
        res = { ...out.res, timeMs: Math.round(performance.now() - start), sizeBytes: new TextEncoder().encode(out.res.body).length, source: "practice" };
      } else {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 15000);
        const r = await fetch(check.url, { method: req.method, headers, body: ["GET", "DELETE"].includes(req.method) || !req.body ? undefined : req.body, signal: controller.signal, credentials: "omit", redirect: "follow", cache: "no-store" });
        window.clearTimeout(timer);
        const text = (await r.text()).slice(0, 500_000);
        const h: Record<string, string> = {}; r.headers.forEach((v, k) => { h[k] = v; });
        let pretty = text; try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch { /* not JSON */ }
        res = { status: r.status, statusText: r.statusText, headers: h, body: pretty, timeMs: Math.round(performance.now() - start), sizeBytes: new TextEncoder().encode(text).length, source: "network" };
      }
      setResponse(res); setResults(runAssertions(req.tests, res));
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      setError(aborted ? "The request took longer than 15 seconds and was stopped." : "The request failed before a response arrived. Common causes: the server is offline, the URL is wrong, or the server does not allow requests from websites (CORS). Try it in Postman, or add CORS headers to your own API.");
    } finally { setSending(false); }
  }

  const passCount = results.filter(r => r.pass).length;
  return (
    <div className="space-y-4" data-testid="api-playground">
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="grid gap-4 lg:grid-cols-[230px_1fr]">
        <aside className="rounded-2xl border border-sand bg-surface p-3" aria-label="Requests">
          <label htmlFor="api-collection" className="text-xs font-bold uppercase tracking-wide text-muted">Collection</label>
          <input id="api-collection" value={draft.collection} maxLength={120} onChange={e => setDraft(d => ({ ...d, collection: e.target.value }))} className="input-field mt-1 w-full !py-1.5 text-sm" />
          <ul className="mt-3 space-y-1">
            {draft.requests.map(r => (
              <li key={r.id} className="flex items-center gap-1">
                <button type="button" onClick={() => { setDraft(d => ({ ...d, activeId: r.id })); setResponse(null); setResults([]); setError(null); }} aria-current={r.id === req.id ? "true" : undefined}
                  className={`min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm ${r.id === req.id ? "bg-navy text-white" : "hover:bg-pale"}`}>
                  <span className={`mr-1 font-mono text-[11px] font-bold ${r.id === req.id ? "text-peach" : "text-terracotta-dark"}`}>{r.method}</span>{r.name}
                </button>
                <button type="button" onClick={() => removeRequest(r.id)} aria-label={`Delete ${r.name}`} className="rounded p-1 text-muted hover:text-rose-800"><Trash2 size={13} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={addRequest} className="btn-tertiary mt-2 w-full !py-1.5 text-sm"><Plus size={14} aria-hidden="true" />New request</button>
          <details className="mt-3 text-xs"><summary className="cursor-pointer font-bold text-navy">Practice API routes</summary>
            <p className="mt-1 text-muted">Base URL <code className="break-all">{PRACTICE_BASE}</code> — runs in your browser, resets when you press Reset or reload.</p>
            <ul className="mt-1 space-y-0.5 font-mono text-[11px]">{practiceRoutes.map(r => <li key={r}>{r}</li>)}</ul>
            <button type="button" onClick={() => setPractice(initialPracticeState())} className="mt-2 inline-flex items-center gap-1 font-semibold text-terracotta-dark"><RotateCcw size={12} aria-hidden="true" />Reset practice data</button>
          </details>
        </aside>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            <label htmlFor="api-name" className="sr-only">Request name</label>
            <input id="api-name" value={req.name} maxLength={120} onChange={e => update({ name: e.target.value })} className="input-field !py-1.5 text-sm font-semibold" />
          </div>
          <form onSubmit={e => { e.preventDefault(); void send(); }} className="flex flex-wrap gap-2">
            <label htmlFor="api-method" className="sr-only">Method</label>
            <select id="api-method" value={req.method} onChange={e => update({ method: e.target.value as Method })} className="input-field !py-2 font-mono text-sm font-bold">{methods.map(m => <option key={m}>{m}</option>)}</select>
            <label htmlFor="api-url" className="sr-only">Request URL</label>
            <input id="api-url" value={req.url} onChange={e => update({ url: e.target.value })} maxLength={2000} spellCheck={false} className="input-field min-w-0 flex-1 !py-2 font-mono text-sm" />
            <button disabled={sending} className="primary-btn !py-2 text-sm"><Send size={14} aria-hidden="true" />{sending ? "Sending…" : "Send"}</button>
          </form>
          <p className="text-xs text-muted">{checkUrl(req.url).ok && (checkUrl(req.url) as { practice: boolean }).practice ? "Practice API: handled inside your browser, nothing is sent over the network." : "Sent directly from your browser to this server (StackVeya does not see or proxy it). The server must allow CORS. Never paste real passwords or secret keys."}</p>

          <div className="rounded-2xl border border-sand">
            <div role="tablist" aria-label="Request details" className="flex gap-1 border-b border-sand p-1.5">
              {(["body", "headers", "tests"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${tab === t ? "bg-pale text-navy" : "text-muted"}`}>{t}{t === "headers" && req.headers.length ? ` (${req.headers.length})` : ""}{t === "tests" && req.tests.length ? ` (${req.tests.length})` : ""}</button>)}
            </div>
            <div className="p-3" role="tabpanel">
              {tab === "body" && (["GET", "DELETE"].includes(req.method)
                ? <p className="text-sm text-muted">{req.method} requests usually have no body. Use query parameters in the URL, e.g. <code>?year=2</code>.</p>
                : <div className="overflow-hidden rounded-xl border border-sand text-sm"><CodeMirror value={req.body} height="160px" extensions={[javascript(), editorLabel("Request body (JSON)")]} onChange={v => update({ body: v.slice(0, 50000) })} aria-label="Request body (JSON)" /></div>)}
              {tab === "headers" && <KVEditor items={req.headers} onChange={headers => update({ headers })} />}
              {tab === "tests" && <TestsEditor tests={req.tests} onChange={tests => update({ tests })} />}
            </div>
          </div>

          {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          {response && (
            <section aria-label="Response" className="rounded-2xl border border-sand" data-testid="api-response">
              <div className="flex flex-wrap items-center gap-3 border-b border-sand p-3 text-sm">
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${statusTone(response.status)}`}>{response.status} {response.statusText}</span>
                <span>{response.timeMs} ms</span><span>{response.sizeBytes} B</span>
                <span className="text-xs text-muted">{response.source === "practice" ? "Practice API (in browser)" : "Network"}</span>
                <div role="tablist" aria-label="Response details" className="ml-auto flex gap-1">{(["body", "headers"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={resTab === t} onClick={() => setResTab(t)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${resTab === t ? "bg-pale text-navy" : "text-muted"}`}>{t}</button>)}</div>
              </div>
              {resTab === "body"
                ? <pre className="max-h-80 overflow-auto bg-ink p-3 text-xs leading-5 text-white">{response.body || "(empty body)"}</pre>
                : <dl className="max-h-80 overflow-auto p-3 font-mono text-xs">{Object.entries(response.headers).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="font-bold">{k}:</dt><dd className="break-all">{v}</dd></div>)}</dl>}
              {results.length > 0 && (
                <div className="border-t border-sand p-3">
                  <h3 className="text-sm font-bold">Tests: {passCount}/{results.length} passed</h3>
                  <ul className="mt-1 space-y-1 text-sm">{results.map(r => <li key={r.id} className="flex items-center gap-2">{r.pass ? <CheckCircle2 size={15} className="text-teal-700" aria-hidden="true" /> : <XCircle size={15} className="text-rose-700" aria-hidden="true" />}<span>{r.pass ? "PASS" : "FAIL"} — {r.label}</span>{r.detail && <span className="text-xs text-muted">({r.detail})</span>}</li>)}</ul>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
      <SaveToProject tool="api" kind="collection" defaultTitle={draft.collection} loaded={loaded.loaded} getContent={() => ({ collection: draft.collection, requests: draft.requests })}
        exports={[{ label: "Postman collection", filename: "stackveya.postman_collection.json", mime: "application/json", data: () => JSON.stringify(toPostmanCollection(draft.collection, draft.requests), null, 2) }]} />
    </div>
  );
}

function KVEditor({ items, onChange }: { items: KV[]; onChange: (v: KV[]) => void }) {
  return (
    <div className="space-y-2">
      {items.map((h, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <input type="checkbox" checked={h.enabled} onChange={e => onChange(items.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))} aria-label={`Use header ${h.key || i + 1}`} className="accent-[#A15F49]" />
          <input aria-label="Header name" value={h.key} placeholder="Content-Type" maxLength={200} onChange={e => onChange(items.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} className="input-field w-40 !py-1.5 font-mono text-xs" />
          <input aria-label="Header value" value={h.value} placeholder="application/json" maxLength={2000} onChange={e => onChange(items.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className="input-field min-w-0 flex-1 !py-1.5 font-mono text-xs" />
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove header" className="rounded p-1 text-muted hover:text-rose-800"><Trash2 size={13} aria-hidden="true" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, { key: "", value: "", enabled: true }].slice(0, 30))} className="btn-tertiary !py-1.5 text-sm"><Plus size={14} aria-hidden="true" />Add header</button>
    </div>
  );
}

function TestsEditor({ tests, onChange }: { tests: Assertion[]; onChange: (t: Assertion[]) => void }) {
  const set = (i: number, patch: Partial<Assertion>) => onChange(tests.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">Checks run after every Send. They export as Postman tests (pm.test).</p>
      {tests.map((t, i) => (
        <div key={t.id} className="flex flex-wrap items-center gap-2">
          <select aria-label="Check type" value={t.type} onChange={e => set(i, { type: e.target.value as Assertion["type"] })} className="input-field !py-1.5 text-xs">
            <option value="status">Status code is</option><option value="jsonEquals">JSON value equals</option><option value="jsonExists">JSON value exists</option>
            <option value="bodyContains">Body contains</option><option value="headerContains">Header contains</option><option value="timeBelow">Time below (ms)</option>
          </select>
          {["jsonEquals", "jsonExists", "headerContains"].includes(t.type) && <input aria-label="Path or header name" value={t.target} placeholder={t.type === "headerContains" ? "content-type" : "data[0].title"} maxLength={200} onChange={e => set(i, { target: e.target.value })} className="input-field w-36 !py-1.5 font-mono text-xs" />}
          {t.type !== "jsonExists" && <input aria-label="Expected value" value={t.expected} placeholder={t.type === "status" ? "200" : "value"} maxLength={500} onChange={e => set(i, { expected: e.target.value })} className="input-field w-36 !py-1.5 font-mono text-xs" />}
          <span className="text-xs text-muted">{assertionLabel(t)}</span>
          <button type="button" onClick={() => onChange(tests.filter((_, j) => j !== i))} aria-label="Remove check" className="ml-auto rounded p-1 text-muted hover:text-rose-800"><Trash2 size={13} aria-hidden="true" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...tests, { id: newRequestId(), type: "status" as const, target: "", expected: "200" }].slice(0, 30))} className="btn-tertiary !py-1.5 text-sm"><Plus size={14} aria-hidden="true" />Add check</button>
    </div>
  );
}
