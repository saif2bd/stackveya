"use client";

import dynamic from "next/dynamic";

/**
 * Heavy editors (CodeMirror, React Flow, Mermaid) are code-split and only load on their own
 * Playground page, in the browser. URL options (?template=, ?kind=, ?section=) are read on the
 * client so the pages stay static.
 */
function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="grid min-h-[420px] place-items-center rounded-2xl border border-sand bg-surface">
      <div className="text-center"><span className="mx-auto block h-8 w-8 animate-spin rounded-full border-4 border-pale border-t-terracotta motion-reduce:animate-none" aria-hidden="true" /><p className="mt-3 text-sm text-muted">Loading {label}…</p></div>
    </div>
  );
}
const q = (name: string) => new URLSearchParams(window.location.search).get(name) ?? undefined;

export const CodeWorkspaceLazy = dynamic(() => import("./code-workspace").then(m => { const C = m.default; return function CodeWorkspaceWithUrl() { return <C initialTemplate={q("template")} />; }; }), { ssr: false, loading: () => <Loading label="the code editor" /> });
export const DiagramStudioLazy = dynamic(() => import("./diagram-studio").then(m => { const C = m.default; return function DiagramStudioWithUrl() { return <C initialKind={q("kind")} />; }; }), { ssr: false, loading: () => <Loading label="Diagram Studio" /> });
export const RequirementsLazy = dynamic(() => import("./requirements-workspace").then(m => { const C = m.default; return function RequirementsWithUrl() { return <C initialSection={q("section") as never} />; }; }), { ssr: false, loading: () => <Loading label="the requirements workspace" /> });
export const ApiPlaygroundLazy = dynamic(() => import("./api-playground"), { ssr: false, loading: () => <Loading label="the API Playground" /> });
export const DocsEditorLazy = dynamic(() => import("./docs-editor").then(m => { const C = m.default; return function DocsWithUrl() { return <C initialTemplate={q("template")} />; }; }), { ssr: false, loading: () => <Loading label="the documentation editor" /> });
export const GitSimulatorLazy = dynamic(() => import("./git-simulator"), { ssr: false, loading: () => <Loading label="the Git simulator" /> });
export const PromptBuilderLazy = dynamic(() => import("./prompt-builder"), { ssr: false, loading: () => <Loading label="the Prompt Builder" /> });
export const DeployAssistantLazy = dynamic(() => import("./deploy-assistant"), { ssr: false, loading: () => <Loading label="the Deployment Assistant" /> });
export const SqlWorkspaceLazy = dynamic(() => import("@/components/playground/sql-sandbox").then(m => { const C = m.SqlSandbox; return function SqlWithSave() { return <C withSave />; }; }), { ssr: false, loading: () => <Loading label="the SQL sandbox" /> });
export const TestingStudioLazy = dynamic(() => import("./testing-studio"), { ssr: false, loading: () => <Loading label="Testing Studio" /> });
export const UiuxStudioLazy = dynamic(() => import("./uiux-studio"), { ssr: false, loading: () => <Loading label="UI/UX Studio" /> });
