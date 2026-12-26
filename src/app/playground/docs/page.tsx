import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { DocsEditorLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Documentation Editor", description: "Markdown editor with live preview and templates for README, API docs, user guide and test report." };
export default function Page() { return <WorkspaceShell id="docs"><DocsEditorLazy /></WorkspaceShell>; }
