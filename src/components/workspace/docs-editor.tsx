"use client";

import { useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorView } from "@codemirror/view";
import { editorLabel } from "@/lib/codemirror-a11y";
import { Columns2, Eye, PenLine } from "lucide-react";
import { docTemplates } from "@/lib/doc-templates";
import { markdownToHtmlDocument, renderMarkdown } from "@/lib/markdown-client";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

const MAX = 100_000;
type Draft = { title: string; body: string; template: string };

export default function DocsEditor({ initialTemplate = "readme" }: { initialTemplate?: string }) {
  const start = docTemplates.find(t => t.id === initialTemplate) ?? docTemplates[0];
  const [draft, setDraft] = useLocalDraft<Draft>("docs", () => ({ title: start.title, body: start.body, template: start.id }));
  const loaded = useArtifactFromUrl("docs", a => { const body = a.artifact.content.markdown; if (typeof body === "string") setDraft({ title: a.artifact.title, body: body.slice(0, MAX), template: "" }); });
  const [view, setView] = useState<"split" | "write" | "preview">("split");
  const html = useMemo(() => renderMarkdown(draft.body), [draft.body]);
  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const tpl = docTemplates.find(t => t.id === draft.template);

  function applyTemplate(id: string) {
    const t = docTemplates.find(x => x.id === id); if (!t) return;
    if (draft.body.trim() && draft.body !== tpl?.body && !window.confirm(`Replace your text with the ${t.title} template?`)) return;
    setDraft({ title: t.title, body: t.body, template: t.id });
  }

  return (
    <div className="space-y-3" data-testid="docs-editor">
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[14rem] flex-1"><label htmlFor="doc-title" className="text-sm font-semibold">Document title</label>
          <input id="doc-title" value={draft.title} maxLength={120} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} className="input-field mt-1 w-full !py-2 text-sm" /></div>
        <div><label htmlFor="doc-template" className="text-sm font-semibold">Template</label>
          <select id="doc-template" value={draft.template} onChange={e => applyTemplate(e.target.value)} className="input-field mt-1 block !py-2 text-sm"><option value="">Custom</option>{docTemplates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
        <div role="radiogroup" aria-label="Layout" className="flex rounded-xl border border-sand p-0.5">
          {([["write", PenLine, "Write"], ["split", Columns2, "Split"], ["preview", Eye, "Preview"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${view === v ? "bg-navy text-white" : "text-navy"}`}><Icon size={13} aria-hidden="true" />{label}</button>
          ))}
        </div>
      </div>
      <div className={`grid gap-3 ${view === "split" ? "lg:grid-cols-2" : ""}`}>
        {view !== "preview" && (
          <div className="overflow-hidden rounded-2xl border border-sand bg-white text-sm">
            <CodeMirror value={draft.body} height="560px" extensions={[markdown(), EditorView.lineWrapping, editorLabel("Markdown source")]} onChange={v => setDraft(d => ({ ...d, body: v.slice(0, MAX) }))} aria-label="Markdown source" basicSetup={{ foldGutter: false }} />
          </div>
        )}
        {view !== "write" && <article className="sv-prose h-[562px] overflow-auto rounded-2xl border border-sand bg-white p-5" aria-label="Preview" data-testid="docs-preview" dangerouslySetInnerHTML={{ __html: html }} />}
      </div>
      <p className="text-xs text-muted">{words} words · Markdown with tables (GitHub style). Links and HTML in the preview are sanitised.</p>
      <SaveToProject tool="docs" kind={draft.template || "document"} defaultTitle={draft.title || "Document"} loaded={loaded.loaded} defaultMilestone={tpl?.milestone}
        getContent={() => ({ markdown: draft.body })}
        exports={[
          { label: "Markdown (.md)", filename: `${(draft.title || "document").replace(/[^\w-]+/g, "-").toLowerCase()}.md`, mime: "text/markdown", data: () => draft.body },
          { label: "HTML (print to PDF)", filename: `${(draft.title || "document").replace(/[^\w-]+/g, "-").toLowerCase()}.html`, mime: "text/html", data: () => markdownToHtmlDocument(draft.title || "Document", draft.body) },
        ]} />
    </div>
  );
}
