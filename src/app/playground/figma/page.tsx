import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { FigmaPreview } from "@/components/playground/figma-preview";

export const metadata: Metadata = { title: "Figma preview", description: "Preview a shared Figma file with Figma's official view-only embed and save it as PBL evidence." };
export default function Page() {
  return (
    <WorkspaceShell id="figma">
      <div className="mx-auto max-w-5xl space-y-3">
        <h2 className="text-xl font-extrabold">Figma preview — Stage 1</h2>
        <p className="text-sm text-muted">Preview a shared Figma design, prototype or FigJam board with Figma&apos;s official view-only embed. Editing happens in Figma. Supports Milestones 6 (User flows) and 7 (Wireframes). For quick low-fidelity sketches inside StackVeya, use the <a href="/playground/diagrams?kind=wireframe" className="font-semibold text-terracotta-dark underline">wireframe tools in Diagram Studio</a>.</p>
        <FigmaPreview />
      </div>
    </WorkspaceShell>
  );
}
