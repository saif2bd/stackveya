import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { DeployAssistantLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Deployment Assistant", description: "Plan deployment, check environment variables for leaked secrets and track your checklist." };
export default function Page() { return <WorkspaceShell id="deploy"><DeployAssistantLazy /></WorkspaceShell>; }
