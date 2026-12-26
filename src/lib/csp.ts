import { allowedFrameOrigins } from "../content/tool-integrations";

/**
 * Content-Security-Policy for every page. Deliberately narrow: it restricts which
 * origins may be framed (frame-src), forbids framing StackVeya itself, plugins and
 * <base> hijacking. Script/style/connect directives are NOT set here because
 * Next.js inline bootstrapping would need nonces; adding them requires a tested
 * nonce setup (see docs/TOOL_PLAYGROUND.md, "CSP").
 * Uses a relative import because next.config.ts does not resolve the "@/" alias.
 */
/** Origins lesson videos may stream from: the Supabase project (Storage signed URLs) and an optional R2 public bucket. */
export function mediaOrigins(env: Record<string, string | undefined> = process.env): string[] {
  const out: string[] = [];
  for (const raw of [env.NEXT_PUBLIC_SUPABASE_URL, env.LESSON_MEDIA_R2_PUBLIC_URL]) {
    try { const u = new URL(raw ?? ""); if (u.protocol === "https:") out.push(u.origin); } catch { /* not configured */ }
  }
  return [...new Set(out)];
}

export function contentSecurityPolicy(env: Record<string, string | undefined> = process.env): string {
  return [
    `frame-src 'self' ${allowedFrameOrigins.join(" ")}`,
    ["media-src 'self' data: blob:", ...mediaOrigins(env)].join(" "),
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
  ].join("; ");
}
