"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PlayCircle, Search } from "lucide-react";

export type VideoCard = { slug: string; title: string; description: string; stage: number; stageTitle: string; creators: string[]; state: "video" | "link" | "coming-soon"; alternates: boolean; extended: boolean; original?: { thumbnail: string; duration: number; narrated: boolean } | null };
const stateLabel = { video: "Video", link: "Video link", "coming-soon": "Written lesson" } as const;

export function VideoBrowser({ items, stages }: { items: VideoCard[]; stages: { number: number; title: string }[] }) {
  const [stage, setStage] = useState<number | 0>(0);
  const [q, setQ] = useState("");
  const shown = useMemo(() => items.filter(v => (!stage || v.stage === stage) && (!q.trim() || `${v.title} ${v.description} ${v.creators.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))), [items, stage, q]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" /><label htmlFor="video-search" className="sr-only">Search video lessons</label><input id="video-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search lessons" className="input-field w-full !pl-9" /></div>
        <div role="radiogroup" aria-label="Filter by stage" className="flex flex-wrap gap-1.5">
          <button type="button" role="radio" aria-checked={stage === 0} onClick={() => setStage(0)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${stage === 0 ? "bg-navy text-white" : "border border-sand bg-surface text-navy"}`}>All</button>
          {stages.map(s => <button key={s.number} type="button" role="radio" aria-checked={stage === s.number} title={s.title} onClick={() => setStage(s.number)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${stage === s.number ? "bg-navy text-white" : "border border-sand bg-surface text-navy"}`}>Stage {s.number}</button>)}
        </div>
      </div>
      <p role="status" className="mt-3 text-sm text-muted">{shown.length} lesson{shown.length === 1 ? "" : "s"}{stage ? ` in Stage ${stage}` : ""}</p>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(v => (
          <li key={v.slug}>
            <Link href={`/videos/${v.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-sand bg-surface transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <div className="relative grid aspect-video place-items-center overflow-hidden bg-navy">
                {v.original
                  // eslint-disable-next-line @next/next/no-img-element -- local or signed media URL, already sized
                  ? <img src={v.original.thumbnail} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  : <span className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(60% 80% at 20% 10%, rgba(161,95,73,.55), transparent 70%), radial-gradient(50% 70% at 90% 100%, rgba(197,203,192,.25), transparent 70%)" }} aria-hidden="true" />}
                <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:scale-110 group-hover:bg-terracotta motion-reduce:transition-none"><PlayCircle size={30} className="text-white" aria-hidden="true" /></span>
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-navy">Stage {v.stage}</span>
                <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white">{v.original ? "StackVeya Original" : `${stateLabel[v.state]}${v.alternates ? " + alternate" : ""}`}</span>
                {v.extended && !v.original && <span className="absolute bottom-3 right-3 rounded-md bg-peach px-2 py-0.5 text-[11px] font-bold text-navy">Extended tutorial</span>}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold text-muted">{v.stageTitle}</p>
                <h2 className="mt-1 font-bold leading-snug text-navy group-hover:text-terracotta-dark">{v.title}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{v.description}</p>
                {v.original
                  ? <p className="mt-auto pt-3 text-xs text-muted">StackVeya Original · {Math.floor(v.original.duration / 60)}:{String(v.original.duration % 60).padStart(2, "0")} · {v.original.narrated ? "narrated, captions" : "captions only"}</p>
                  : v.creators.length > 0 && <p className="mt-auto pt-3 text-xs text-muted">Video by {v.creators.join(", ")}</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="mt-6 rounded-2xl border-2 border-dashed border-sand p-8 text-center text-sm text-muted">No lessons match. Clear the search or choose another stage.</p>}
    </div>
  );
}
