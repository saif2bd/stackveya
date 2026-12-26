"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookMarked, BookOpen, Bot, ClipboardList, FolderPlus, LayoutDashboard, Map, Menu, ScrollText, Settings, ShieldCheck, SquareTerminal, Users, Wrench, X, Clapperboard } from "lucide-react";

type Item = { href: string; label: string; icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>; match?: string };
const groups = (lecturer: boolean, admin: boolean): { title: string; items: Item[] }[] => [
  { title: "Learn", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/learning-path", label: "Learning Path", icon: Map },
    { href: "/learn", label: "Lesson library", icon: BookOpen },
    { href: "/tools", label: "Tool Library", icon: Wrench },
  ] },
  { title: "Build", items: [
    { href: "/playground", label: "Developer Workspace", icon: SquareTerminal },
    { href: "/projects/new", label: "New project", icon: FolderPlus },
    { href: "/assignments", label: "Assignments", icon: ClipboardList },
  ] },
  { title: "AI", items: [
    { href: "/assistant", label: "AI Assistant", icon: Bot },
    { href: "/journal", label: "AI Usage Journal", icon: BookMarked },
  ] },
  ...(lecturer ? [{ title: "Teaching", items: [{ href: "/lecturer", label: "My classes", icon: Users }] }] : []),
  ...(admin ? [{ title: "Admin", items: [
    { href: "/admin", label: "Content & reports", icon: ShieldCheck, match: "/admin$" },
    { href: "/admin/users", label: "Users & roles", icon: Users },
    { href: "/admin/videos", label: "Video lessons", icon: Clapperboard },
    { href: "/admin/audit", label: "Audit log", icon: ScrollText },
  ] }] : []),
  { title: "Account", items: [{ href: "/account", label: "Settings", icon: Settings }] },
];

export function AppNav({ lecturer, admin, email }: { lecturer: boolean; admin: boolean; email: string | null }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const active = (it: Item) => (it.match ? new RegExp(`^${it.match}`).test(pathname) : pathname === it.href || pathname.startsWith(`${it.href}/`));
  return (
    <>
      <button type="button" onClick={() => setOpenOn(open ? null : pathname)} aria-expanded={open} aria-controls="app-nav" className="ml-auto grid h-10 w-10 place-items-center rounded-xl border border-white/15 text-white lg:hidden">
        {open ? <X size={18} aria-hidden={true} /> : <Menu size={18} aria-hidden={true} />}<span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <nav id="app-nav" aria-label="App navigation" className={`${open ? "block" : "hidden"} w-full lg:mt-8 lg:block`}>
        {groups(lecturer, admin).map(g => (
          <div key={g.title} className="mt-4 first:mt-3 lg:first:mt-0">
            <p className="px-3 text-[11px] font-bold uppercase tracking-[.14em] text-white/40">{g.title}</p>
            <ul className="mt-1.5 space-y-0.5">
              {g.items.map(it => { const on = active(it); return (
                <li key={it.href}><Link href={it.href} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition motion-reduce:transition-none ${on ? "bg-white text-navy shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                  <it.icon size={17} aria-hidden={true} />{it.label}</Link></li>
              ); })}
            </ul>
          </div>
        ))}
        {email && <p className="mt-6 truncate px-3 text-xs text-white/45" title={email}>{email}</p>}
      </nav>
    </>
  );
}
