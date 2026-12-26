"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, Captions, CheckCircle2, ClipboardCheck, Code2, FileText, ListVideo, PlayCircle, RotateCcw, Sparkles, Target } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { chapterAt, formatTime, resumePoint, SPEEDS, transcriptByChapter, type Cue, type LessonVideo } from "@/lib/lesson-videos";

type Lesson = Pick<LessonVideo, "id" | "slug" | "title" | "description" | "objectives" | "chapters" | "summary" | "code_examples" | "exercise" | "studio_href" | "duration_seconds" | "narration" | "ai_generated" | "stage"> & {
  videoUrl: string; thumbnailUrl: string; captionsUrl: string;
};

const SAVE_EVERY = 15;
const localKey = (id: string) => `sv-lesson-pos:${id}`;
const readLocal = (id: string) => { try { return Number(localStorage.getItem(localKey(id)) ?? 0); } catch { return 0; } };
const writeLocal = (id: string, t: number) => { try { localStorage.setItem(localKey(id), String(Math.floor(t))); } catch { /* storage unavailable */ } };

export function OriginalLesson({ lesson, cues, stageHref, studioLabel }: { lesson: Lesson; cues: Cue[]; stageHref: string; studioLabel: string | null }) {
  const video = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const lastTime = useRef(0);
  const furthest = useRef(0); // only grows during normal playback (seeking ahead does not count)
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [resume, setResume] = useState<number | null>(null);
  const [completed, setCompleted] = useState(false);
  const [status, setStatus] = useState("");
  const duration = lesson.duration_seconds ?? 0;
  const current = chapterAt(lesson.chapters, time);
  const activeCue = cues.findIndex(c => time >= c.start && time < c.end);

  useEffect(() => {
    let alive = true;
    fetch(`/api/lesson-video-progress?video=${lesson.id}`).then(r => r.json()).then((d: { signedIn?: boolean; position?: number; completed?: boolean }) => {
      if (!alive) return;
      setSignedIn(!!d.signedIn); setCompleted(!!d.completed);
      setResume(resumePoint(d.signedIn && typeof d.position === "number" ? d.position : readLocal(lesson.id), duration));
    }).catch(() => { if (alive) { setSignedIn(false); setResume(resumePoint(readLocal(lesson.id), duration)); } });
    return () => { alive = false; };
  }, [lesson.id, duration]);

  const save = useCallback((t: number, beacon = false) => {
    lastSaved.current = t;
    writeLocal(lesson.id, t);
    if (!signedIn) return;
    const payload = JSON.stringify({ video: lesson.id, position: Math.round(t * 10) / 10, furthest: Math.round(furthest.current * 10) / 10 });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon("/api/lesson-video-progress", new Blob([payload], { type: "application/json" })); return; }
    fetch("/api/lesson-video-progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload })
      .then(r => r.json()).then((d: { completed?: boolean; error?: string }) => {
        if (d.completed) setCompleted(true);
        setStatus(d.error ? "Progress could not be saved right now." : "Progress saved.");
      }).catch(() => setStatus("Progress could not be saved right now."));
  }, [lesson.id, signedIn]);

  useEffect(() => {
    const onHide = () => { const v = video.current; if (v && v.currentTime > 0) save(v.currentTime, true); };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [save]);

  const seek = (t: number, play = true) => {
    const v = video.current; if (!v) return;
    v.currentTime = t; setTime(t); setResume(null);
    if (play) void v.play().catch(() => undefined);
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: <ListVideo size={15} />, content: (
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-2 font-bold"><Target size={17} className="text-terracotta" />Learning objectives</h3>
          <ul className="mt-3 space-y-2">{lesson.objectives.map(o => <li key={o} className="flex gap-2 text-sm leading-6 text-ink"><CheckCircle2 size={16} className="mt-1 shrink-0 text-sage" />{o}</li>)}</ul>
          {lesson.summary.length > 0 && <>
            <h3 className="mt-6 font-bold">Summary</h3>
            <ul className="mt-3 space-y-2">{lesson.summary.map(s => <li key={s} className="text-sm leading-6 text-ink">• {s}</li>)}</ul>
          </>}
        </div>
        <div>
          <h3 className="font-bold">Chapters</h3>
          <ol className="mt-3 space-y-1">{lesson.chapters.map((c, i) => (
            <li key={`${c.title}-${c.start}`}>
              <button type="button" onClick={() => seek(c.start)} aria-current={i === current ? "true" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${i === current ? "bg-navy text-white" : "text-ink hover:bg-sand/60"}`}>
                <span className={`w-12 shrink-0 font-mono text-xs ${i === current ? "text-white/80" : "text-muted"}`}>{formatTime(c.start)}</span>
                <span className="font-semibold">{c.title}</span>
              </button>
            </li>))}
          </ol>
        </div>
      </div>) },
    { id: "transcript", label: "Transcript", icon: <FileText size={15} />, content: cues.length ? (
      <div className="max-h-[28rem] space-y-6 overflow-y-auto pr-2" data-testid="lesson-transcript">
        {transcriptByChapter(cues, lesson.chapters).map(group => (
          <section key={`${group.title}-${group.start}`}>
            <h3 className="text-sm font-bold uppercase tracking-wide text-terracotta-dark">{group.title}</h3>
            <p className="mt-2 text-sm leading-7 text-ink">{group.cues.map(c => {
              const i = cues.indexOf(c);
              return <button key={`${c.start}`} type="button" onClick={() => seek(c.start)} title={`Play from ${formatTime(c.start)}`}
                className={`mr-1 rounded px-0.5 text-left ${i === activeCue ? "bg-peach/60 text-navy" : "hover:bg-sand/70"}`}>{c.text}</button>;
            })}</p>
          </section>))}
      </div>) : <p className="text-sm text-muted">The transcript for this lesson is not available.</p> },
    { id: "code", label: "Code examples", icon: <Code2 size={15} />, content: lesson.code_examples.length ? (
      <div className="space-y-6">{lesson.code_examples.map((ex, i) => (
        <figure key={`${ex.file}-${i}`} className="overflow-hidden rounded-2xl border border-sand">
          <figcaption className="flex flex-wrap items-center justify-between gap-2 bg-cream px-4 py-2 text-sm"><span className="font-bold text-navy">{ex.title}</span><span className="font-mono text-xs text-muted">{ex.file}</span></figcaption>
          <pre tabIndex={0} aria-label={`Code: ${ex.file || ex.title}`} className="max-h-80 overflow-auto bg-[#101B29] p-4 text-[13px] leading-6 text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-peach"><code>{ex.code}</code></pre>
          {ex.output ? <div className="border-t border-white/10 bg-[#0B131E]">
            <p className="px-4 pt-3 text-[11px] font-bold uppercase tracking-wider text-[#9FC7B6]">{ex.executed ? "Output — actually executed when this lesson was produced" : "Output"}</p>
            <pre tabIndex={0} aria-label={`Output: ${ex.file || ex.title}`} className="max-h-72 overflow-auto px-4 pb-4 pt-2 text-[12.5px] leading-6 text-[#E8ECEF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-peach"><code>{ex.output}</code></pre>
          </div> : ex.executed ? <p className="border-t border-sand bg-white px-4 py-2 text-xs text-muted">Result shown in the video (rendered page).</p> : null}
        </figure>))}
      </div>) : <p className="text-sm text-muted">This lesson has no code examples.</p> },
    { id: "practice", label: "Practice", icon: <ClipboardCheck size={15} />, content: (
      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
        {lesson.exercise ? <div className="rounded-3xl bg-navy p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-peach">Practical exercise</p>
          <h3 className="mt-2 text-xl font-bold !text-white">{lesson.exercise.title}</h3>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-white/90">{lesson.exercise.steps.map(s => <li key={s}>{s}</li>)}</ol>
          {lesson.studio_href && <Link href={lesson.studio_href} className="mt-5 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white hover:bg-terracotta-dark">Open {studioLabel ?? "the studio"}</Link>}
        </div> : <p className="text-sm text-muted">No exercise for this lesson.</p>}
        <div className="sv-card p-5">
          <h3 className="font-bold">Related activities</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href={stageHref} className="font-semibold text-terracotta-dark underline">Stage {lesson.stage} activities and milestones</Link></li>
            <li><Link href="/dashboard" className="font-semibold text-terracotta-dark underline">Record evidence in your PBL Workspace (from your dashboard)</Link></li>
            <li><Link href="/playground" className="font-semibold text-terracotta-dark underline">All Developer Workspace studios</Link></li>
          </ul>
        </div>
      </div>) },
  ];

  return (
    <section aria-labelledby="original-title" className="space-y-5" data-testid="original-lesson">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-white"><BadgeCheck size={14} />StackVeya Original Lesson</span>
        {lesson.ai_generated && <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-ink"><Sparkles size={14} className="text-terracotta" />AI-assisted script and visuals · code executed · reviewed</span>}
        {lesson.narration === "none"
          ? <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-ink"><Captions size={14} />Captions only — no voice-over in this version</span>
          : <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-ink"><Captions size={14} />{lesson.narration === "tts" ? "Synthetic English voice · captions" : "Narrated · captions"}</span>}
      </div>
      <h2 id="original-title" className="sr-only">{lesson.title} — video lesson</h2>

      <div className="overflow-hidden rounded-3xl bg-navy shadow-lg">
        <video ref={video} controls playsInline preload="metadata" poster={lesson.thumbnailUrl} className="aspect-video w-full bg-black"
          aria-label={`${lesson.title} video lesson`} data-testid="lesson-video"
          onTimeUpdate={e => { const t = e.currentTarget.currentTime; setTime(t);
            if (t > lastTime.current && t - lastTime.current <= 2.5 && t > furthest.current) furthest.current = t;
            lastTime.current = t; if (t - lastSaved.current >= SAVE_EVERY || t < lastSaved.current) save(t); }}
          onPause={e => save(e.currentTarget.currentTime)} onEnded={e => save(e.currentTarget.currentTime)}
          onRateChange={e => setSpeed(e.currentTarget.playbackRate)}>
          <source src={lesson.videoUrl} type="video/mp4" />
          <track kind="captions" srcLang="en" label="English" src={lesson.captionsUrl} default />
          Your browser cannot play this video. Use the transcript below instead.
        </video>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm text-white">
          <label className="flex items-center gap-2"><span className="text-white/75">Speed</span>
            <select value={speed} onChange={e => { const r = Number(e.target.value); setSpeed(r); if (video.current) video.current.playbackRate = r; }}
              className="rounded-lg border border-white/25 bg-navy px-2 py-1 text-white">{SPEEDS.map(s => <option key={s} value={s}>{s}×</option>)}</select>
          </label>
          {current >= 0 && <span className="text-white/80">Chapter: <strong className="text-white">{lesson.chapters[current]?.title}</strong></span>}
          <span className="ml-auto text-white/75">{formatTime(time)} / {formatTime(duration)}</span>
          {completed && <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-0.5 text-xs font-bold text-navy" data-testid="lesson-completed"><CheckCircle2 size={13} />Completed</span>}
        </div>
      </div>

      {resume !== null && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand bg-white px-4 py-3 text-sm" role="region" aria-label="Resume lesson">
          <span>You stopped at <strong>{formatTime(resume)}</strong>.</span>
          <button type="button" onClick={() => seek(resume)} className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-1.5 font-bold text-white hover:bg-terracotta-dark"><PlayCircle size={15} />Resume</button>
          <button type="button" onClick={() => seek(0, false)} className="inline-flex items-center gap-1.5 font-semibold text-muted hover:text-navy"><RotateCcw size={14} />Start over</button>
        </div>)}
      <p className="text-xs text-muted" aria-live="polite">
        {signedIn === false ? <>Your place is remembered on this device. <Link href="/sign-in" className="font-semibold underline">Sign in</Link> to track completion.</> : status}
      </p>

      {lesson.studio_href && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sage-wash px-5 py-4">
          <p className="text-sm text-ink"><strong className="text-navy">Ready to practise?</strong> Open the exercise for this lesson in {studioLabel ?? "the studio"}.</p>
          <Link href={lesson.studio_href} className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-terracotta-dark" data-testid="try-it-yourself">Try It Yourself</Link>
        </div>)}

      <div className="sv-card p-5 sm:p-6"><Tabs label="Lesson details" items={tabs} /></div>
    </section>
  );
}
