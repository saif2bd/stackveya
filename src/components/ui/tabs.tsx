"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/** `aliases`: other hashes (e.g. ids of sections inside the panel, or old anchors) that open this tab. */
export type TabItem = { id: string; label: string; icon?: ReactNode; badge?: string; content: ReactNode; aliases?: string[] };

const subscribeHash = (cb: () => void) => { window.addEventListener("hashchange", cb); return () => window.removeEventListener("hashchange", cb); };

/**
 * Accessible tabs (WAI-ARIA "tabs" pattern, automatic activation):
 * - ←/→ (and Home/End) move between tabs; Tab moves into the panel.
 * - All panels are rendered on the server, so content stays searchable and linkable; inactive panels use `hidden`.
 * - A URL hash equal to a tab id (e.g. #practice) opens that tab, so tabs can be linked to and bookmarked.
 */
export function Tabs({ items, label, defaultTab, className = "" }: { items: TabItem[]; label: string; defaultTab?: string; className?: string }) {
  const base = useId();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  const [chosen, setChosen] = useState<string | null>(null);
  const chosenRef = useRef<string | null>(null);
  const fromHash = items.find(t => t.id === hash || t.aliases?.includes(hash))?.id ?? null;
  const isAlias = !!hash && fromHash !== null && fromHash !== hash;
  // When an alias such as #quiz opened the tab, scroll to that element once the panel is visible.
  useEffect(() => { if (isAlias && !chosenRef.current) document.getElementById(hash)?.scrollIntoView({ block: "start" }); }, [hash, isAlias]);
  const active = chosen ?? fromHash ?? defaultTab ?? items[0]?.id;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = useCallback((id: string, focus = false) => {
    setChosen(id); chosenRef.current = id;
    if (focus) refs.current[id]?.focus();
    try { history.replaceState(null, "", `#${id}`); } catch { /* ignore */ }
  }, []);

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = items.length - 1;
    const to = event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
    if (to < 0) return;
    event.preventDefault();
    select(items[to].id, true);
  }

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className="sv-tablist">
        {items.map((t, i) => (
          <button key={t.id} ref={el => { refs.current[t.id] = el; }} type="button" role="tab" id={`${base}-tab-${t.id}`}
            aria-selected={active === t.id} aria-controls={`${base}-panel-${t.id}`} tabIndex={active === t.id ? 0 : -1}
            onClick={() => select(t.id)} onKeyDown={e => onKeyDown(e, i)} className="sv-tab" data-tab={t.id}>
            {t.icon}<span>{t.label}</span>{t.badge && <span className="sv-tab-badge">{t.badge}</span>}
          </button>
        ))}
      </div>
      {items.map(t => (
        <div key={t.id} role="tabpanel" id={`${base}-panel-${t.id}`} aria-labelledby={`${base}-tab-${t.id}`} hidden={active !== t.id} tabIndex={0} className="sv-tabpanel">
          {t.content}
        </div>
      ))}
    </div>
  );
}
