import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Eye, FlaskConical, Hammer, Lightbulb, Rocket, Search } from "lucide-react";
import { PageIntro, SiteShell } from "@/components/site/site-shell";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { workspacesForStage } from "@/content/workspaces";
import { pblMilestones } from "@/content/practices";
import { ToolChip } from "@/components/site/rich-text";
import { learningCategories, stages } from "@/content/stages";

export const metadata: Metadata = { title: "Learning Path", description: "Ten sequential website development stages, from planning and requirements to professional software development." };

const cycle = [
  { icon: Eye, label: "Watch", text: "A short demonstration" },
  { icon: Lightbulb, label: "Understand", text: "The concept and the tool's purpose" },
  { icon: Search, label: "Explore", text: "Open the real tool" },
  { icon: FlaskConical, label: "Practise", text: "A guided activity" },
  { icon: Hammer, label: "Apply", text: "Use it in your PBL project" },
  { icon: Clock, label: "Reflect", text: "What you learned and struggled with" },
];


const phaseDot = { planning: "bg-sage-light text-navy", frontend: "bg-peach text-navy", backend: "bg-navy text-white", testing: "bg-terracotta text-white" } as const;
const phaseBar = { planning: "bg-sage-light", frontend: "bg-peach", backend: "bg-navy", testing: "bg-terracotta" } as const;

export default function LearningPathPage() {
  const phaseOf = (n: number) => learningCategories.find(c => c.stages.includes(n))!;
  return (
    <SiteShell>
      <PageIntro eyebrow="Learning Path" title="Ten stages. One complete website."
        intro="Follow the stages in order the first time — each one ends with something you add to your PBL project."
        crumbs={[{ label: "Learning Path" }]}>
        <Link href={`/learning-path/${stages[0].slug}`} className="btn-primary">Start Stage 1 <ArrowRight size={18} aria-hidden="true" /></Link>
        <Link href="/tools/selection" className="btn-tertiary">Tool Selection Guide</Link>
      </PageIntro>

      {/* Roadmap rail */}
      <section aria-labelledby="roadmap-h" className="py-12">
        <div className="sv-container">
          <h2 id="roadmap-h" className="sr-only">Roadmap</h2>
          <div className="sv-card overflow-x-auto p-6">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-10 gap-0" aria-hidden="true">
                {learningCategories.map(c => <div key={c.key} style={{ gridColumn: `span ${c.stages.length}` }} className="px-1"><div className={`h-1.5 rounded-full ${phaseBar[c.key]}`} /><p className="mt-2 text-center text-[11px] font-bold uppercase tracking-wide text-muted">{c.title}</p></div>)}
              </div>
              <ol className="relative mt-5 grid grid-cols-10" aria-label="The ten stages">
                <span className="absolute left-[5%] right-[5%] top-5 h-0.5 bg-sand" aria-hidden="true" />
                {stages.map(stage => { const ph = phaseOf(stage.number); return (
                  <li key={stage.slug} className="relative flex flex-col items-center px-1 text-center">
                    <Link href={`/learning-path/${stage.slug}`} className="group flex flex-col items-center">
                      <span className={`relative grid h-10 w-10 place-items-center rounded-full text-sm font-extrabold ring-4 ring-surface transition group-hover:scale-110 motion-reduce:transition-none ${phaseDot[ph.key]}`}>{stage.number}</span>
                      <span className="mt-2 text-xs font-semibold leading-4 text-navy group-hover:text-terracotta-dark">{stage.shortTitle}</span>
                    </Link>
                  </li>
                ); })}
              </ol>
            </div>
          </div>
          <ul className="mt-5 flex flex-wrap justify-center gap-2 text-xs" aria-label="How every stage works">
            {cycle.map(({ icon: Icon, label, text }, i) => (
              <li key={label} title={text} className="inline-flex items-center gap-2 rounded-full border border-sand bg-surface px-3 py-1.5"><span className="font-bold text-muted">{i + 1}</span><Icon size={14} className="text-terracotta-dark" aria-hidden="true" /><span className="font-semibold text-navy">{label}</span><span className="hidden text-muted sm:inline">— {text}</span></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Phases */}
      <section className="pb-16">
        <div className="sv-container space-y-12">
          {learningCategories.map(category => (
            <div key={category.key} id={category.anchor} className="scroll-mt-28">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className={`h-3 w-3 self-center rounded-full ${phaseBar[category.key]}`} aria-hidden="true" /><h2 className="text-2xl font-extrabold">{category.title}</h2><p className="text-sm text-muted">{category.description}</p></div>
              <ol className="mt-5 grid gap-4 md:grid-cols-2">
                {stages.filter(s => category.stages.includes(s.number)).map(stage => {
                  const studios = workspacesForStage(stage.number).filter(w => w.kind === "built-in").slice(0, 3);
                  return (
                    <li key={stage.slug}>
                      <article className="sv-card sv-card-hover flex h-full flex-col p-6">
                        <div className="flex items-start gap-4">
                          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-base font-extrabold ${phaseDot[category.key]}`}>{stage.number}</span>
                          <div className="min-w-0">
                            <h3 className="text-lg font-bold leading-snug"><Link href={`/learning-path/${stage.slug}`} className="hover:text-terracotta-dark">{stage.title}</Link></h3>
                            <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{stage.summary}</p>
                          </div>
                        </div>
                        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                          <div><dt className="text-[11px] font-bold uppercase tracking-wide text-muted">Primary tool</dt><dd className="mt-1.5 flex flex-wrap gap-1.5">{stage.primaryTools.map(slug => <ToolChip key={slug} slug={slug} />)}</dd></div>
                          {studios.length > 0 && <div><dt className="text-[11px] font-bold uppercase tracking-wide text-muted">Practise in</dt><dd className="mt-1.5 flex flex-wrap gap-1.5">{studios.map(w => <Link key={w.id} href={w.href} className="inline-flex items-center gap-1.5 rounded-full bg-pale px-2.5 py-1 text-xs font-semibold text-navy hover:bg-sand"><WorkspaceIcon name={w.icon} size={12} />{w.title}</Link>)}</dd></div>}
                        </dl>
                        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted">
                          <span>{stage.activities.length} activities · {stage.quiz.length}-question check</span>
                          <Link href={`/learning-path/${stage.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta-dark">Open stage<span className="sr-only"> {stage.number}</span> <ArrowRight size={16} aria-hidden="true" /></Link>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-20">
        <div className="sv-container">
          <div className="flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-navy p-8 text-white md:flex-row md:items-center">
            <div className="flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-terracotta text-white"><Rocket size={22} aria-hidden="true" /></span><div><h2 className="text-xl font-bold !text-white">Apply each stage to your own project</h2><p className="mt-1 text-sm leading-6 text-white/70">The PBL Workspace tracks your project across {pblMilestones.length} milestones, with evidence and lecturer feedback.</p></div></div>
            <Link href="/sign-up" className="btn-primary shrink-0">Open the PBL Workspace</Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
