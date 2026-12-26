import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { CodeWorkspaceLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Code Editor & Web Preview", description: "Write HTML, CSS and JavaScript with a live, sandboxed preview, console and device sizes." };
export default function Page() { return <WorkspaceShell id="code"><CodeWorkspaceLazy /></WorkspaceShell>; }
