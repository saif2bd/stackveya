"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, X } from "lucide-react";
import type { SearchEntry } from "@/lib/search";

const suggestions = ["Diagram Studio", "ERD", "React", "Requirements", "SQL", "Deploy", "Git", "Stage 4"];

/**
 * Site-wide search (Ctrl/⌘+K or "/"). The index is loaded on first open (code-split), searched in
 * the browser, and covers pages, stages, tools, workspaces, videos, projects and milestones.
 * Accessible combobox pattern inside a modal <dialog> (focus is trapped by the browser; Esc closes).
 */
export function GlobalSearch() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [engine, setEngine] = useState<{ search: (i: SearchEntry[], q: string) => SearchEntry[] } | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const base = useId();

  async function open() {
    dialog.current?.showModal();
    input.current?.focus();
    if (index) return;
    try {
      const m = await import("@/lib/search");
      setIndex(m.buildSearchIndex());
      setEngine({ search: m.searchIndex });
    } catch { setLoadError(true); }
  }
  function close() { dialog.current?.close(); }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !!target.closest(".cm-editor"));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
        if (dialog.current?.open) return;
        e.preventDefault(); void open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const results = useMemo(() => (index && engine ? engine.search(index, query) : []), [index, engine, query]);
  const current = Math.min(active, Math.max(0, results.length - 1));

  function go(entry: SearchEntry | undefined) {
    if (!entry) return;
    close(); setQuery("");
    router.push(entry.href);
  }
  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(results.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[current]); }
  }

  return (
    <>
      <button type="button" onClick={() => void open()} aria-label="Search StackVeya" aria-keyshortcuts="Control+K /" className="grid h-11 w-11 place-items-center rounded-full border border-sand bg-surface text-navy hover:border-terracotta xl:h-10 xl:w-10">
        <Search size={18} aria-hidden="true" />
      </button>
      <dialog ref={dialog} aria-label="Search StackVeya" onClose={() => setActive(0)} onClick={e => { if (e.target === dialog.current) close(); }}
        className="m-0 mx-auto mt-[8vh] w-[min(640px,calc(100vw-1.5rem))] max-w-none rounded-3xl border border-sand bg-surface p-0 text-ink shadow-2xl backdrop:bg-navy/40 backdrop:backdrop-blur-sm">
        <div className="flex items-center gap-3 border-b border-sand px-4">
          <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <input ref={input} value={query} onChange={e => { setQuery(e.target.value); setActive(0); }} onKeyDown={onInputKey}
            role="combobox" aria-expanded={results.length > 0} aria-controls={`${base}-list`} aria-autocomplete="list"
            aria-activedescendant={results.length ? `${base}-opt-${current}` : undefined} aria-label="Search pages, stages, tools and workspaces"
            placeholder="Search stages, tools, workspaces, videos…" maxLength={100} autoComplete="off" spellCheck={false}
            className="min-w-0 flex-1 bg-transparent py-4 text-base text-navy outline-none placeholder:text-muted" />
          <button type="button" onClick={close} aria-label="Close search" className="rounded-full p-1.5 text-muted hover:bg-pale"><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2" tabIndex={0} role="region" aria-label="Search results area">
          {loadError ? <p role="alert" className="p-4 text-sm text-rose-800">Search could not load. Check your connection and try again.</p>
            : !index ? <p role="status" className="p-4 text-sm text-muted">Loading…</p>
            : !query.trim() ? (
              <div className="p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Try</p>
                <ul className="mt-2 flex flex-wrap gap-2">{suggestions.map(s => <li key={s}><button type="button" onClick={() => { setQuery(s); input.current?.focus(); }} className="rounded-full border border-sand bg-white px-3 py-1 text-sm hover:bg-pale">{s}</button></li>)}</ul>
              </div>
            ) : results.length === 0 ? <p role="status" className="p-4 text-sm text-muted">No results for “{query}”. Try a tool name (React), a topic (ERD, API) or a stage number.</p>
            : (
              <ul id={`${base}-list`} role="listbox" aria-label="Search results">
                {results.map((r, i) => (
                  <li key={`${r.type}-${r.href}-${r.title}`} id={`${base}-opt-${i}`} role="option" aria-selected={i === current}
                    onMouseMove={() => setActive(i)} onClick={() => go(r)}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 ${i === current ? "bg-pale" : ""}`}>
                    <span className="w-20 shrink-0 text-[11px] font-bold uppercase tracking-wide text-terracotta-dark">{r.type}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy">{r.title}</span>{r.text && <span className="block truncate text-xs text-muted">{r.text}</span>}</span>
                    {i === current && <CornerDownLeft size={15} className="shrink-0 text-muted" aria-hidden="true" />}
                  </li>
                ))}
              </ul>
            )}
          <p className="sr-only" role="status" aria-live="polite">{query.trim() && index ? `${results.length} result${results.length === 1 ? "" : "s"}` : ""}</p>
        </div>
        <p className="border-t border-sand px-4 py-2 text-[11px] text-muted">↑ ↓ to move · Enter to open · Esc to close</p>
      </dialog>
    </>
  );
}
