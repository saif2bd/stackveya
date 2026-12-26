"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Circle, RotateCcw, TerminalSquare } from "lucide-react";
import { emptyRepo, graph, missions, run, sanitizeRepo, status, type Repo } from "@/lib/git-sim";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

type Line = { kind: "in" | "out" | "err"; text: string };
const laneColors = ["#A15F49", "#1D2D40", "#5E7D6F", "#B7791F", "#6B4C9A", "#2F6F8F"];
const helpText = `Simulated commands (nothing runs on a real computer):
  git init | status | add <file>|. | commit -m "msg" | log [--oneline] | diff [--staged]
  git branch [name] | branch -d <name> | switch <name> | switch -c <name> | checkout [-b] <name>
  git merge <branch> | merge --abort
Files: ls | cat <file> | touch <file> | edit <file> "new content" | rm <file> | clear`;

export default function GitSimulator() {
  const [repo, setRepo, resetRepo] = useLocalDraft<Repo>("git-sim", emptyRepo);
  const loaded = useArtifactFromUrl("git", a => { const r = sanitizeRepo(a.artifact.content.repo); if (r) setRepo(r); });
  const [lines, setLines] = useState<Line[]>([{ kind: "out", text: "Git simulator ready. Type help to see the commands, or follow the missions." }]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [lines]);

  function exec(cmd: string) {
    const trimmed = cmd.trim().slice(0, 500);
    if (!trimmed) return;
    setHistory(h => [trimmed, ...h].slice(0, 50)); setHIndex(-1); setInput("");
    if (trimmed === "clear") { setLines([]); return; }
    if (trimmed === "help") { setLines(l => [...l, { kind: "in", text: trimmed }, { kind: "out", text: helpText }]); return; }
    const res = run(repo, trimmed);
    setRepo(res.repo);
    setLines(l => [...l, { kind: "in" as const, text: trimmed }, ...(res.output ? [{ kind: res.ok ? "out" as const : "err" as const, text: res.output }] : [])].slice(-300));
  }
  function reset() { if (window.confirm("Start again with an empty folder? Your simulated history will be cleared.")) { resetRepo(); setLines([{ kind: "out", text: "Simulator reset." }]); } }

  const g = graph(repo);
  const s = status(repo);
  const done = missions.filter(m => m.check(repo)).length;
  const current = missions.find(m => !m.check(repo));

  return (
    <div className="space-y-4" data-testid="git-simulator">
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><strong>Simulator.</strong> This models how Git tracks files, commits, branches and merges so you can practise safely. It is not real Git: there is no remote (GitHub), no real hashes and nothing runs on your computer or our server. Use GitHub Desktop or a terminal for your real project.</p>
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-3">
          <div className="overflow-hidden rounded-2xl bg-ink text-white">
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs"><TerminalSquare size={14} aria-hidden="true" />Simulated terminal · branch <strong className="text-peach">{repo.initialised ? repo.head : "—"}</strong>
              <button type="button" onClick={reset} className="ml-auto inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-white/10"><RotateCcw size={12} aria-hidden="true" />Reset</button></div>
            <div className="h-72 overflow-auto p-3 font-mono text-xs leading-5" role="log" aria-live="polite" aria-label="Simulator output" data-testid="git-output">
              {lines.map((l, i) => <pre key={i} className={`whitespace-pre-wrap ${l.kind === "in" ? "text-peach" : l.kind === "err" ? "text-rose-300" : "text-white/90"}`}>{l.kind === "in" ? `$ ${l.text}` : l.text}</pre>)}
              <div ref={endRef} />
            </div>
            <form onSubmit={e => { e.preventDefault(); exec(input); }} className="flex border-t border-white/10">
              <label htmlFor="git-input" className="sr-only">Command</label>
              <span aria-hidden="true" className="px-3 py-2 font-mono text-xs text-peach">$</span>
              <input id="git-input" value={input} onChange={e => setInput(e.target.value)} autoComplete="off" spellCheck={false} maxLength={500} placeholder='git status'
                onKeyDown={e => { if (e.key === "ArrowUp") { e.preventDefault(); const i = Math.min(history.length - 1, hIndex + 1); if (history[i]) { setHIndex(i); setInput(history[i]); } } if (e.key === "ArrowDown") { e.preventDefault(); const i = hIndex - 1; setHIndex(Math.max(-1, i)); setInput(i >= 0 ? history[i] : ""); } }}
                className="min-w-0 flex-1 bg-transparent py-2 pr-3 font-mono text-xs text-white outline-none placeholder:text-white/40 focus-visible:bg-white/5" />
              <button className="px-3 text-xs font-semibold hover:bg-white/10">Run</button>
            </form>
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Quick commands">
            {["git status", "git add .", 'git commit -m "Update"', "git log --oneline", "git branch", "git diff"].map(c => <button key={c} type="button" onClick={() => exec(c)} className="rounded-full border border-sand bg-white px-2.5 py-1 font-mono text-[11px] hover:bg-pale">{c}</button>)}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Area title="Working folder" items={Object.keys(repo.working).sort().map(f => `${f}${s.untracked.includes(f) ? " (untracked)" : s.unstaged.some(x => x.endsWith(` ${f}`)) ? " (modified)" : ""}`)} empty="No files" />
            <Area title="Staging area" items={s.staged} empty="Nothing staged" />
            <Area title={`Commits on ${repo.head}`} items={g.rows.filter(r => r.lane === g.lanes.indexOf(repo.head)).slice(0, 6).map(r => `${r.id} ${r.message}`)} empty="No commits yet" />
          </div>
        </div>

        <aside className="space-y-3">
          <section className="rounded-2xl border border-sand bg-surface p-4" aria-labelledby="git-missions">
            <h2 id="git-missions" className="font-bold text-navy">Missions <span className="text-sm font-normal text-muted">{done}/{missions.length}</span></h2>
            <ol className="mt-2 space-y-2">
              {missions.map(m => { const ok = m.check(repo); const isCurrent = m === current; return (
                <li key={m.id} className={`rounded-xl p-2 text-sm ${isCurrent ? "bg-pale ring-2 ring-terracotta/40" : ""}`} aria-current={isCurrent ? "step" : undefined}>
                  <p className="flex items-center gap-2 font-semibold">{ok ? <CheckCircle2 size={15} className="text-teal-700" aria-label="Done" /> : <Circle size={15} className="text-muted" aria-label="Not done" />}{m.title}</p>
                  {isCurrent && <><p className="mt-1 text-xs">{m.goal}</p><details className="mt-1 text-xs"><summary className="cursor-pointer font-semibold text-terracotta-dark">Hint</summary><code className="mt-1 block whitespace-pre-wrap">{m.hint}</code></details></>}
                </li>); })}
            </ol>
          </section>
          <section className="rounded-2xl border border-sand bg-surface p-4" aria-labelledby="git-graph">
            <h2 id="git-graph" className="font-bold text-navy">Commit graph</h2>
            {g.rows.length === 0 ? <p className="mt-2 text-sm text-muted">Your commits will appear here.</p> : (
              <ol className="mt-2 max-h-72 space-y-1 overflow-auto" aria-label="Commits, newest first">
                {g.rows.map(r => (
                  <li key={r.id} className="flex items-center gap-2 text-xs">
                    <span aria-hidden="true" style={{ marginLeft: r.lane * 14 }} className="inline-block h-3 w-3 shrink-0 rounded-full border-2" ><span className="block h-full w-full rounded-full" style={{ background: laneColors[r.lane % laneColors.length] }} /></span>
                    <code className="text-muted">{r.id}</code><span className="truncate">{r.message}</span>
                    {r.parents.length > 1 && <span className="rounded bg-pale px-1">merge</span>}
                    {r.refs.map(b => <span key={b} className="rounded px-1 font-semibold text-white" style={{ background: laneColors[Math.max(0, g.lanes.indexOf(b)) % laneColors.length] }}>{b === repo.head ? `HEAD → ${b}` : b}</span>)}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
      <SaveToProject tool="git" kind="git-practice" defaultTitle="Git practice" loaded={loaded.loaded} getContent={() => ({ repo, missionsCompleted: done })}
        exports={[{ label: "Command history", filename: "git-history.txt", mime: "text/plain", data: () => [...history].reverse().join("\n") }]} />
    </div>
  );
}

function Area({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <section className="rounded-xl border border-sand bg-white p-3" aria-label={title}>
      <h3 className="text-xs font-bold uppercase tracking-wide text-muted">{title}</h3>
      {items.length ? <ul className="mt-1 space-y-0.5 font-mono text-xs">{items.map(i => <li key={i} className="truncate">{i}</li>)}</ul> : <p className="mt-1 text-xs text-muted">{empty}</p>}
    </section>
  );
}
