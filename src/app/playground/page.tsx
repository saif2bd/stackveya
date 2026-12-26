import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro, SiteShell } from "@/components/site/site-shell";
import { IntegrationExplorer, type ExplorerItem } from "@/components/playground/integration-explorer";
import { LegacyHashRedirect } from "@/components/playground/legacy-hash-redirect";
import { Disclosure } from "@/components/ui/disclosure";
import { KindBadge, kindBadgeClass } from "@/components/workspace/workspace-shell";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { toolIntegrations } from "@/content/tool-integrations";
import { workspaceGroups, workspaceKindHelp, workspaceKindLabel, workspaces, type WorkspaceKind } from "@/content/workspaces";
import { stages } from "@/content/stages";
import { pblMilestones } from "@/content/practices";

export const metadata: Metadata = {
  title: "Developer Workspace",
  description: "A developer workspace for PBL: code editor, Diagram Studio, requirements builder, SQL and API playgrounds, Git practice, documentation and deployment tools.",
};

const milestoneLabel = (key: string) => {
  const i = pblMilestones.findIndex(m => m.key === key);
  return i < 0 ? key : `${i + 1}. ${pblMilestones[i].title}`;
};

export default function PlaygroundPage() {
  const items: ExplorerItem[] = toolIntegrations.map(i => ({
    ...i,
    stageLabels: i.stages.map(n => { const s = stages.find(x => x.number === n); return s ? `Stage ${n}: ${s.shortTitle}` : `Stage ${n}`; }),
    milestoneLabels: i.milestones.map(milestoneLabel),
  }));

  return (
    <SiteShell>
      <LegacyHashRedirect />
      <PageIntro eyebrow="Developer Workspace" title="Every studio you need, in one place."
        intro={<>Plan, design, build, test, document and deploy — with tools that run in your browser. Save any piece of work to your PBL project as evidence. Each card says honestly how the tool works.</>}
        crumbs={[{ label: "Resources", href: "/resources" }, { label: "Developer Workspace" }]} />

      <div className="sv-container pt-8">
        <ul className="flex flex-wrap gap-2 text-xs" aria-label="How tools work">
          {(Object.keys(workspaceKindLabel) as WorkspaceKind[]).map(k => (
            <li key={k} className="flex items-center gap-2 rounded-full border border-sand bg-surface py-1 pl-1 pr-3"><span className={`rounded-full px-2 py-0.5 font-bold ${kindBadgeClass[k]}`}>{workspaceKindLabel[k]}</span><span className="text-muted">{workspaceKindHelp[k]}</span></li>
          ))}
        </ul>
      </div>

      {workspaceGroups.map(g => (
        <section key={g.id} aria-labelledby={`group-${g.id}`} className="sv-container py-8">
          <h2 id={`group-${g.id}`} className="text-2xl font-extrabold">{g.title} <span className="text-base font-normal text-muted">— {g.text}</span></h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {workspaces.filter(w => w.group === g.id).map(w => (
              <li key={w.id}>
                <Link href={w.href} className="group flex h-full flex-col rounded-3xl border border-sand bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-terracotta/40 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0" data-testid={`workspace-card-${w.id}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-pale text-terracotta-dark group-hover:bg-navy group-hover:text-white"><WorkspaceIcon name={w.icon} /></span>
                    <div className="min-w-0"><h3 className="font-bold text-navy">{w.title}</h3><div className="mt-1"><KindBadge kind={w.kind} /></div></div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink">{w.summary}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">{w.capabilities.slice(0, 3).map(c => <li key={c} className="rounded-full bg-pale px-2 py-0.5 text-[11px] text-ink">{c}</li>)}</ul>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-terracotta-dark">Open<span className="sr-only"> {w.title}</span><ArrowRight size={15} className="transition group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section id="all-tools" className="sv-container scroll-mt-24 py-10">
        <h2 className="text-2xl font-extrabold">All tools and launchers</h2>
        <p className="mt-2 max-w-3xl text-muted">Google AI Studio, ChatGPT, Postman, Supabase, Vercel and Render are not embedded: they open on the provider&apos;s own website, where you sign in with your own account. StackVeya never asks for your passwords or service keys.</p>
        <div className="mt-6"><IntegrationExplorer items={items} /></div>
      </section>

      <section id="compatibility" className="sv-container scroll-mt-24 pb-16 pt-2">
        <Disclosure title="Browser compatibility and privacy" hint="What runs where, and what each provider receives">
          <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
            <li><strong>Built-in editors</strong> (code, diagrams, requirements, API, Git, docs, prompts, deployment) run in your browser. Drafts stay in this browser until you choose <em>Save to project</em>.</li>
            <li><strong>Code Editor preview</strong> runs your code in a sandboxed frame with no access to StackVeya, your account or cookies. Nothing runs on the StackVeya server.</li>
            <li><strong>API Playground</strong> sends requests directly from your browser; the target server must allow CORS. The Practice API never leaves your browser.</li>
            <li><strong>StackBlitz Node.js/React starters</strong> need WebContainers: current desktop Chrome, Edge or Firefox work best; Safari and mobile browsers may not run them.</li>
            <li><strong>SQL sandbox</strong> needs WebAssembly and downloads about 3–4 MB from StackVeya itself the first time. Each tab has its own temporary database.</li>
            <li><strong>Figma</strong> previews load from embed.figma.com and only show files shared with “anyone with the link”.</li>
            <li>StackVeya only allows frames from YouTube (privacy-enhanced), StackBlitz and Figma&apos;s embed domain. Other links are never embedded.</li>
          </ul>
        </Disclosure>
      </section>
    </SiteShell>
  );
}
