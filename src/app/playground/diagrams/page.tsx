import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { DiagramStudioLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Diagram Studio", description: "Draw use case, ERD, class, sequence, activity, DFD, state, architecture and wireframe diagrams." };
export default function Page() { return <WorkspaceShell id="diagrams"><DiagramStudioLazy /></WorkspaceShell>; }
