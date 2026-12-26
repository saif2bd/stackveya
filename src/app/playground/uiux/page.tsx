import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { UiuxStudioLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "UI/UX Studio", description: "Design multi-screen wireframes and turn them into a clickable prototype." };
export default function Page() { return <WorkspaceShell id="uiux"><UiuxStudioLazy /></WorkspaceShell>; }
