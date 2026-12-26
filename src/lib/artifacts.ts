import { z } from "zod";
import { milestoneKeys } from "@/lib/pbl";

/** Developer Workspace tools whose work can be saved to a PBL project (mirrors the CHECK in migration 0007). */
export const artifactTools = ["code", "diagram", "requirements", "api", "docs", "git", "prompt", "deploy", "sql", "testing", "uiux"] as const;
export type ArtifactTool = (typeof artifactTools)[number];

export const MAX_ARTIFACT_BYTES = 256 * 1024;
export const MAX_ARTIFACTS_PER_PROJECT = 200;

/** Where each tool lives and which milestone it saves to by default. */
export const artifactToolInfo: Record<ArtifactTool, { label: string; href: string; defaultMilestone: string }> = {
  code: { label: "Code Studio", href: "/playground/code", defaultMilestone: "frontend" },
  diagram: { label: "Diagram Studio", href: "/playground/diagrams", defaultMilestone: "flows" },
  requirements: { label: "Requirements Studio", href: "/playground/requirements", defaultMilestone: "requirements" },
  api: { label: "API Studio", href: "/playground/api", defaultMilestone: "api_testing" },
  docs: { label: "Documentation Studio", href: "/playground/docs", defaultMilestone: "documentation" },
  git: { label: "Git Workspace", href: "/playground/git", defaultMilestone: "repository" },
  prompt: { label: "Prompt Studio", href: "/playground/prompts", defaultMilestone: "idea" },
  deploy: { label: "Deployment Assistant", href: "/playground/deploy", defaultMilestone: "deployment" },
  sql: { label: "Database Studio", href: "/playground/sql", defaultMilestone: "database" },
  testing: { label: "Testing Studio", href: "/playground/testing", defaultMilestone: "testing" },
  uiux: { label: "UI/UX Studio", href: "/playground/uiux", defaultMilestone: "wireframes" },
};

export const artifactInputSchema = z.object({
  id: z.uuid().optional(),
  project_id: z.uuid("Choose one of your projects."),
  milestone_key: z.enum(milestoneKeys, { message: "Choose a milestone." }),
  tool: z.enum(artifactTools),
  kind: z.string().regex(/^[a-z0-9-]{1,40}$/, "Unknown item type."),
  title: z.string().trim().min(1, "Give your work a title.").max(120, "Keep the title under 120 characters."),
  content: z.record(z.string(), z.unknown()),
}).refine(v => new TextEncoder().encode(JSON.stringify(v.content)).length <= MAX_ARTIFACT_BYTES, {
  message: "This work is larger than 256 KB. Export it as a file and upload it as evidence instead.", path: ["content"],
});
export type ArtifactInput = z.infer<typeof artifactInputSchema>;

export type ArtifactSummary = { id: string; project_id: string; milestone_key: string; tool: ArtifactTool; kind: string; title: string; updated_at: string };
export type Artifact = ArtifactSummary & { content: Record<string, unknown>; user_id: string };

export function artifactHref(a: Pick<ArtifactSummary, "id" | "tool">) {
  return `${artifactToolInfo[a.tool].href}?artifact=${a.id}`;
}
