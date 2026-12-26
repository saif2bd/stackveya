import Link from "next/link";
import { ArrowRight, BarChart3, ClipboardCheck, ClipboardList, Compass, Database, FlaskConical, Hammer, Layout, MessageSquare, PlayCircle, Rocket, Send, Users, Wrench } from "lucide-react";
import { SiteShell, SectionHeading } from "@/components/site/site-shell";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { workspaces } from "@/content/workspaces";
import { websiteTypes } from "@/content/website-types";
import { HeroShowcase } from "@/components/site/hero-showcase";
import { HeroActions } from "@/components/site/hero-actions";
import { pblMilestones } from "@/content/practices";
import { pblProjects } from "@/content/pbl-projects";
import { learningCategories, stages } from "@/content/stages";

const categoryIcons = { planning: ClipboardList, frontend: Layout, backend: Database, testing: Rocket } as const;
const toneClasses = {
  sage: "bg-sage text-ink",
  peach: "bg-peach text-navy",
  navy: "bg-navy text-white",
  terracotta: "bg-terracotta-dark text-white",
} as const;

const lecturerFeatures = [
  { icon: Users, title: "Classes & join codes", text: "Create classes; students join and consent to share." },
  { icon: ClipboardCheck, title: "Assignments", text: "Link activities to stages and milestones, with deadlines." },
  { icon: MessageSquare, title: "Feedback & grades", text: "Review submissions, grade, or request a revision." },
  { icon: BarChart3, title: "Class progress", text: "See stage and milestone progress across the class." },
];

export default function Home() {
  const studios = workspaces.filter(w => w.kind === "built-in");
  const heroStats = [
    { value: String(stages.length), label: "Learning stages" },
    { value: String(studios.length), label: "Development studios" },
    { value: String(pblMilestones.length), label: "PBL milestones" },
  ];
  void websiteTypes;
  const featured = ["code", "diagrams", "sql"];
  const journey = [
    { icon: Compass, title: "Learn", text: `${stages.length} guided stages, from requirements to professional practice.`, href: "/learning-path", cta: "See the roadmap" },
    { icon: PlayCircle, title: "Watch", text: "Short original video lessons with narration, captions and real code.", href: "/videos", cta: "Watch a lesson" },
    { icon: Wrench, title: "Practise", text: `${studios.length} studios that run in your browser — code, diagrams, SQL, APIs and more.`, href: "/playground", cta: "Open the workspace" },
    { icon: Hammer, title: "Build", text: `A real PBL project tracked across ${pblMilestones.length} milestones.`, href: "/pbl-projects", cta: "Browse project ideas" },
    { icon: FlaskConical, title: "Test", text: "Plan test cases, log defects and check your work before release.", href: "/playground/testing", cta: "Open Testing Studio" },
    { icon: Send, title: "Submit", text: "Save evidence, submit milestones and get lecturer feedback.", href: "/dashboard", cta: "Go to your dashboard" },
  ];

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative overflow-hidden" aria-labelledby="hero-heading">
        <div className="sv-hero-glow" aria-hidden="true" />
        <div className="sv-container relative pb-16 pt-14 sm:pt-20 lg:pb-24">
          <div className="sv-hero-text mx-auto max-w-4xl text-center">
            <span className="sv-badge"><span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />Your journey into full-stack development</span>
            <h1 id="hero-heading" className="mt-6 text-[2.3rem] font-extrabold leading-[1.06] tracking-[-0.02em] text-navy sm:text-[3.1rem] lg:text-[3.6rem]">
              <span className="block">Learn by Doing.</span>
              <span className="block text-terracotta-dark">Build with Confidence.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted">Master website development through interactive lessons, real development tools and guided projects.</p>
            <HeroActions />
          </div>
          <div className="mx-auto mt-14 max-w-5xl"><HeroShowcase /></div>
          <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-3 divide-x divide-sand rounded-3xl border border-sand bg-surface/80 py-5 backdrop-blur">
            {heroStats.map(s => (
              <div key={s.label} className="flex flex-col items-center px-2 text-center"><dt className="text-xs font-semibold text-muted sm:text-sm">{s.label}</dt><dd className="order-first text-3xl font-extrabold text-navy sm:text-4xl">{s.value}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-20">
        <div className="sv-container">
          <SectionHeading eyebrow="How it works" title="Learn, watch, practise, build, test, submit." align="center" />
          <ol className="relative mt-12 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {journey.map(({ icon: Icon, title, text, href, cta }, i) => (
              <li key={title} className="relative text-center">
                <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-navy text-white shadow-lg shadow-navy/20"><Icon size={26} aria-hidden="true" /><span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-terracotta text-xs font-bold text-white">{i + 1}</span></span>
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted">{text}</p>
                <Link href={href} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-terracotta-dark hover:underline">{cta}<ArrowRight size={15} aria-hidden="true" /></Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Studios bento */}
      <section className="bg-navy py-16 text-white sm:py-24" aria-labelledby="studios-heading">
        <div className="sv-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-peach">Developer Workspace</p>
              <h2 id="studios-heading" className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight !text-white sm:text-[2.6rem]">Real tools, right in your browser.</h2>
            </div>
            <Link href="/playground" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-navy hover:bg-cream">Explore all studios <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <ul className="mt-10 grid gap-4 md:grid-cols-6">
            {featured.map((id, i) => {
              const w = workspaces.find(x => x.id === id)!;
              return (
                <li key={id} className={i === 0 ? "md:col-span-3 md:row-span-2" : "md:col-span-3"}>
                  <Link href={w.href} className="group flex h-full flex-col rounded-3xl border border-white/10 bg-white/[.04] p-6 transition hover:border-peach/40 hover:bg-white/[.07] motion-reduce:transition-none">
                    <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-terracotta text-white"><WorkspaceIcon name={w.icon} /></span><h3 className="text-lg font-bold !text-white">{w.title}</h3></div>
                    <p className="mt-3 text-sm leading-6 text-white/70">{w.summary}</p>
                    <ul className="mt-4 flex flex-wrap gap-1.5">{w.capabilities.slice(0, i === 0 ? 5 : 3).map(c => <li key={c} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/85">{c}</li>)}</ul>
                    {i === 0 && (
                      <div className="mt-6 grid overflow-hidden rounded-2xl border border-white/10 sm:grid-cols-2" aria-hidden="true">
                        <pre className="bg-[#101B29] p-4 font-mono text-[11px] leading-5 text-white/85"><span className="text-[#E9B9A5]">&lt;button</span> <span className="text-[#C5CBC0]">id</span>=<span className="text-[#F1D49A]">&quot;like&quot;</span><span className="text-[#E9B9A5]">&gt;</span>♥ 0<span className="text-[#E9B9A5]">&lt;/button&gt;</span>{"\n\n"}<span className="text-[#9FC7B6]">let</span> n = 0;{"\n"}like.onclick = () =&gt;{"\n"}  like.textContent = <span className="text-[#F1D49A]">`♥ ${"{"}++n{"}"}`</span>;</pre>
                        <div className="grid place-items-center bg-cream p-4"><span className="rounded-full bg-terracotta px-4 py-2 text-sm font-bold text-white">♥ 3</span><span className="mt-2 text-[11px] text-muted">console: 0 errors</span></div>
                      </div>
                    )}
                    <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-bold text-peach">Open<span className="sr-only"> {w.title}</span><ArrowRight size={15} className="transition group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {studios.filter(w => !featured.includes(w.id)).map(w => (
              <li key={w.id}><Link href={w.href} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-3.5 text-sm font-semibold text-white/90 hover:border-peach/40 hover:bg-white/[.07]"><WorkspaceIcon name={w.icon} size={17} className="shrink-0 text-peach" />{w.title}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Roadmap */}
      <section className="py-16 sm:py-24" aria-labelledby="roadmap-heading">
        <div className="sv-container">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
            <div>
              <p className="sv-eyebrow">Learning roadmap</p>
              <h2 id="roadmap-heading" className="mt-3 text-3xl font-extrabold leading-tight sm:text-[2.6rem]">From your first idea to a deployed website.</h2>
              <p className="mt-4 max-w-md leading-7 text-muted">Ten stages in four phases. Each stage: understand, explore, practise, build, validate, submit.</p>
              <Link href="/learning-path" className="btn-primary mt-7">View the learning path <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {learningCategories.map(category => {
                const Icon = categoryIcons[category.key];
                return (
                  <li key={category.key} className="rounded-3xl border border-sand bg-surface p-5">
                    <div className="flex items-center gap-3"><span className={`grid h-10 w-10 place-items-center rounded-xl ${toneClasses[category.tone]}`}><Icon size={18} aria-hidden="true" /></span><h3 className="font-bold">{category.title}</h3></div>
                    <ul className="mt-4 space-y-1.5">
                      {category.stages.map(n => { const st = stages.find(s => s.number === n)!; return (
                        <li key={n}><Link href={`/learning-path/${st.slug}`} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm text-ink hover:bg-pale"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pale text-xs font-bold text-navy">{n}</span>{st.title}</Link></li>
                      ); })}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Featured projects */}
      <section className="pb-16 sm:pb-20" aria-labelledby="projects-heading">
        <div className="sv-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="sv-eyebrow">Project examples</p><h2 id="projects-heading" className="mt-2 text-2xl font-bold sm:text-3xl">Build something real</h2></div>
            <Link href="/pbl-projects" className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta-dark hover:underline">All {pblProjects.length} projects<ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {pblProjects.slice(0, 3).map(p => (
              <li key={p.slug}>
                <Link href={`/pbl-projects/${p.slug}`} className="sv-card sv-card-hover flex h-full flex-col p-6">
                  <span className="text-xs font-bold uppercase tracking-wide text-terracotta-dark">{p.level}</span>
                  <span className="mt-2 text-lg font-bold text-navy">{p.title}</span>
                  <span className="mt-2 text-sm leading-6 text-muted">{p.focus}</span>
                  <span className="mt-auto pt-4 text-sm font-bold text-navy">Open project brief →</span>
                </Link>
              </li>))}
          </ul>
        </div>
      </section>

      {/* Lecturers */}
      <section className="pb-16 sm:pb-24" aria-labelledby="lecturer-heading">
        <div className="sv-container">
          <div className="grid gap-8 rounded-[2rem] border border-sand bg-surface p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="sv-eyebrow">For lecturers</p>
              <h2 id="lecturer-heading" className="mt-3 text-3xl font-extrabold leading-tight">Guide every project, see every milestone.</h2>
              <p className="mt-4 leading-7 text-muted">Students join your class with a code and choose to share their work. You set assignments, review evidence and give feedback where students already work.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {lecturerFeatures.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-2xl bg-pale p-4"><Icon size={19} className="text-terracotta-dark" aria-hidden="true" /><h3 className="mt-2 font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted">{text}</p></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-20">
        <div className="sv-container">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-navy px-6 py-16 text-center sm:px-12">
            <div className="sv-cta-glow" aria-hidden="true" />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-extrabold leading-tight !text-white sm:text-[2.6rem]">Start building beyond the classroom.</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-base leading-8 text-white/75">Free for students. Learn the process, use real tools and finish a project you can explain line by line.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/sign-up" className="btn-primary">Create your account <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href="/playground" className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">Try a studio first</Link>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
