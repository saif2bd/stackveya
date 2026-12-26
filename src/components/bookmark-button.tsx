"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { ResourceType } from "@/lib/saved-resources";

/** Save / unsave a resource for the signed-in student. Visitors see a sign-in prompt instead. */
let cache: Promise<{ signedIn: boolean; items: string[] }> | null = null;
const load = () => (cache ??= fetch("/api/saved-resources", { cache: "no-store" }).then(r => (r.ok ? r.json() : { signedIn: false, items: [] })).catch(() => ({ signedIn: false, items: [] })));

export function BookmarkButton({ type, slug, title }: { type: ResourceType; slug: string; title: string }) {
  const [state, setState] = useState<"loading" | "anon" | "saved" | "unsaved">("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let off = false;
    if (!/(?:^|;\s*)sb-[^=]*-auth-token/.test(document.cookie)) { Promise.resolve().then(() => { if (!off) setState("anon"); }); return () => { off = true; }; }
    load().then(d => { if (!off) setState(!d.signedIn ? "anon" : d.items.includes(`${type}:${slug}`) ? "saved" : "unsaved"); });
    return () => { off = true; };
  }, [type, slug]);
  async function toggle() {
    setBusy(true); setError(null);
    const save = state !== "saved";
    const r = await fetch("/api/saved-resources", { method: save ? "POST" : "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, slug }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) { setState(save ? "saved" : "unsaved"); cache = null; } else setError((await r?.json().catch(() => null))?.error ?? "Could not save. Try again.");
  }
  if (state === "loading") return <span className="inline-block h-10 w-28" aria-hidden="true" />;
  if (state === "anon") return <Link href="/sign-in" className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-surface px-4 py-2 text-sm font-semibold text-navy hover:border-terracotta"><Bookmark size={15} aria-hidden="true" />Sign in to save</Link>;
  return (
    <span className="inline-flex flex-col">
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={state === "saved"} aria-label={`${state === "saved" ? "Remove" : "Save"} ${title} ${state === "saved" ? "from" : "to"} your saved resources`}
        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition motion-reduce:transition-none ${state === "saved" ? "bg-navy text-white" : "border border-sand bg-surface text-navy hover:border-terracotta"}`}>
        {state === "saved" ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}{state === "saved" ? "Saved" : "Save"}
      </button>
      {error && <span role="alert" className="mt-1 text-xs text-rose-800">{error}</span>}
    </span>
  );
}
