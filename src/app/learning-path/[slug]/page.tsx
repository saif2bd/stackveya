import type { Metadata } from "next";
import { BookmarkButton } from "@/components/bookmark-button";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Bot, CheckCircle2, ChevronDown, ClipboardCheck, Eye, FlaskConical, Hammer, Lightbulb, PlayCircle, Search, Send, Target, Wrench } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { Disclosure } from "@/components/ui/disclosure";
import { NextTab } from "@/components/ui/next-tab";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { workspaceKindLabel, workspacesForStage } from "@/content/workspaces";
import { pblMilestones } from "@/content/practices";
import { SiteShell } from "@/components/site/site-shell";
import { RichText, ToolChip } from "@/components/site/rich-text";
import { StageChecklist, StageQuiz } from "@/components/learning/stage-interactive";
import { getStage, stages } from "@/content/stages";
import { getTool } from "@/content/tools";
import { getVideo } from "@/content/videos";
import { lessonVideoState } from "@/content/video-resources";
import { VideoStateBadge } from "@/components/video/video-badge";
import { findLesson } from "@/lib/lesson-catalogue";
import { OriginalLessonCard } from "@/components/video/original-lesson-card";
import { toolMatrix } from "@/content/matrix";

export const revalidate = 300;
export function generateStaticParams() { return stages.map(stage => ({ slug: stage.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const stage = getStage((await params).slug);
  return stage ? { title: `Stage ${stage.number}: ${stage.title}`, description: stage.summary } : {};
}

function Section({ id, icon: Icon, title, kind, children }: { id: string; icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean | "true" }>; title: string; kind?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="sv-card scroll-mt-28 p-6 sm:p-8" aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-pale text-terracotta-dark"><Icon size={19} aria-hidden="true" /></span>
        <h2 id={`${id}-h`} className="text-xl font-bold">{title}</h2>
        {kind && <span className="ml-auto rounded-full border border-sand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted">{kind}</span>}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function StagePage({ params }: { params: Promise<{ slug: string }> }) {
  const stage = getStage((await params).slug);
  if (!stage) notFound();
  const prev = stages.find(s => s.number === stage.number - 1);
  const next = stages.find(s => s.number === stage.number + 1);
  const matrixRows = toolMatrix.filter(row => row.stage === stage.number);
  const original = (await findLesson({ stageLesson: stage.number }))?.lesson ?? null;
  const checklistItems = [
    ...stage.learn.map((label, i) => ({ key: `learn-${i}`, label, kind: "learn" as const })),
    ...stage.activities.map((a, i) => ({ key: `activity-${i}`, label: a.title, kind: "activity" as const })),
  ];
  const cycle = [
    { icon: Eye, label: "Watch", text: stage.practice.watch, kind: "Video" },
    { icon: Lightbulb, label: "Understand", text: stage.practice.understand, kind: "Concept" },
    { icon: Search, label: "Explore", text: stage.practice.explore, kind: "Tool" },
    { icon: FlaskConical, label: "Practise", text: stage.practice.practise, kind: "Skill" },
    { icon: Hammer, label: "Apply", text: stage.practice.apply, kind: "PBL project" },
    { icon: Lightbulb, label: "Reflect", text: stage.practice.reflect, kind: "Reflection" },
  ];
  const flow = [["understand", "Understand", "concepts & videos"], ["explore", "Explore", "the tools"], ["practice", "Practice", "step by step"], ["build", "Build", "activities & PBL"], ["validate", "Validate", "knowledge check"], ["submit", "Submit", "your evidence"]] as const;
  const stageWorkspaces = workspacesForStage(stage.number);
  const stageMilestones = pblMilestones.map((m, i) => ({ ...m, index: i + 1 })).filter(m => m.stage === stage.number);

  return (
    <SiteShell>
      <section className="relative overflow-hidden border-b border-sand">
        <div className="sv-blob-peach -right-20 -top-20 h-64 w-64" aria-hidden="true" />
        <div className="sv-container relative py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/learning-path" className="inline-flex items-center gap-1.5 hover:text-navy"><ArrowLeft size={15} />Learning Path</Link></nav>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-lg font-extrabold text-white">{stage.number}</span>
            <span className="sv-eyebrow">Stage {stage.number} of {stages.length} · {stage.shortTitle}</span>
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{stage.title}</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-muted">{stage.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-navy">Primary tool:</span>{stage.primaryTools.map(s => <ToolChip key={s} slug={s} />)}<span className="ml-auto"><BookmarkButton type="stage" slug={stage.slug} title={stage.title} /></span></div>
        </div>
      </section>

      <div className="sv-container grid gap-8 py-10 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0 space-y-6">
          <section id="objectives" aria-labelledby="objectives-h" className="sv-card p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-pale text-terracotta-dark"><Target size={19} aria-hidden="true" /></span>
              <h2 id="objectives-h" className="text-xl font-bold">By the end of this stage you can…</h2>
            </div>
            <ul className="mt-4 grid gap-2.5 md:grid-cols-2">{stage.objectives.map(o => <li key={o} className="flex gap-2.5 text-sm leading-6 text-ink"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-sage" aria-hidden="true" />{o}</li>)}</ul>
          </section>

          <Tabs label={`Stage ${stage.number} sections`} className="space-y-6" items={[
            { id: "understand", label: "Understand", icon: <Lightbulb size={16} aria-hidden="true" />, aliases: ["introduction", "videos"], content: (
              <div className="space-y-6">
                <Section id="introduction" icon={Lightbulb} title="Introduction" kind="Concept">
                  <p className="leading-8 text-ink">{stage.intro[0]}</p>
                  {stage.intro.length > 1 && <Disclosure title="Read the full introduction" hint={`${stage.intro.length - 1} more paragraph${stage.intro.length > 2 ? "s" : ""}`} className="mt-4"><div className="space-y-4 leading-8 text-ink">{stage.intro.slice(1).map(p => <p key={p}>{p}</p>)}</div></Disclosure>}
                  <div className="mt-5 rounded-2xl bg-pale p-5"><h3 className="font-bold">Why this stage matters</h3><p className="mt-2 leading-7 text-ink">{stage.whyItMatters}</p></div>
                  <h3 className="mt-6 font-bold">What you must learn</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">{stage.learn.map(item => <li key={item} className="rounded-xl border border-sand px-3.5 py-2.5 text-sm text-ink">{item}</li>)}</ul>
                </Section>
                <Section id="videos" icon={PlayCircle} title="Watch: short video tutorials" kind="Video">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {original && <OriginalLessonCard lesson={original} />}
                    {stage.videos.map(slug => {
                      const video = getVideo(slug)!;
                      return (
                        <Link key={slug} href={`/videos/${slug}`} className="group overflow-hidden rounded-2xl border border-sand">
                          <div className="relative grid aspect-video place-items-center bg-navy">
                            <PlayCircle size={42} className="text-peach transition group-hover:scale-110 motion-reduce:transition-none" aria-hidden="true" />
                            <VideoStateBadge state={lessonVideoState(video.videoIds)} className="absolute left-2 top-2" />
                          </div>
                          <p className="p-4 text-sm font-bold text-navy group-hover:text-terracotta-dark">{video.title}</p>
                        </Link>
                      );
                    })}
                  </div>
                </Section>
                <NextTab to="explore" label="Next: explore the tools" />
              </div>
            ) },
            { id: "explore", label: "Explore", icon: <Search size={16} aria-hidden="true" />, aliases: ["tools"], content: (
              <div className="space-y-6">
                <Section id="tools" icon={Wrench} title="Tools for this stage" kind="Tool">
                  <p className="text-sm leading-6 text-muted">Learn the primary tool first. Explore an alternative only when you have a reason to.</p>
                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    {stage.primaryTools.map(slug => {
                      const tool = getTool(slug)!;
                      return (
                        <Link key={slug} href={`/tools/${slug}`} className="group rounded-2xl border-2 border-terracotta bg-indigo-50/60 p-5">
                          <span className="rounded-full bg-terracotta-dark px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Primary</span>
                          <h3 className="mt-3 text-lg font-bold group-hover:text-terracotta-dark">{tool.name}</h3>
                          <p className="mt-1 text-sm leading-6 text-ink">{tool.usedFor}</p>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-5 space-y-3">
                    {stage.alternativeTools.length > 0 && (
                      <Disclosure title="Alternatives compared" hint={`${stage.alternativeTools.length} alternative${stage.alternativeTools.length > 1 ? "s" : ""}: when to choose each, and its limitation`}>
                        <div className="overflow-x-auto rounded-2xl border border-sand">
                          <table className="w-full min-w-[560px] text-left text-sm">
                            <thead className="bg-pale text-xs uppercase tracking-wide text-muted"><tr><th scope="col" className="px-4 py-3">Tool</th><th scope="col" className="px-4 py-3">Choose it when</th><th scope="col" className="px-4 py-3">Limitation</th></tr></thead>
                            <tbody>
                              {stage.alternativeTools.map(slug => {
                                const tool = getTool(slug)!;
                                const reason = matrixRows.flatMap(r => r.alternatives).find(a => a.tool === slug)?.chooseWhen ?? tool.whenToUse;
                                return <tr key={slug} className="border-t border-sand align-top"><th scope="row" className="px-4 py-3 font-semibold"><Link href={`/tools/${slug}`} className="text-navy hover:text-terracotta-dark">{tool.name}</Link></th><td className="px-4 py-3 text-ink">{reason}</td><td className="px-4 py-3 text-muted">{tool.limitations[0]}</td></tr>;
                              })}
                            </tbody>
                          </table>
                        </div>
                        {matrixRows.length > 0 && <div className="mt-4 space-y-2">{matrixRows.map(row => <p key={row.area} className="text-sm leading-6 text-muted"><strong className="text-navy">{row.area}:</strong> {row.difference}</p>)}</div>}
                      </Disclosure>
                    )}
                    <Disclosure title="How these tools help" hint="One note per tool">
                      <ul className="space-y-3">{stage.toolNotes.map(n => <li key={n.tool} className="rounded-xl bg-pale p-4 text-sm leading-6"><Link href={`/tools/${n.tool}`} className="font-bold text-navy hover:text-terracotta-dark">{getTool(n.tool)?.name}</Link> <span className="text-ink">— {n.note}</span></li>)}</ul>
                    </Disclosure>
                    <Disclosure title="Other supporting tools" hint={stage.supportingTools.map(g => g.group).join(" · ")}>
                      <div className="space-y-4">{stage.supportingTools.map(group => (
                        <div key={group.group}><p className="text-xs font-bold uppercase tracking-wide text-muted">{group.group}</p><div className="mt-2 flex flex-wrap gap-2">{group.tools.map(slug => <ToolChip key={slug} slug={slug} />)}</div></div>
                      ))}</div>
                    </Disclosure>
                  </div>
                </Section>
                <NextTab to="practice" label="Next: practise" />
              </div>
            ) },
            { id: "practice", label: "Practice", icon: <FlaskConical size={16} aria-hidden="true" />, aliases: ["steps"], content: (
              <div className="space-y-6">
                {stageWorkspaces.length > 0 && (
                  <section aria-labelledby="ws-h" className="rounded-3xl border border-sand bg-navy p-6 text-white">
                    <h2 id="ws-h" className="text-lg font-bold !text-white">Practise in the Developer Workspace</h2>
                    <p className="mt-1 text-sm text-white/75">These tools run in your browser. Save your work to your PBL project when it is ready.</p>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {stageWorkspaces.map(w => (
                        <li key={w.id}><Link href={w.href} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 transition hover:bg-white/20 motion-reduce:transition-none">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-navy"><WorkspaceIcon name={w.icon} size={17} /></span>
                          <span className="min-w-0"><span className="block font-semibold">{w.title}</span><span className="block text-xs text-white/70">{workspaceKindLabel[w.kind]}</span></span>
                          <ArrowRight size={16} className="ml-auto shrink-0" aria-hidden="true" />
                        </Link></li>
                      ))}
                    </ul>
                  </section>
                )}
                <Section id="steps" icon={ClipboardCheck} title="Step by step" kind="Skill">
                  <ol className="space-y-2">{stage.steps.map((step, i) => (
                    <li key={step.title}>
                      <details className="sv-step group rounded-2xl border border-sand" open={i === 0}>
                        <summary className="flex cursor-pointer list-none items-center gap-3 p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">{i + 1}</span><h3 className="font-bold">{step.title}</h3><ChevronDown size={17} className="ml-auto shrink-0 text-muted transition group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
                        <p className="px-4 pb-4 pl-14 text-sm leading-7 text-ink"><RichText text={step.detail} /></p>
                      </details>
                    </li>
                  ))}</ol>
                </Section>
                <Section id="practice-cycle" icon={FlaskConical} title="The learning cycle">
                  <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {cycle.map(({ icon: Icon, label, text, kind }, i) => (
                      <li key={label} className="rounded-2xl border border-sand p-4">
                        <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-pale text-terracotta-dark"><Icon size={16} aria-hidden="true" /></span><span className="font-bold text-navy">{i + 1}. {label}</span><span className="ml-auto text-[11px] font-bold uppercase tracking-wide text-muted">{kind}</span></div>
                        <p className="mt-2 text-sm leading-6 text-ink">{text}</p>
                      </li>
                    ))}
                  </ol>
                </Section>
                <NextTab to="build" label="Next: build it" />
              </div>
            ) },
            { id: "build", label: "Build", icon: <Hammer size={16} aria-hidden="true" />, aliases: ["activities"], badge: String(stage.activities.length), content: (
              <div className="space-y-6">
                <Section id="activities" icon={Hammer} title="Practical activities" kind="Practise & apply">
                  <div className="space-y-4">{stage.activities.map((activity, i) => (
                    <article key={activity.title} className="rounded-2xl border border-sand p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">Activity {i + 1}</p>
                      <h3 className="mt-1 text-lg font-bold">{activity.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-ink"><RichText text={activity.task} /></p>
                      <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm leading-6 text-teal-900"><strong>Expected result:</strong> <RichText text={activity.expectedResult} /></p>
                    </article>
                  ))}</div>
                </Section>
                <Section id="apply" icon={Hammer} title="Apply it to your PBL project" kind="PBL project">
                  <p className="text-sm leading-7 text-ink">{stage.practice.apply}</p>
                  {stageMilestones.length > 0 && (
                    <ol className="mt-4 space-y-2">{stageMilestones.map(m => (
                      <li key={m.key} className="flex flex-wrap items-center gap-2 rounded-xl bg-pale px-4 py-3 text-sm">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-xs font-bold text-white">{m.index}</span>
                        <span className="font-semibold text-navy">{m.title}</span>
                        <span className="text-muted">— evidence: {m.evidence}</span>
                      </li>
                    ))}</ol>
                  )}
                  <Link href="/dashboard" className="primary-btn mt-5 !py-2.5 text-sm">Open my PBL Workspace <ArrowRight size={16} aria-hidden="true" /></Link>
                </Section>
                <NextTab to="validate" label="Next: check your understanding" />
              </div>
            ) },
            { id: "validate", label: "Validate", icon: <ClipboardCheck size={16} aria-hidden="true" />, aliases: ["quiz"], content: (
              <div className="space-y-6">
                <Section id="quiz" icon={AlertTriangle} title="Knowledge check" kind="Self-check">
                  <StageQuiz stage={stage.slug} questions={stage.quiz} />
                </Section>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="sv-card p-6"><h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardCheck size={19} className="text-sage" aria-hidden="true" />Software engineering habits</h2><ul className="mt-3 space-y-2">{stage.habits.map(h => <li key={h} className="text-sm leading-6 text-ink">• {h}</li>)}</ul><Link href="/software-engineering" className="mt-3 inline-block text-sm font-semibold text-terracotta-dark">All habits and checklist →</Link></div>
                  <div className="sv-card p-6"><h2 className="flex items-center gap-2 text-lg font-bold"><Bot size={19} className="text-terracotta" aria-hidden="true" />Using AI responsibly here</h2><p className="mt-3 text-sm leading-7 text-ink">{stage.responsibleAI}</p><Link href="/ai-tools" className="mt-3 inline-block text-sm font-semibold text-terracotta-dark">AI in development →</Link></div>
                </div>
                <NextTab to="submit" label="Next: submit your evidence" />
              </div>
            ) },
            { id: "submit", label: "Submit", icon: <Send size={16} aria-hidden="true" />, aliases: ["outputs"], content: (
              <div className="space-y-6">
                <Section id="outputs" icon={CheckCircle2} title="Expected student output">
                  <ul className="grid gap-2 sm:grid-cols-2">{stage.outputs.map(o => <li key={o} className="flex gap-2.5 rounded-xl bg-pale px-4 py-3 text-sm font-semibold text-navy"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-terracotta" aria-hidden="true" />{o}</li>)}</ul>
                  <div className="mt-5 rounded-2xl border border-sand p-4 text-sm leading-6"><strong className="text-navy">Reflect before you submit:</strong> <span className="text-ink">{stage.practice.reflect}</span></div>
                  <p className="mt-4 text-sm text-muted">Upload or link this evidence in your <Link href="/dashboard" className="font-semibold text-terracotta-dark underline">PBL Workspace</Link>. Work saved from the Developer Workspace appears there too.</p>
                </Section>
              </div>
            ) },
          ]} />

          <nav aria-label="Stage navigation" className="grid gap-4 sm:grid-cols-2">
            {prev ? <Link href={`/learning-path/${prev.slug}`} className="sv-card sv-card-hover p-5"><span className="flex items-center gap-1.5 text-sm text-muted"><ArrowLeft size={15} aria-hidden="true" />Previous stage</span><span className="mt-1 block font-bold text-navy">{prev.number}. {prev.title}</span></Link> : <span />}
            {next && <Link href={`/learning-path/${next.slug}`} className="sv-card sv-card-hover p-5 text-right"><span className="flex items-center justify-end gap-1.5 text-sm text-muted">Next stage<ArrowRight size={15} aria-hidden="true" /></span><span className="mt-1 block font-bold text-navy">{next.number}. {next.title}</span></Link>}
          </nav>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="sv-card p-5"><StageChecklist stage={stage.slug} items={checklistItems} /></div>
          <nav aria-label="Stage workflow" className="sv-card hidden p-5 lg:block">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">How this stage works</p>
            <ol className="mt-3 space-y-1.5">{flow.map(([id, label, hint], i) => <li key={id}><a href={`#${id}`} className="flex items-baseline gap-2 text-sm text-ink hover:text-terracotta-dark"><span className="text-xs font-bold text-muted">{i + 1}</span><span><span className="font-semibold">{label}</span> <span className="text-xs text-muted">{hint}</span></span></a></li>)}</ol>
          </nav>
        </aside>
      </div>
    </SiteShell>
  );
}
