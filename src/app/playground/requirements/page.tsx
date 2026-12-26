import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { RequirementsLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Requirements Engineering", description: "Scope, stakeholders, requirements, user stories, MoSCoW, use cases, traceability, risks, test cases and SRS." };
export default function Page() { return <WorkspaceShell id="requirements"><RequirementsLazy /></WorkspaceShell>; }
