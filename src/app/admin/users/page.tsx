import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { setUserRole } from "@/app/admin/users/actions";

export const metadata: Metadata = { title: "Users & roles" };
type Row = { user_id: string; email: string; display_name: string | null; roles: string[]; created_at: string; last_sign_in_at: string | null; project_count: number };
const PAGE = 50;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; message?: string; error?: string }> }) {
  const { supabase, user } = await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const page = Math.max(0, Number(sp.page) || 0);
  const { data, error } = await supabase.rpc("admin_list_users", { p_search: q, p_limit: PAGE + 1, p_offset: page * PAGE });
  const rows = ((data ?? []) as Row[]);
  const more = rows.length > PAGE;
  return (
    <WorkspaceShell title="Users & roles" subtitle="Find accounts and grant or remove lecturer and admin roles. Every change is recorded in the audit log." admin>
      {sp.message && <p role="status" className="mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{sp.message}</p>}
      {(sp.error || error) && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{sp.error ?? "User directory unavailable. Apply migration 0008."}</p>}
      <form className="mb-5 flex max-w-xl gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search users</label>
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="q" name="q" defaultValue={q} placeholder="Search by email or name" className="input-field w-full !pl-9" /></div>
        <button className="primary-btn">Search</button>
      </form>
      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <caption className="sr-only">Accounts</caption>
          <thead className="bg-pale text-xs uppercase tracking-wide text-slate-500"><tr><th scope="col" className="px-5 py-3">User</th><th scope="col" className="px-5 py-3">Roles</th><th scope="col" className="px-5 py-3">Projects</th><th scope="col" className="px-5 py-3">Joined</th><th scope="col" className="px-5 py-3">Last sign-in</th><th scope="col" className="px-5 py-3">Change role</th></tr></thead>
          <tbody>
            {rows.slice(0, PAGE).map(r => {
              const isLect = r.roles.includes("lecturer"), isAdm = r.roles.includes("admin"), self = r.user_id === user.id;
              const who = r.display_name || r.email;
              return (
                <tr key={r.user_id} className="border-t border-slate-100 align-top">
                  <th scope="row" className="px-5 py-3 font-normal"><span className="font-semibold text-navy">{r.display_name || "—"}</span><span className="block text-xs text-slate-500">{r.email}</span></th>
                  <td className="px-5 py-3"><span className="flex flex-wrap gap-1"><span className="rounded-full bg-pale px-2 py-0.5 text-[11px] font-bold">student</span>{r.roles.map(x => <span key={x} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${x === "admin" ? "bg-navy text-white" : "bg-terracotta text-white"}`}>{x}</span>)}</span></td>
                  <td className="px-5 py-3">{r.project_count}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{new Date(r.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{r.last_sign_in_at ? new Date(r.last_sign_in_at).toLocaleDateString() : "Never"}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-2">
                      <RoleForm userId={r.user_id} role="lecturer" grant={!isLect} q={q} label={isLect ? "Remove lecturer" : "Make lecturer"} confirm={`${isLect ? "Remove the lecturer role from" : "Give the lecturer role to"} ${who}?`} />
                      {!self && <RoleForm userId={r.user_id} role="admin" grant={!isAdm} q={q} label={isAdm ? "Remove admin" : "Make admin"} confirm={`${isAdm ? "Remove admin rights from" : "Give full admin rights to"} ${who}?`} />}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!rows.length && !error && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No accounts match “{q}”.</td></tr>}
          </tbody>
        </table>
      </div>
      <nav aria-label="Pages" className="mt-4 flex gap-3 text-sm">
        {page > 0 && <Link href={`/admin/users?${new URLSearchParams({ q, page: String(page - 1) })}`} className="font-semibold text-terracotta-dark">← Previous</Link>}
        {more && <Link href={`/admin/users?${new URLSearchParams({ q, page: String(page + 1) })}`} className="font-semibold text-terracotta-dark">Next →</Link>}
      </nav>
    </WorkspaceShell>
  );
}

function RoleForm({ userId, role, grant, q, label, confirm }: { userId: string; role: "lecturer" | "admin"; grant: boolean; q: string; label: string; confirm: string }) {
  return (
    <form action={setUserRole}>
      <input type="hidden" name="user_id" value={userId} /><input type="hidden" name="role" value={role} /><input type="hidden" name="grant" value={String(grant)} />{q && <input type="hidden" name="q" value={q} />}
      <ConfirmSubmit message={confirm} className={`rounded-full px-3 py-1 text-xs font-bold ${grant ? "border border-sand text-navy hover:bg-pale" : "border border-rose-200 text-rose-800 hover:bg-rose-50"}`}>{label}</ConfirmSubmit>
    </form>
  );
}
