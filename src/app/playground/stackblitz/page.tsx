import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { StarterCard } from "@/components/playground/stackblitz-starters";
import { playgroundStarters } from "@/content/playground-starters";

export const metadata: Metadata = { title: "StackBlitz starters", description: "React, Vite, Node.js and Express starters that open in StackBlitz." };
export default function Page() {
  return (
    <WorkspaceShell id="stackblitz">
      <h2 className="text-2xl font-extrabold">Code starters</h2>
      <p className="mt-2 max-w-3xl text-sm text-muted">Curated starters that open in StackBlitz, a browser-based editor. HTML and JavaScript starters run in any modern browser; React and Node.js starters use WebContainers (best in current Chrome, Edge or Firefox). For plain HTML/CSS/JS without a third party, use the <a href="/playground/code" className="font-semibold text-terracotta-dark underline">built-in Code Editor</a>.</p>
      <div className="mt-6 grid gap-5 xl:grid-cols-2">{playgroundStarters.map(s => <StarterCard key={s.slug} starter={s} />)}</div>
    </WorkspaceShell>
  );
}
