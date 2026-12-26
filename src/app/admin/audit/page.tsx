import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";

export const metadata: Metadata = { title: "Audit log" };
const PAGE = 100;

export default async function AuditLog({ searchParams }: { searchParams: Promise<{ action?: string; page?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(0, Number(sp.page) || 0);
  const action = /^[A-Z_]{2,40}$/.test(sp.action ?? "") ? sp.action! : "";
  let query = supabase.from("admin_audit_events").select("id,actor_user_id,action,entity_type,entity_id,metadata,created_at").order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE);
  if (action) query = query.eq("action", action);
  const { data, error } = await query;
  const rows = data ?? [];
  const actions = ["GRANT_LECTURER", "REVOKE_LECTURER", "GRANT_ADMIN", "REVOKE_ADMIN", "LESSON_VIDEO_PUBLISHED", "LESSON_VIDEO_REPLACE_MEDIA"];
  return (
    <WorkspaceShell title="Audit log" subtitle="Administrative changes: role changes, content publishing and other admin actions, newest first." admin>
      <nav aria-label="Filter by action" className="mb-4 flex flex-wrap gap-2 text-xs">
        <Link href="/admin/audit" aria-current={!action ? "page" : undefined} className={`rounded-full px-3 py-1 font-bold ${!action ? "bg-navy text-white" : "border border-sand"}`}>All</Link>
        {actions.map(a => <Link key={a} href={`/admin/audit?action=${a}`} aria-current={action === a ? "page" : undefined} className={`rounded-full px-3 py-1 font-bold ${action === a ? "bg-navy text-white" : "border border-sand"}`}>{a.replaceAll("_", " ").toLowerCase()}</Link>)}
      </nav>
      {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">The audit log could not be loaded.</p>}
      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Audit events</caption>
          <thead className="bg-pale text-xs uppercase tracking-wide text-slate-500"><tr><th scope="col" className="px-5 py-3">When</th><th scope="col" className="px-5 py-3">Action</th><th scope="col" className="px-5 py-3">Entity</th><th scope="col" className="px-5 py-3">Actor</th><th scope="col" className="px-5 py-3">Details</th></tr></thead>
          <tbody>
            {rows.slice(0, PAGE).map(r => (
              <tr key={r.id} className="border-t border-slate-100 align-top">
                <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-navy">{r.action}</td>
                <td className="px-5 py-3 text-xs">{r.entity_type}{r.entity_id && <span className="block font-mono text-slate-500">{String(r.entity_id).slice(0, 8)}…</span>}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-500">{r.actor_user_id ? `${String(r.actor_user_id).slice(0, 8)}…` : "system"}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-500">{r.metadata && Object.keys(r.metadata).length ? JSON.stringify(r.metadata).slice(0, 120) : "—"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No audit events yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <nav aria-label="Pages" className="mt-4 flex gap-3 text-sm">
        {page > 0 && <Link href={`/admin/audit?${new URLSearchParams({ ...(action ? { action } : {}), page: String(page - 1) })}`} className="font-semibold text-terracotta-dark">← Newer</Link>}
        {rows.length > PAGE && <Link href={`/admin/audit?${new URLSearchParams({ ...(action ? { action } : {}), page: String(page + 1) })}`} className="font-semibold text-terracotta-dark">Older →</Link>}
      </nav>
    </WorkspaceShell>
  );
}
