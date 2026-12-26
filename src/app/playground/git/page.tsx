import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { GitSimulatorLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Git Learning", description: "Practise git init, add, commit, branch, merge and conflict resolution in a safe simulator." };
export default function Page() { return <WorkspaceShell id="git"><GitSimulatorLazy /></WorkspaceShell>; }
