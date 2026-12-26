"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

/**
 * Hero buttons. Everyone first sees "Start Learning" (sign-up / onboarding). If a Supabase session
 * cookie exists, we ask our own /api/my-projects whether the visitor is signed in and switch the
 * primary button to "Continue Learning" (dashboard). No third-party request, no secrets in the browser.
 */
export function HeroActions() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!/(?:^|;\s*)sb-[^=]*-auth-token/.test(document.cookie)) return;
    let cancelled = false;
    fetch("/api/my-projects", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then((d: { signedIn?: boolean } | null) => { if (!cancelled && d?.signedIn) setSignedIn(true); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  return (
    <div className="mt-9 flex flex-wrap justify-center gap-3">
      {signedIn
        ? <Link href="/dashboard" className="btn-primary">Continue Learning <ArrowRight size={18} aria-hidden="true" /></Link>
        : <Link href="/sign-up" className="btn-primary">Start Learning <ArrowRight size={18} aria-hidden="true" /></Link>}
      <Link href="/playground" className="btn-tertiary">Explore Workspace</Link>
    </div>
  );
}
