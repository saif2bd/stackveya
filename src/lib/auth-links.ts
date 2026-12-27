/**
 * Links in Supabase auth emails (confirm sign-up, reset password).
 * The email templates send a one-time `token_hash`, which works in any browser or device.
 * The older `code` links only work in the browser that asked for the email.
 */
export type EmailLinkType = "recovery" | "email";
export type EmailLink = { tokenHash: string; type: EmailLinkType };

type Param = string | string[] | null | undefined;

export function parseEmailLink(tokenHash: Param, type: Param): EmailLink | null {
  if (typeof tokenHash !== "string" || !/^[A-Za-z0-9_-]{16,256}$/.test(tokenHash)) return null;
  if (type !== "recovery" && type !== "email") return null;
  return { tokenHash, type };
}

/** Fixed messages, chosen by a short code in the URL, so a crafted link cannot show its own text. */
const LINK_ERRORS = {
  "reset-expired": "This reset link has expired or was already used. Enter your email to get a new one.",
  "reset-browser": "This reset link was opened in a different browser from the one that asked for it. Enter your email here, then open the new link in this browser.",
  "reset-needed": "To choose a new password, first enter your email and open the newest link we send you.",
  "confirm-expired": "This confirmation link has expired or was already used. If you already confirmed your email, sign in. If not, create your account again to get a new link.",
  "confirm-browser": "We could not sign you in automatically because the link was opened in a different browser. Your email should now be confirmed, so sign in with your password.",
} as const;
export type LinkErrorCode = keyof typeof LINK_ERRORS;

export function linkErrorMessage(code: Param): string | undefined {
  return typeof code === "string" && Object.hasOwn(LINK_ERRORS, code) ? LINK_ERRORS[code as LinkErrorCode] : undefined;
}

/** Where to send someone whose link could not be used, with the reason. */
export function linkFailurePath(recovery: boolean, authErrorCode?: string): string {
  const reason = authErrorCode === "pkce_code_verifier_not_found" || authErrorCode === "bad_code_verifier" ? "browser" : "expired";
  return recovery ? `/forgot-password?error=reset-${reason}` : `/sign-in?error=confirm-${reason}`;
}
