import type { Metadata } from "next";
import Link from "next/link";
import { CheckSquare } from "lucide-react";
import { PageIntro, SiteShell } from "@/components/site/site-shell";
import { habitGroups, projectChecklist } from "@/content/practices";
import { stages } from "@/content/stages";
import { WorkspaceIcon } from "@/components/workspace/workspace-icon";
import { Disclosure } from "@/components/ui/disclosure";

export const metadata: Metadata = { title: "Software Engineering Habits", description: "Professional habits reinforced through every development stage, plus a project checklist." };

const activities = [
  { icon: "Workflow", title: "Draw a use case diagram", text: "Guided exercise with live checks: actors, use cases, boundary and include.", href: "/playground/diagrams?kind=use-case&exercise=1", cta: "Start the exercise" },
  { icon: "Workflow", title: "Model an ERD", text: "Entities, primary and foreign keys and cardinality for an online shop.", href: "/playground/diagrams?kind=erd&exercise=1", cta: "Start the exercise" },
  { icon: "ClipboardList", title: "Write requirements and an SRS", text: "From scope to traceable, prioritised requirements and a downloadable SRS.", href: "/playground/requirements", cta: "Open Requirements Studio" },
  { icon: "FlaskConical", title: "Test and log defects", text: "Write test cases, record results and track bugs to a release decision.", href: "/playground/testing", cta: "Open Testing Studio" },
];

export default function SoftwareEngineeringPage() {
  return (
    <SiteShell>
      <PageIntro eyebrow="Software engineering habits" title="Good habits from day one, not just at the end."
        intro="The habits professional teams use every day, practised in the studios and reviewed with the checklist before each milestone."
        crumbs={[{ label: "Resources", href: "/resources" }, { label: "Software Engineering Habits" }]}>
        <a href="#checklist" className="btn-primary"><CheckSquare size={18} />Project checklist</a>
      </PageIntro>
      <section aria-labelledby="practise-h" className="py-12">
        <div className="sv-container">
          <h2 id="practise-h" className="text-2xl font-extrabold">Practise it, don&apos;t just read it</h2>
          <p className="mt-1 text-muted">Hands-on activities with automatic checks and worked examples.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activities.map(a => (
              <li key={a.title}><Link href={a.href} className="group flex h-full flex-col rounded-3xl border border-sand bg-surface p-5 transition hover:-translate-y-0.5 hover:border-terracotta/40 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-navy text-white"><WorkspaceIcon name={a.icon} size={19} /></span>
                <h3 className="mt-4 font-bold">{a.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted">{a.text}</p>
                <span className="mt-auto pt-4 text-sm font-bold text-terracotta-dark">{a.cta} →</span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>
      <section aria-labelledby="habits-h" className="pb-12">
        <div className="sv-container">
          <h2 id="habits-h" className="text-2xl font-extrabold">Habits by area</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {habitGroups.map(group => (
              <article key={group.title} className="sv-card p-6">
                <h3 className="text-lg font-bold">{group.title}</h3>
                <p className="mt-1 text-sm text-muted">Practised in stages {group.stages.map(n => { const s = stages.find(x => x.number === n)!; return <Link key={n} href={`/learning-path/${s.slug}`} className="mr-1 font-semibold text-terracotta-dark hover:underline">{n}</Link>; })}</p>
                <ul className="mt-4 space-y-2">{group.habits.map(h => <li key={h.name}><Disclosure title={h.name}><p className="text-sm leading-6 text-ink">{h.why}</p></Disclosure></li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="checklist" className="scroll-mt-24 bg-surface py-14">
        <div className="sv-container">
          <h2 className="text-3xl font-extrabold">Project checklist</h2>
          <p className="mt-2 max-w-3xl text-muted">Print it, copy it into your README, or tick it off in your PBL Workspace milestones. Ticking boxes here is not saved; it is a self-review aid.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projectChecklist.map(group => (
              <fieldset key={group.group} className="rounded-3xl border border-sand p-6">
                <legend className="px-1 text-lg font-bold text-navy">{group.group}</legend>
                <ul className="mt-2 space-y-2">{group.items.map(item => <li key={item}><label className="flex cursor-pointer gap-3 text-sm leading-6 text-ink"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#A15F49]" />{item}</label></li>)}</ul>
              </fieldset>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
