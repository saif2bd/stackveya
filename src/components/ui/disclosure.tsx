import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Progressive disclosure built on native <details>/<summary>: keyboard and screen-reader support
 * come from the browser, content is in the HTML (find-in-page works), and it needs no JavaScript.
 * Use it for secondary detail only — never for essential instructions, warnings or navigation.
 */
export function Disclosure({ title, hint, children, defaultOpen = false, id, className = "" }: {
  title: ReactNode; hint?: ReactNode; children: ReactNode; defaultOpen?: boolean; id?: string; className?: string;
}) {
  return (
    <details id={id} open={defaultOpen} className={`sv-disclosure ${className}`}>
      <summary>
        <span className="min-w-0"><span className="block font-bold text-navy">{title}</span>{hint && <span className="mt-0.5 block text-sm font-normal text-muted">{hint}</span>}</span>
        <ChevronDown size={18} aria-hidden="true" className="sv-disclosure-icon shrink-0 text-muted" />
      </summary>
      <div className="sv-disclosure-body">{children}</div>
    </details>
  );
}
