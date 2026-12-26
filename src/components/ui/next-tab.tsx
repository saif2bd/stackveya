"use client";

import { ArrowRight } from "lucide-react";

/** "Next" button at the end of a tab panel: activates the named tab (via its hash) and moves focus to it. */
export function NextTab({ to, label }: { to: string; label: string }) {
  return (
    <div className="flex justify-end">
      <button type="button" className="btn-tertiary !py-2.5 text-sm" onClick={() => {
        const tab = document.querySelector<HTMLButtonElement>(`[role="tab"][data-tab="${to}"]`);
        tab?.click(); tab?.focus(); tab?.scrollIntoView({ block: "nearest" });
      }}>{label}<ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  );
}
