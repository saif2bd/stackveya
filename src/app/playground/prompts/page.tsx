import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { PromptBuilderLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Prompt Builder", description: "Build structured AI prompts and compare versions with a transparent checklist." };
export default function Page() { return <WorkspaceShell id="prompts"><PromptBuilderLazy /></WorkspaceShell>; }
