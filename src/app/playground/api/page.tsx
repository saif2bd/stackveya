import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { ApiPlaygroundLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "API Playground", description: "Send HTTP requests, write response checks and practise REST on a built-in API." };
export default function Page() { return <WorkspaceShell id="api"><ApiPlaygroundLazy /></WorkspaceShell>; }
