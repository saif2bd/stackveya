"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { trustedAppUrl } from "@/lib/app-url";
import { parseEmailLink } from "@/lib/auth-links";
import { createClient } from "@/lib/supabase/server";

// Sign-in accepts any existing password; new passwords must be at least 10 characters
// (the same rule as password reset and change).
const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});
const signUpSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(10).max(128),
  name: z.string().trim().min(1).max(80).regex(/^[^<>]*$/),
});

export type AuthState = { error?: string; message?: string };

const NOT_CONFIGURED = "Accounts are not available yet: this site is not connected to its database. Please contact the administrator.";
const BAD_APP_URL = "This site's address (APP_URL) is not set up correctly, so emails cannot be sent. Please contact the administrator.";
const supabaseConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

function authFailureMessage(action: "sign-in" | "sign-up", error: { code?: string; status?: number }) {
  const code = error.code ?? "unknown_error";
  if (action === "sign-up") {
    if (code === "user_already_exists" || code === "email_exists") return "An account with this email already exists. Sign in or reset your password.";
    if (code === "signup_disabled") return "New registrations are disabled in the authentication settings.";
    if (code === "email_address_invalid") return "This email address is invalid. Check it and try again.";
    if (code === "weak_password") return "Choose a stronger password that meets the password requirements.";
    if (code === "over_email_send_rate_limit") return "Too many registration emails were requested. Wait before trying again, or configure SMTP.";
    if (code === "email_provider_disabled") return "Email/password registration is disabled in the authentication provider settings.";
    return `Registration failed (${code}). Check the Supabase Auth logs for this error.`;
  }
  if (code === "invalid_credentials") return "Email or password is incorrect. Try again or reset your password.";
  if (code === "email_not_confirmed") return "This account still needs email confirmation before signing in.";
  if (code === "user_banned") return "This account is currently disabled. Contact the platform administrator.";
  return `Sign-in failed (${code}). Check the Supabase Auth logs for this error.`;
}

export async function signIn(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter a valid email address and your password." };
  if (!supabaseConfigured()) return { error: NOT_CONFIGURED };
  const limited = await rateLimitAnonymous("sign-in", parsed.data.email);
  if (limited) return { error: limited };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    console.error("[StackVeya auth] sign-in failed", { code: error.code, status: error.status });
    return { error: authFailureMessage("sign-in", error) };
  }
  redirect("/dashboard");
}

export async function signUp(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({ email: formData.get("email"), password: formData.get("password"), name: formData.get("name") });
  if (!parsed.success) return { error: "Enter your name, a valid email and a password of at least 10 characters." };
  if (!supabaseConfigured()) return { error: NOT_CONFIGURED };
  const appUrl = trustedAppUrl();
  if (!appUrl) return { error: BAD_APP_URL };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
      emailRedirectTo: `${appUrl}/auth/callback`,
    },
  });
  if (error) {
    console.error("[StackVeya auth] sign-up failed", { code: error.code, status: error.status });
    return { error: authFailureMessage("sign-up", error) };
  }
  // When email confirmation is disabled for a controlled smoke test, Supabase
  // returns a session immediately. Send the learner straight into the app.
  if (data.session) redirect("/dashboard?message=Account%20created");
  redirect("/sign-in?message=Check%20your%20email%20to%20confirm%20your%20account.");
}

/**
 * Supabase Auth already rate-limits sign-in and email sending per IP on its side. This adds a small
 * per-email limit inside this server instance to slow password guessing against one account.
 * (In-memory: it resets on redeploy and is per instance, so it complements, not replaces, Supabase's limits.)
 */
const attempts = new Map<string, number[]>();
async function rateLimitAnonymous(kind: string, key: string): Promise<string | null> {
  const id = `${kind}:${key.toLowerCase()}`, now = Date.now(), windowMs = 10 * 60 * 1000;
  const recent = (attempts.get(id) ?? []).filter(t => now - t < windowMs);
  if (recent.length >= 10) return "Too many attempts for this account. Wait 10 minutes or reset your password.";
  recent.push(now); attempts.set(id, recent);
  if (attempts.size > 5000) for (const [k, v] of attempts) if (!v.some(t => now - t < windowMs)) attempts.delete(k);
  return null;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

export async function requestPasswordReset(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.email().max(254).safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  if (!supabaseConfigured()) return { error: NOT_CONFIGURED };
  const appUrl = trustedAppUrl();
  if (!appUrl) return { error: BAD_APP_URL };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${appUrl}/auth/callback?next=%2Freset-password`,
  });
  if (error) {
    console.error("[StackVeya auth] password-reset email failed", { code: error.code, status: error.status });
    if (error.status === 429) return { error: "Please wait a minute before asking for another email, then open only the newest one." };
    return { error: "Could not process the request right now. Try again later." };
  }
  // Do not disclose whether an account exists for this email address.
  return { message: "If an account exists, you will receive a password-reset email. Check your inbox and spam folder." };
}

/** Uses the one-time token from an auth email. Runs only when the person presses the button on /auth/confirm. */
export async function confirmEmailLink(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const link = parseEmailLink(formData.get("token_hash") as string | null, formData.get("type") as string | null);
  const recovery = formData.get("type") === "recovery";
  const expired = recovery
    ? "This reset link has expired or was already used. Go back to sign in and choose Forgot password to get a new one."
    : "This confirmation link has expired or was already used. If you already confirmed your email, sign in.";
  if (!link) return { error: expired };
  if (!supabaseConfigured()) return { error: NOT_CONFIGURED };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
  if (error) {
    console.error("[StackVeya auth] email link failed", { code: error.code, status: error.status });
    return { error: error.status === 429 || (error.status ?? 500) >= 500 ? "Could not check this link right now. Wait a minute and try again." : expired };
  }
  redirect(recovery ? "/reset-password" : "/dashboard?message=Email%20confirmed");
}

export async function updatePassword(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const password = z.string().min(10).max(128).safeParse(formData.get("password"));
  const confirmation = formData.get("confirm_password");
  if (!password.success) return { error: "Use a new password of at least 10 characters." };
  if (password.data !== confirmation) return { error: "The passwords do not match." };
  if (!supabaseConfigured()) return { error: NOT_CONFIGURED };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your recovery link is expired or unavailable. Request a new password-reset email." };
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) {
    console.error("[StackVeya auth] password update failed", { code: error.code, status: error.status });
    if (error.code === "same_password") return { error: "This is already your password. Choose a different one, or sign in with it." };
    if (error.code === "weak_password") return { error: "Choose a stronger password." };
    return { error: "Could not change the password. Request a fresh recovery link and try again." };
  }
  // Anyone still signed in with the old password on another device is signed out.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/dashboard?message=Password%20updated");
}
