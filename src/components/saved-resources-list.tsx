import Link from "next/link";
import { resolveResource } from "@/lib/saved-resources";

export function SavedResourcesList({ items, limit }: { items: { resource_type: string; resource_slug: string }[]; limit?: number }) {
  const resolved = items.map(i => resolveResource(i.resource_type, i.resource_slug)).filter(Boolean).slice(0, limit ?? 300) as { title: string; href: string; label: string }[];
  if (!resolved.length) return <p className="text-sm text-slate-500">Nothing saved yet. Use <strong>Save</strong> on any stage, tool, video, project idea or studio to keep it here.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {resolved.map(r => <li key={r.href}><Link href={r.href} className="flex items-center gap-3 rounded-2xl border border-sand bg-white px-4 py-3 hover:border-terracotta"><span className="rounded-full bg-pale px-2 py-0.5 text-[11px] font-bold text-navy">{r.label}</span><span className="truncate text-sm font-semibold text-navy">{r.title}</span></Link></li>)}
    </ul>
  );
}
