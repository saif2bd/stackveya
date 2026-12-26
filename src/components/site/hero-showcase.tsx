"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ArrowRight, ClipboardList, Code2, Database, FlaskConical, Play, Send, Workflow } from "lucide-react";

/**
 * Homepage product window: a lightweight, interactive preview of three real StackVeya studios
 * (no editor libraries are loaded on the homepage). Each tab opens the actual tool.
 */
type TabId = "code" | "design" | "database";
const tabs: { id: TabId; label: string; icon: typeof Code2; file: string; href: string; cta: string }[] = [
  { id: "code", label: "Code", icon: Code2, file: "index.html", href: "/playground/code", cta: "Open Code Studio" },
  { id: "design", label: "Design", icon: Workflow, file: "booking-flow.diagram", href: "/playground/diagrams", cta: "Open Diagram Studio" },
  { id: "database", label: "Database", icon: Database, file: "query.sql", href: "/playground/sql", cta: "Run it in Database Studio" },
];
const railExtras = [{ icon: Send, label: "API Studio", href: "/playground/api" }, { icon: ClipboardList, label: "Requirements Studio", href: "/playground/requirements" }, { icon: FlaskConical, label: "Testing Studio", href: "/playground/testing" }];

const T = ({ c, children }: { c: string; children: React.ReactNode }) => <span className={c}>{children}</span>;
const tag = "text-[#E9B9A5]", attr = "text-[#C5CBC0]", str = "text-[#F1D49A]", kw = "text-[#9FC7B6]", dim = "text-white/60", txt = "text-white";

function Lines({ n }: { n: number }) {
  return <span aria-hidden="true" className="select-none pr-4 text-right text-white/25">{Array.from({ length: n }, (_, i) => <span key={i} className="block">{i + 1}</span>)}</span>;
}

export function HeroShowcase() {
  const [active, setActive] = useState<TabId>("code");
  const [runs, setRuns] = useState(0);
  const base = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const current = tabs.find(t => t.id === active)!;

  function onKey(e: React.KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % tabs.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault(); setActive(tabs[next].id); refs.current[tabs[next].id]?.focus();
  }

  return (
    <div className="relative" data-testid="hero-showcase">
      <div className="sv-window sv-hero-rise overflow-hidden rounded-[1.5rem] border border-navy/10 bg-[#101B29] shadow-[0_40px_90px_-40px_rgba(29,45,64,.55)]">
        {/* title bar */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true"><i className="h-2.5 w-2.5 rounded-full bg-[#E9B9A5]" /><i className="h-2.5 w-2.5 rounded-full bg-[#F1D49A]" /><i className="h-2.5 w-2.5 rounded-full bg-[#C5CBC0]" /></span>
          <p className="mx-auto truncate text-xs font-semibold text-white/60">StackVeya Workspace · <span className="text-white/90">{current.file}</span></p>
          <Link href={current.href} className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 sm:inline-flex">{current.cta}<ArrowRight size={12} aria-hidden="true" /></Link>
        </div>

        <div className="flex">
          {/* studio rail */}
          <div className="flex w-14 shrink-0 flex-col items-center gap-1.5 border-r border-white/10 py-3">
            <div role="tablist" aria-label="StackVeya studios preview" aria-orientation="vertical" className="flex flex-col items-center gap-1.5">
            {tabs.map((t, i) => (
              <button key={t.id} ref={el => { refs.current[t.id] = el; }} type="button" role="tab" id={`${base}-tab-${t.id}`} aria-controls={`${base}-panel`} aria-selected={active === t.id} tabIndex={active === t.id ? 0 : -1} title={t.label}
                onClick={() => setActive(t.id)} onKeyDown={e => onKey(e, i)}
                className={`grid h-10 w-10 place-items-center rounded-xl transition motion-reduce:transition-none ${active === t.id ? "bg-terracotta text-white shadow-lg shadow-terracotta/30" : "text-white/55 hover:bg-white/10 hover:text-white"}`}>
                <t.icon size={18} aria-hidden="true" /><span className="sr-only">{t.label}</span>
              </button>
            ))}
            </div>
            <span className="my-1 h-px w-6 bg-white/10" aria-hidden="true" />
            <nav aria-label="More studios" className="flex flex-col items-center gap-1.5">
              {railExtras.map(x => <Link key={x.href} href={x.href} title={x.label} className="grid h-10 w-10 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"><x.icon size={17} aria-hidden="true" /><span className="sr-only">{x.label}</span></Link>)}
            </nav>
          </div>

          <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active}`} className="grid min-h-[300px] min-w-0 flex-1 md:grid-cols-[1.08fr_1fr]" key={active}>
            {/* source */}
            <div className="min-w-0 p-4 font-mono text-[12px] leading-[1.7] sv-fade-in sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-[11px]">
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-white/90">{current.file}</span>
                {active === "code" && <><span className="text-white/60">style.css</span><button type="button" onClick={() => setRuns(r => r + 1)} className="ml-auto inline-flex items-center gap-1 rounded-full bg-terracotta px-2.5 py-1 font-sans text-[11px] font-bold text-white hover:bg-terracotta-dark"><Play size={10} aria-hidden="true" />Run</button></>}
                {active === "database" && <span className="ml-auto rounded-full bg-[#9FC7B6]/15 px-2 py-0.5 font-sans text-[10px] font-bold text-[#9FC7B6]">PostgreSQL · in your browser</span>}
              </div>
              {active === "code" && (
                <pre className="flex overflow-hidden" aria-label="HTML code"><Lines n={7} /><code className="whitespace-pre text-white/90">
                  <T c={tag}>&lt;section</T> <T c={attr}>class</T>=<T c={str}>&quot;hero&quot;</T><T c={tag}>&gt;</T>{"\n"}
                  {"  "}<T c={tag}>&lt;h1&gt;</T><T c={txt}>My first website</T><T c={tag}>&lt;/h1&gt;</T>{"\n"}
                  {"  "}<T c={tag}>&lt;p&gt;</T><T c={txt}>Built with StackVeya.</T><T c={tag}>&lt;/p&gt;</T>{"\n"}
                  {"  "}<T c={tag}>&lt;a</T> <T c={attr}>href</T>=<T c={str}>&quot;#projects&quot;</T><T c={tag}>&gt;</T><T c={txt}>See projects</T><T c={tag}>&lt;/a&gt;</T>{"\n"}
                  <T c={tag}>&lt;/section&gt;</T>{"\n\n"}
                  <T c={dim}>{"<!-- edit, run, preview -->"}</T><span className="sv-caret" aria-hidden="true" />
                </code></pre>
              )}
              {active === "design" && (
                <pre className="flex overflow-hidden" aria-label="User flow steps"><Lines n={6} /><code className="whitespace-pre text-white/90">
                  <T c={dim}>{"// Book an appointment"}</T>{"\n"}
                  <T c={kw}>start</T> <T c={dim}>→</T> <T c={str}>Sign in</T>{"\n"}
                  <T c={dim}>→</T> <T c={str}>Choose a time slot</T>{"\n"}
                  <T c={dim}>→</T> <T c={kw}>slot free?</T>{"\n"}
                  {"   "}<T c={dim}>yes →</T> <T c={str}>Confirm booking</T>{"\n"}
                  {"   "}<T c={dim}>no  →</T> <T c={str}>Pick another slot</T>
                </code></pre>
              )}
              {active === "database" && (
                <pre className="flex overflow-hidden" aria-label="SQL query"><Lines n={4} /><code className="whitespace-pre text-white/90">
                  <T c={kw}>SELECT</T> full_name, email{"\n"}
                  <T c={kw}>FROM</T> students{"\n"}
                  <T c={kw}>WHERE</T> year_of_study = <T c={str}>2</T>{"\n"}
                  <T c={kw}>ORDER BY</T> full_name;
                </code></pre>
              )}
            </div>

            {/* result */}
            <div className="border-t border-white/10 bg-[#F4EEE7] p-4 sv-fade-in sm:p-5 md:border-l md:border-t-0">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[.14em] text-muted">{active === "code" ? "Live preview" : active === "design" ? "Diagram" : "Result · 2 rows"}</p>
              {active === "code" && (
                <div key={runs} className="overflow-hidden rounded-2xl border border-sand bg-white shadow-sm sv-pop-in">
                  <div className="flex items-center gap-1.5 border-b border-sand px-3 py-2" aria-hidden="true"><i className="h-1.5 w-1.5 rounded-full bg-sand" /><i className="h-1.5 w-1.5 rounded-full bg-sand" /><span className="ml-2 h-2 w-28 rounded-full bg-pale" /></div>
                  <div className="px-5 py-6">
                    <p className="text-[1.35rem] font-extrabold leading-tight text-navy">My first website</p>
                    <p className="mt-1 text-sm text-muted">Built with StackVeya.</p>
                    <span className="mt-4 inline-block rounded-full bg-terracotta px-3 py-1 text-xs font-bold text-white">See projects</span>
                  </div>
                </div>
              )}
              {active === "design" && (
                <svg viewBox="0 0 240 180" className="w-full" role="img" aria-label="Flowchart: sign in, choose a slot, check whether it is free, then confirm or pick another slot">
                  <defs>
                    <pattern id={`${base}-dots`} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#D9CFC5" /></pattern>
                    <marker id={`${base}-ar`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#1D2D40" /></marker>
                  </defs>
                  <rect width="240" height="180" rx="12" fill={`url(#${base}-dots)`} />
                  <g fontFamily="inherit" fontSize="10" fontWeight="700" fill="#1D2D40" textAnchor="middle">
                    <rect x="80" y="8" width="80" height="24" rx="12" fill="#1D2D40" /><text x="120" y="24" fill="#fff">Sign in</text>
                    <rect x="68" y="48" width="104" height="24" rx="6" fill="#fff" stroke="#1D2D40" /><text x="120" y="64">Choose a slot</text>
                    <path d="M120 86 L150 102 L120 118 L90 102 Z" fill="#fff" stroke="#A15F49" strokeWidth="1.4" /><text x="120" y="105" fontSize="9">free?</text>
                    <rect x="14" y="140" width="96" height="26" rx="6" fill="#A15F49" /><text x="62" y="157" fill="#fff">Confirm</text>
                    <rect x="130" y="140" width="96" height="26" rx="6" fill="#E7EAE3" stroke="#1D2D40" strokeDasharray="4 3" /><text x="178" y="157">Pick another</text>
                  </g>
                  <g stroke="#1D2D40" strokeWidth="1.3" fill="none" markerEnd={`url(#${base}-ar)`}><path d="M120 32 V46" /><path d="M120 72 V84" /><path d="M90 102 H62 V138" /><path d="M150 102 H178 V138" /></g>
                  <g fontSize="8" fill="#5A5855" textAnchor="middle"><text x="74" y="98">yes</text><text x="166" y="98">no</text></g>
                </svg>
              )}
              {active === "database" && (
                <table className="w-full overflow-hidden rounded-xl bg-white text-left text-xs shadow-sm">
                  <caption className="sr-only">Query result</caption>
                  <thead className="bg-navy text-white"><tr><th scope="col" className="px-3 py-2">full_name</th><th scope="col" className="px-3 py-2">email</th></tr></thead>
                  <tbody>{[["Aina Rahman", "aina@example.edu"], ["Ben Tan", "ben@example.edu"]].map(([n, c]) => <tr key={n} className="border-t border-sand"><td className="px-3 py-2">{n}</td><td className="px-3 py-2">{c}</td></tr>)}</tbody>
                </table>
              )}
              <Link href={current.href} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-terracotta-dark hover:underline sm:hidden">{current.cta}<ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
