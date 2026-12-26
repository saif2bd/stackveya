import Link from "next/link";
import { cache } from "react";
import { signOut } from "@/app/auth/actions";
import { GraduationCap, LogOut } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { createClient } from "@/lib/supabase/server";
import { BrandMark } from "@/components/site/brand";

/** Roles and email for the signed-in user, fetched once per request. */
const currentUser = cache(async (): Promise<{ roles: string[]; email: string | null }> => {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { roles: [], email: null };
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    return { roles: (data ?? []).map(r => r.role as string), email: user.email ?? null };
  } catch { return { roles: [], email: null }; }
});

export async function WorkspaceShell({ children, title, subtitle, admin, actions }: {
  children: React.ReactNode; title: string; subtitle?: string; admin?: boolean; actions?: React.ReactNode;
}) {
  const { roles, email } = await currentUser();
  const isAdmin = admin ?? roles.includes("admin");
  const isLecturer = roles.includes("lecturer");
  return <div className="min-h-screen bg-cream lg:flex">
    <aside className="bg-navy px-4 py-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-6">
      <div className="flex flex-wrap items-center gap-3 lg:block">
        <BrandMark href="/dashboard" light />
        <AppNav lecturer={isLecturer} admin={isAdmin} email={email} />
      </div>
      <div className="mt-4 hidden flex-col gap-1.5 border-t border-white/10 pt-4 lg:mt-auto lg:flex">
        <Link href="/" className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"><GraduationCap size={16} aria-hidden="true" />Public site</Link>
        <form action={signOut}><button className="inline-flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white"><LogOut size={16} aria-hidden="true" />Sign out</button></form>
      </div>
    </aside>
    <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-9 lg:px-12 lg:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-6">
          <div><h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-[2.1rem]">{title}</h1>{subtitle && <p className="mt-2 max-w-3xl leading-7 text-slate-600">{subtitle}</p>}</div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        <div className="mt-8">{children}</div>
        <form action={signOut} className="mt-12 lg:hidden"><button className="rounded-xl border border-sand px-4 py-2 text-sm font-semibold text-slate-600">Sign out</button></form>
      </div>
    </main>
  </div>;
}
