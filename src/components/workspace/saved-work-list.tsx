"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { artifactHref, artifactToolInfo, type ArtifactSummary } from "@/lib/artifacts";
import { deleteArtifact } from "@/app/playground/artifact-actions";

/** Work saved from the Developer Workspace for one milestone: reopen in its editor, or delete (with confirmation). */
export function SavedWorkList({ items, editable }: { items: ArtifactSummary[]; editable: boolean }) {
  const [list, setList] = useState(items);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (list.length === 0) return <p className="text-xs text-slate-500">Nothing saved from the Developer Workspace for this milestone yet.</p>;
  function remove(item: ArtifactSummary) {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    setError(null);
    start(async () => {
      const res = await deleteArtifact(item.id);
      if (res.ok) setList(l => l.filter(x => x.id !== item.id)); else setError(res.error ?? "Could not delete.");
    });
  }
  return (
    <div>
      <ul className="space-y-1.5" aria-label="Saved work">
        {list.map(a => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
            <span className="rounded-full bg-pale px-2 py-0.5 text-[11px] font-bold text-navy">{artifactToolInfo[a.tool].label}</span>
            <span className="min-w-0 flex-1 truncate font-semibold text-navy">{a.title}</span>
            <span className="text-xs text-slate-500">{new Date(a.updated_at).toLocaleDateString()}</span>
            <Link href={artifactHref(a)} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 underline">Open<ExternalLink size={11} aria-hidden="true" /><span className="sr-only"> {a.title}</span></Link>
            {editable && <button type="button" disabled={pending} onClick={() => remove(a)} aria-label={`Delete ${a.title}`} className="rounded p-1 text-slate-400 hover:text-rose-700"><Trash2 size={13} aria-hidden="true" /></button>}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
