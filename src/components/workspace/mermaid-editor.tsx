"use client";

import { editorLabel } from "@/lib/codemirror-a11y";
import { useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import DOMPurify from "dompurify";
import { mermaidTemplates, mermaidTypeOf, validateMermaid } from "@/lib/diagram";
import { SaveToProject } from "@/components/workspace/save-to-project";
import type { LoadedArtifact } from "@/components/workspace/use-workspace";

type MermaidApi = { initialize: (c: Record<string, unknown>) => void; render: (id: string, text: string) => Promise<{ svg: string }> };
let mermaidPromise: Promise<MermaidApi> | null = null;
/** Mermaid (~1–2 MB) is code-split and only downloaded when the Text tab is opened. */
function loadMermaid() {
  mermaidPromise ??= import("mermaid").then(m => {
    const api = m.default as unknown as MermaidApi;
    // securityLevel "strict": no click handlers or HTML labels; output is also sanitised below.
    api.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", fontFamily: "inherit",
      themeVariables: { primaryColor: "#F4EEE7", primaryBorderColor: "#1D2D40", primaryTextColor: "#151E2C", lineColor: "#1D2D40", secondaryColor: "#E4DCD4", tertiaryColor: "#FEFCFB" } });
    return api;
  });
  return mermaidPromise;
}

async function svgToPng(svg: string): Promise<Blob> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("Could not draw the diagram.")); img.src = url; });
    const scale = 2, w = Math.min(4000, img.width || 800), h = Math.min(4000, img.height || 600);
    const canvas = document.createElement("canvas"); canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext("2d")!; ctx.fillStyle = "#FEFCFB"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error("PNG export failed."))), "image/png"));
  } finally { URL.revokeObjectURL(url); }
}

const mermaidExtensions = [editorLabel("Mermaid diagram source")];

export function MermaidEditor({ value, onChange, loaded }: { value: string; onChange: (v: string) => void; loaded?: LoadedArtifact }) {
  const source = value || mermaidTemplates[0].code;
  const [svg, setSvg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const counter = useRef(0);
  const problem = useMemo(() => validateMermaid(source), [source]);

  useEffect(() => {
    if (problem) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        const mermaid = await loadMermaid();
        counter.current += 1;
        const { svg: out } = await mermaid.render(`sv-mermaid-${counter.current}`, source);
        if (!cancelled) { setSvg(DOMPurify.sanitize(out, { USE_PROFILES: { svg: true, svgFilters: true, html: true } })); setError(null); }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message.split("\n").slice(0, 3).join(" ") : "Diagram has an error.");
      }
    }, 450);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [source, problem]);

  const shownError = problem ?? error;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div><label htmlFor="mm-template" className="block text-xs font-bold uppercase tracking-wide text-muted">Example</label>
          <select id="mm-template" value="" onChange={e => { const t = mermaidTemplates.find(x => x.id === e.target.value); if (t && (!value || window.confirm("Replace your text with this example?"))) onChange(t.code); }} className="input-field mt-1 !py-2 text-sm">
            <option value="">Insert an example…</option>{mermaidTemplates.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select></div>
        <p className="pb-2 text-sm text-muted">Write diagrams as text with <a href="https://mermaid.js.org/intro/syntax-reference.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-terracotta-dark underline">Mermaid syntax<span className="sr-only"> (opens in a new tab)</span></a>. The picture updates as you type.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-sand text-sm" aria-label="Mermaid source">
          <CodeMirror value={source} height="460px" onChange={onChange} extensions={mermaidExtensions} basicSetup={{ lineNumbers: true }} />
        </div>
        <div className="min-h-[460px] overflow-auto rounded-2xl border border-sand bg-white p-4" data-testid="mermaid-preview">
          {shownError ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{shownError}</p> : null}
          {svg ? <div className={shownError ? "opacity-40" : ""} aria-label="Diagram preview" role="img" dangerouslySetInnerHTML={{ __html: svg }} /> : !shownError && <p role="status" className="text-sm text-muted">Drawing…</p>}
        </div>
      </div>
      <SaveToProject tool="diagram" kind={`mermaid-${(mermaidTypeOf(source) ?? "diagram").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30) || "diagram"}`} defaultTitle="Diagram (text)" loaded={loaded}
        getContent={() => ({ format: "mermaid", source })}
        exports={[
          { label: "SVG", filename: "diagram.svg", mime: "image/svg+xml", data: () => { if (!svg) throw new Error("Nothing to export yet."); return svg; } },
          { label: "PNG", filename: "diagram.png", mime: "image/png", data: () => { if (!svg) throw new Error("Nothing to export yet."); return svgToPng(svg); } },
          { label: "Mermaid source", filename: "diagram.mmd", mime: "text/plain", data: () => source },
        ]} />
    </div>
  );
}
