"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Old links such as /playground#sql (bookmarks, earlier releases) open the tool's own page. Query strings are kept (e.g. Figma project context). */
const targets: Record<string, string> = { "#code": "/playground/stackblitz", "#sql": "/playground/sql", "#figma": "/playground/figma" };
export function LegacyHashRedirect() {
  const router = useRouter();
  useEffect(() => {
    const to = targets[window.location.hash];
    if (to) router.replace(`${to}${window.location.search}`);
  }, [router]);
  return null;
}
