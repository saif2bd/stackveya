import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { TestingStudioLazy } from "@/components/workspace/lazy-workspaces";

export const metadata: Metadata = { title: "Testing Studio", description: "Write test cases, record Pass/Fail results, track defects and produce a test report." };
export default function Page() { return <WorkspaceShell id="testing"><TestingStudioLazy /></WorkspaceShell>; }
