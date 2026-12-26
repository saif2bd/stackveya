/**
 * Site search over StackVeya's own content (no external service, runs in the browser).
 * The index is built from the curriculum files, so results always match what the site shows.
 */
import { stages } from "@/content/stages";
import { tools, categoryLabel } from "@/content/tools";
import { videos } from "@/content/videos";
import { pblProjects } from "@/content/pbl-projects";
import { pblMilestones } from "@/content/practices";
import { workspaces, workspaceKindLabel } from "@/content/workspaces";

export type SearchType = "Page" | "Stage" | "Tool" | "Workspace" | "Video" | "Project" | "Milestone";
export type SearchEntry = { title: string; href: string; type: SearchType; text: string; keywords: string };

const pages: [string, string, string][] = [
  ["Home", "/", "start overview"], ["Learning Path", "/learning-path", "ten stages roadmap curriculum"], ["Tool Library", "/tools", "tools technologies compare"],
  ["Tool Selection Guide", "/tools/selection", "matrix primary alternative choose"], ["Tool Playground", "/playground", "workspace editors try practise"],
  ["Video Lessons", "/videos", "youtube tutorials watch"], ["PBL Projects", "/pbl-projects", "project examples briefs"], ["Resources", "/resources", "guides help"],
  ["AI in Development", "/ai-tools", "chatgpt gemini claude responsible ai"], ["Software Engineering Habits", "/software-engineering", "checklist practices habits"],
  ["Project Setup Guide", "/getting-started", "vs code install setup"], ["About StackVeya", "/about", "developers team mission meet the developers"],
  ["My Dashboard", "/dashboard", "continue learning progress my projects"], ["Sign in", "/sign-in", "login account"], ["Create an account", "/sign-up", "register get started"],
];

const cut = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function buildSearchIndex(): SearchEntry[] {
  return [
    ...pages.map(([title, href, keywords]) => ({ title, href, type: "Page" as const, text: "", keywords })),
    ...stages.map(s => ({ title: `Stage ${s.number}: ${s.title}`, href: `/learning-path/${s.slug}`, type: "Stage" as const, text: cut(s.summary), keywords: `${s.shortTitle} ${s.learn.join(" ")}` })),
    ...workspaces.map(w => ({ title: w.title, href: w.href, type: "Workspace" as const, text: `${workspaceKindLabel[w.kind]} · ${cut(w.summary, 90)}`, keywords: w.keywords })),
    ...tools.map(t => ({ title: t.name, href: `/tools/${t.slug}`, type: "Tool" as const, text: `${categoryLabel(t.category)} · ${cut(t.summary, 90)}`, keywords: t.slug })),
    ...videos.map(v => ({ title: v.title, href: `/videos/${v.slug}`, type: "Video" as const, text: `Video lesson · Stage ${v.stage}`, keywords: "" })),
    ...pblProjects.map(p => ({ title: p.title, href: `/pbl-projects/${p.slug}`, type: "Project" as const, text: `Project example · ${p.focus}`, keywords: p.level })),
    ...pblMilestones.map((m, i) => ({ title: `Milestone ${i + 1}: ${m.title}`, href: `/learning-path/${stages.find(s => s.number === m.stage)?.slug ?? ""}#build`, type: "Milestone" as const, text: cut(m.purpose), keywords: m.evidence })),
  ];
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Ranks entries: title prefix > title word > title contains > keywords/text. Every query word must match somewhere. */
export function searchIndex(index: SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const words = norm(query).split(/[^a-z0-9.#+]+/).filter(Boolean);
  if (!words.length) return [];
  const scored: { e: SearchEntry; score: number }[] = [];
  for (const e of index) {
    const title = norm(e.title), rest = norm(`${e.keywords} ${e.text}`);
    let score = 0;
    for (const w of words) {
      if (title.startsWith(w)) score += 30;
      else if (new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(title)) score += 20;
      else if (title.includes(w)) score += 12;
      else if (rest.includes(w)) score += 4;
      else { score = 0; break; }
    }
    if (score > 0) {
      if (title === norm(query.trim())) score += 50;
      score += { Workspace: 3, Stage: 3, Tool: 2, Page: 2, Project: 1, Milestone: 1, Video: 0 }[e.type];
      scored.push({ e, score });
    }
  }
  return scored.sort((a, b) => b.score - a.score || a.e.title.length - b.e.title.length).slice(0, limit).map(x => x.e);
}
