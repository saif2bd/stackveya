import { NextResponse, type NextRequest } from "next/server";
import { linkFailurePath, parseEmailLink } from "@/lib/auth-links";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  // Email links: show a button first, because mail scanners open links and would use up the one-time token.
  const link = parseEmailLink(searchParams.get("token_hash"), searchParams.get("type"));
  if (link) return NextResponse.redirect(new URL(`/auth/confirm?${new URLSearchParams({ token_hash: link.tokenHash, type: link.type })}`, origin));

  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";
  // URL normalization also catches backslash-based protocol-relative redirects.
  const candidate = new URL(next, origin);
  const safeNext = next.startsWith("/") && candidate.origin === origin ? candidate : new URL("/dashboard", origin);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  let errorCode = searchParams.get("error_code") ?? undefined;
  if (code && configured) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(safeNext);
    errorCode = error.code;
    console.error("[StackVeya auth] email link failed", { code: error.code, status: error.status });
  }
  return NextResponse.redirect(new URL(linkFailurePath(safeNext.pathname === "/reset-password", errorCode), origin));
}
