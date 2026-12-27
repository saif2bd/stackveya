"use client";

import { editorLabel } from "@/lib/codemirror-a11y";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import JSZip from "jszip";
import { Eraser, FilePlus2, Maximize2, Minimize2, Monitor, Play, RotateCcw, Smartphone, Tablet, X } from "lucide-react";
import { buildPreviewDocument, codeTemplates, getTemplate, languageOf, MAX_FILE_CHARS, PREVIEW_SANDBOX, validateFileName, type WorkspaceFile } from "@/lib/code-workspace";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

type LogLine = { level: "log" | "info" | "warn" | "error"; text: string; at: string };
type Draft = { files: WorkspaceFile[]; active: string; template: string };
const widths = { desktop: "100%", tablet: "768px", mobile: "390px" } as const;

function newToken() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }

export default function CodeWorkspace({ initialTemplate = "first-page" }: { initialTemplate?: string }) {
  const [draft, setDraft, resetDraft] = useLocalDraft<Draft>("code-workspace", () => {
    const t = getTemplate(initialTemplate);
    return { files: structuredClone(t.files), active: t.files[0].name, template: t.id };
  });
  const loaded = useArtifactFromUrl("code", ({ artifact }) => {
    const files = Array.isArray(artifact.content.files) ? (artifact.content.files as WorkspaceFile[]).filter(f => typeof f?.name === "string" && typeof f?.content === "string") : [];
    if (files.length) setDraft({ files, active: files[0].name, template: "saved" });
  });
  const [viewport, setViewport] = useState<keyof typeof widths>("desktop");
  const [autoRun, setAutoRun] = useState(true);
  const [runDoc, setRunDoc] = useState<{ doc: string; token: string }>(() => { const token = newToken(); return { doc: buildPreviewDocument(draft.files, "index.html", token), token }; });
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [split, setSplit] = useState(50);
  const [fullscreen, setFullscreen] = useState(false);
  const [newName, setNewName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const active = draft.files.find(f => f.name === draft.active) ?? draft.files[0];
  const entry = draft.files.some(f => f.name === "index.html") ? "index.html" : (draft.files.find(f => languageOf(f.name) === "html")?.name ?? "index.html");
  const extensions = useMemo(() => {
    const lang = languageOf(active?.name ?? "");
    const label = editorLabel(`Code editor: ${active?.name ?? "file"}`);
    return [lang === "css" ? css() : lang === "javascript" ? javascript() : html(), label];
  }, [active?.name]);

  const run = useCallback(() => {
    const token = newToken();
    setLogs([]);
    setRunDoc({ doc: buildPreviewDocument(draft.files, entry, token), token });
  }, [draft.files, entry]);

  // Auto-run shortly after typing stops.
  useEffect(() => {
    if (!autoRun) return;
    const t = window.setTimeout(run, 600);
    return () => window.clearTimeout(t);
  }, [autoRun, run]);

  // Console messages from the sandboxed preview. Only accept messages from our iframe with the current token.
  // Layout effect: listen before the new iframe can post, or Safari drops the first messages.
  useLayoutEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { __stackveya?: string; level?: LogLine["level"]; args?: string[] };
      if (event.source !== frame.current?.contentWindow || !data || data.__stackveya !== runDoc.token) return;
      const level = (["log", "info", "warn", "error"] as const).includes(data.level as LogLine["level"]) ? data.level! : "log";
      const text = (Array.isArray(data.args) ? data.args : []).map(String).join(" ").slice(0, 2000);
      setLogs(prev => [...prev.slice(-199), { level, text, at: new Date().toLocaleTimeString() }]);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [runDoc.token]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function updateActive(content: string) {
    setDraft(d => ({ ...d, files: d.files.map(f => f.name === d.active ? { ...f, content: content.slice(0, MAX_FILE_CHARS) } : f) }));
  }
  function addFile(e: React.FormEvent) {
    e.preventDefault();
    const err = validateFileName(newName, draft.files.map(f => f.name));
    if (err) { setFileError(err); return; }
    const name = newName.trim();
    setDraft(d => ({ ...d, files: [...d.files, { name, content: languageOf(name) === "html" ? "<!doctype html>\n<html lang=\"en\">\n<head>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n\n</body>\n</html>\n" : "" }], active: name }));
    setNewName(""); setFileError(null);
  }
  function removeFile(name: string) {
    if (draft.files.length <= 1 || name === "index.html") return;
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    setDraft(d => { const files = d.files.filter(f => f.name !== name); return { ...d, files, active: d.active === name ? files[0].name : d.active }; });
  }
  function loadTemplate(id: string) {
    if (!window.confirm("Replace your current files with this template? Download or save first if you want to keep them.")) return;
    const t = getTemplate(id);
    setDraft({ files: structuredClone(t.files), active: t.files[0].name, template: t.id });
  }
  function reset() {
    if (!window.confirm("Reset to the starting template? Your current files in this browser will be replaced.")) return;
    resetDraft();
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch { setFullscreen(f => !f); /* fallback: CSS-only "fullscreen" */ }
  }
  async function zip() {
    const z = new JSZip();
    for (const f of draft.files) z.file(f.name, f.content);
    return z.generateAsync({ type: "blob" });
  }

  function onSplitterKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft") { e.preventDefault(); setSplit(s => Math.max(25, s - 5)); }
    if (e.key === "ArrowRight") { e.preventDefault(); setSplit(s => Math.min(75, s + 5)); }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current || !root.current) return;
    const box = root.current.querySelector("[data-split]")!.getBoundingClientRect();
    setSplit(Math.min(75, Math.max(25, ((e.clientX - box.left) / box.width) * 100)));
  }

  const errors = logs.filter(l => l.level === "error").length;
  const cssFull = fullscreen && !document.fullscreenElement;

  return (
    <div ref={root} className={`rounded-3xl border border-sand bg-surface ${cssFull ? "fixed inset-0 z-50 overflow-auto rounded-none" : ""} ${fullscreen ? "p-3" : ""}`} data-testid="code-workspace" onPointerMove={onPointerMove} onPointerUp={() => { dragging.current = false; }}>
      {loaded.status === "loading" && <p role="status" className="p-3 text-sm text-muted">Opening saved work…</p>}
      {loaded.status === "error" && <p role="alert" className="m-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="flex flex-wrap items-center gap-2 border-b border-sand p-3">
        <label htmlFor="code-template" className="sr-only">Starter template</label>
        <select id="code-template" value={codeTemplates.some(t => t.id === draft.template) ? draft.template : ""} onChange={e => e.target.value && loadTemplate(e.target.value)} className="input-field !py-2 text-sm">
          <option value="">Templates…</option>
          {codeTemplates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <button type="button" onClick={run} className="primary-btn !px-3 !py-2 text-sm"><Play size={14} aria-hidden="true" />Run</button>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={autoRun} onChange={e => setAutoRun(e.target.checked)} className="accent-[#A15F49]" />Auto-run</label>
        <div role="group" aria-label="Preview size" className="ml-auto flex rounded-xl border border-sand p-0.5">
          {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([k, Icon]) => (
            <button key={k} type="button" aria-pressed={viewport === k} onClick={() => setViewport(k)} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize ${viewport === k ? "bg-navy text-white" : "text-navy"}`}><Icon size={14} className="mr-1 inline" aria-hidden="true" />{k}</button>
          ))}
        </div>
        <button type="button" onClick={toggleFullscreen} className="btn-tertiary !px-3 !py-2 text-sm" aria-pressed={fullscreen}>{fullscreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}{fullscreen ? "Exit full screen" : "Full screen"}</button>
        <button type="button" onClick={reset} className="btn-tertiary !px-3 !py-2 text-sm"><RotateCcw size={14} aria-hidden="true" />Reset</button>
      </div>

      <div data-split className="grid gap-0 lg:[grid-template-columns:var(--split)_10px_1fr]" style={{ ["--split" as string]: `${split}%` }}>
        {/* Editor */}
        <div className="min-w-0 border-b border-sand lg:border-b-0">
          <div className="flex flex-wrap items-center gap-1 border-b border-sand bg-pale px-2 py-1.5" role="group" aria-label="Files">
            {draft.files.map(f => (
              <span key={f.name} className="inline-flex items-center">
                <button type="button" aria-pressed={f.name === active?.name} onClick={() => setDraft(d => ({ ...d, active: f.name }))} className={`rounded-lg px-2.5 py-1 font-mono text-xs ${f.name === active?.name ? "bg-surface font-bold text-navy shadow-sm" : "text-muted hover:text-navy"}`}>{f.name}</button>
                {f.name !== "index.html" && draft.files.length > 1 && <button type="button" onClick={() => removeFile(f.name)} aria-label={`Delete ${f.name}`} className="grid h-6 w-6 place-items-center rounded text-muted hover:text-rose-700"><X size={13} aria-hidden="true" /></button>}
              </span>
            ))}
            <form onSubmit={addFile} className="ml-auto flex items-center gap-1">
              <label htmlFor="new-file" className="sr-only">New file name</label>
              <input id="new-file" value={newName} onChange={e => setNewName(e.target.value)} placeholder="new.js" className="w-24 rounded-lg border border-sand bg-surface px-2 py-1 font-mono text-xs" />
              <button className="grid h-7 w-7 place-items-center rounded-lg text-navy hover:bg-surface" aria-label="Add file"><FilePlus2 size={15} aria-hidden="true" /></button>
            </form>
          </div>
          {fileError && <p role="alert" className="bg-rose-50 px-3 py-1.5 text-xs text-rose-800">{fileError}</p>}
          <div className="text-sm" role="group" aria-label={`Editor for ${active?.name}`}>
            <CodeMirror value={active?.content ?? ""} height={fullscreen ? "calc(100vh - 260px)" : "460px"} extensions={extensions} onChange={updateActive}
              basicSetup={{ lineNumbers: true, foldGutter: true, autocompletion: true, bracketMatching: true, closeBrackets: true, indentOnInput: true }} />
          </div>
        </div>

        {/* Splitter (desktop) */}
        <div role="separator" aria-orientation="vertical" aria-label="Resize editor and preview" aria-valuemin={25} aria-valuemax={75} aria-valuenow={Math.round(split)} tabIndex={0}
          onKeyDown={onSplitterKey} onPointerDown={e => { dragging.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          className="hidden cursor-col-resize items-center justify-center bg-pale hover:bg-sand focus-visible:bg-sand lg:flex"><span className="h-10 w-1 rounded bg-[#C9BFB5]" aria-hidden="true" /></div>

        {/* Preview + console */}
        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-sand bg-pale px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted"><span>Live preview · {viewport}</span><span className="normal-case tracking-normal">Runs only in your browser (sandboxed)</span></div>
          <div className="overflow-auto bg-[#EFE6DE] p-3">
            <iframe ref={frame} key={runDoc.token} title="Live website preview" sandbox={PREVIEW_SANDBOX} referrerPolicy="no-referrer" srcDoc={runDoc.doc}
              className="mx-auto block rounded-lg bg-white shadow" style={{ width: widths[viewport], maxWidth: "100%", height: fullscreen ? "calc(100vh - 420px)" : "320px", border: 0 }} />
          </div>
          <div className="border-t border-sand">
            <div className="flex items-center justify-between px-3 py-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">Console {errors > 0 && <span className="ml-1 rounded-full bg-rose-100 px-2 text-rose-800">{errors} error{errors > 1 ? "s" : ""}</span>}</h3>
              <button type="button" onClick={() => setLogs([])} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-navy"><Eraser size={12} aria-hidden="true" />Clear</button>
            </div>
            <ol aria-live="polite" aria-label="Console output" className="max-h-36 overflow-auto bg-ink px-3 py-2 font-mono text-xs leading-5" data-testid="console">
              {logs.length === 0 && <li className="text-white/60">console.log output and errors appear here.</li>}
              {logs.map((l, i) => <li key={i} className={l.level === "error" ? "text-rose-300" : l.level === "warn" ? "text-amber-200" : "text-white"}><span className="text-white/40">{l.at}</span> {l.text}</li>)}
            </ol>
          </div>
        </div>
      </div>

      <div className="border-t border-sand p-3">
        <SaveToProject tool="code" kind="web-page" defaultTitle="My web page" loaded={loaded.loaded}
          getContent={() => ({ files: draft.files })}
          exports={[{ label: "Download ZIP", filename: "stackveya-website.zip", mime: "application/zip", data: zip },
            { label: "Download single HTML", filename: "index.html", mime: "text/html", data: () => buildPreviewDocument(draft.files, entry, "", false) }]} />
        <p className="mt-2 text-xs text-muted">Your files are kept in this browser automatically. Use Save to project to keep them in your account.</p>
      </div>
    </div>
  );
}
