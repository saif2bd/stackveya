import { z } from "zod";
import { stages } from "@/content/stages";
import { tools } from "@/content/tools";
import { videos } from "@/content/videos";
import { pblProjects } from "@/content/pbl-projects";
import { workspaces } from "@/content/workspaces";

export const resourceTypes = ["stage", "tool", "video", "project", "workspace"] as const;
export type ResourceType = (typeof resourceTypes)[number];
export const savedResourceSchema = z.object({ type: z.enum(resourceTypes), slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,80}$/) });

/** Resolves a saved resource to its title and page; null when the content no longer exists. */
export function resolveResource(type: string, slug: string): { title: string; href: string; label: string } | null {
  switch (type) {
    case "stage": { const s = stages.find(x => x.slug === slug); return s ? { title: `Stage ${s.number}: ${s.title}`, href: `/learning-path/${s.slug}`, label: "Stage" } : null; }
    case "tool": { const t = tools.find(x => x.slug === slug); return t ? { title: t.name, href: `/tools/${t.slug}`, label: "Tool" } : null; }
    case "video": { const v = videos.find(x => x.slug === slug); return v ? { title: v.title, href: `/videos/${v.slug}`, label: "Video" } : null; }
    case "project": { const p = pblProjects.find(x => x.slug === slug); return p ? { title: p.title, href: `/pbl-projects/${p.slug}`, label: "Project idea" } : null; }
    case "workspace": { const w = workspaces.find(x => x.id === slug); return w ? { title: w.title, href: w.href, label: "Studio" } : null; }
    default: return null;
  }
}
