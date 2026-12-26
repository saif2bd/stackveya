import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, KeyRound, LogOut, Settings2, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";
import { NameForm, PasswordForm } from "@/app/account/account-forms";
import { signOutEverywhere } from "@/app/account/actions";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { SavedResourcesList } from "@/components/saved-resources-list";

export const metadata: Metadata = { title: "Account settings" };

export default async function AccountPage() {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, { data: roleRows }, { data: saved }] = await Promise.all([
    supabase.from("profiles").select("display_name,experience_level,created_at").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("saved_resources").select("resource_type,resource_slug,created_at").order("created_at", { ascending: false }).limit(300),
  ]);
  const roles = ["student", ...(roleRows ?? []).map(r => r.role as string)];
  return (
    <WorkspaceShell title="Account settings" subtitle="Your profile, sign-in security and saved resources.">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section aria-labelledby="profile-h" className="sv-card p-6">
            <h2 id="profile-h" className="flex items-center gap-2 text-lg font-bold"><UserRound size={19} className="text-terracotta-dark" aria-hidden="true" />Profile</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Email</dt><dd className="font-semibold text-navy">{user.email}</dd></div>
              <div><dt className="text-slate-500">Roles</dt><dd className="mt-0.5 flex flex-wrap gap-1">{roles.map(r => <span key={r} className="rounded-full bg-pale px-2.5 py-0.5 text-xs font-bold capitalize text-navy">{r}</span>)}</dd></div>
              <div><dt className="text-slate-500">Email verified</dt><dd className="font-semibold text-navy">{user.email_confirmed_at ? "Yes" : "Not yet — check your inbox"}</dd></div>
              <div><dt className="text-slate-500">Member since</dt><dd className="font-semibold text-navy">{new Date(user.created_at).toLocaleDateString()}</dd></div>
            </dl>
            <div className="mt-5 border-t border-sand pt-5"><NameForm current={profile?.display_name ?? ""} /></div>
          </section>
          <section aria-labelledby="security-h" className="sv-card p-6">
            <h2 id="security-h" className="flex items-center gap-2 text-lg font-bold"><KeyRound size={19} className="text-terracotta-dark" aria-hidden="true" />Password</h2>
            <div className="mt-4"><PasswordForm /></div>
          </section>
          <section aria-labelledby="saved-h" className="sv-card p-6">
            <h2 id="saved-h" className="flex items-center gap-2 text-lg font-bold"><Bookmark size={19} className="text-terracotta-dark" aria-hidden="true" />Saved resources</h2>
            <div className="mt-4"><SavedResourcesList items={saved ?? []} /></div>
          </section>
        </div>
        <aside className="space-y-4">
          <div className="sv-card p-5"><h2 className="flex items-center gap-2 font-bold"><Settings2 size={17} aria-hidden="true" />Learning preferences</h2><p className="mt-1 text-sm text-slate-600">Experience level, goals and weekly time.</p><Link href="/onboarding" className="mt-3 inline-block text-sm font-semibold text-terracotta-dark underline">Edit preferences</Link></div>
          <div className="sv-card p-5"><h2 className="flex items-center gap-2 font-bold"><LogOut size={17} aria-hidden="true" />Sessions</h2><p className="mt-1 text-sm text-slate-600">Lost a device or used a shared computer? Sign out everywhere.</p>
            <form action={signOutEverywhere} className="mt-3"><ConfirmSubmit message="Sign out on every device, including this one?" className="rounded-xl border border-sand px-4 py-2 text-sm font-semibold text-navy hover:bg-pale">Sign out on all devices</ConfirmSubmit></form></div>
        </aside>
      </div>
    </WorkspaceShell>
  );
}
