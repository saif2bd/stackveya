"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, updatePassword } from "@/app/auth/actions";
import { AuthLayout } from "@/components/auth-layout";

export function RecoveryForm({ mode, linkError }: { mode: "request" | "update"; linkError?: string }) {
  const [state, action, pending] = useActionState(mode === "request" ? requestPasswordReset : updatePassword, {});
  const error = state.error ?? (state.message ? undefined : linkError);
  const isRequest = mode === "request";
  return <AuthLayout><div>
    <Link href="/sign-in" className="text-sm font-semibold text-terracotta-dark">← Back to sign in</Link><p className="mt-8 text-xs font-bold uppercase tracking-widest text-terracotta-dark">Account recovery</p><h1 className="mt-2 text-3xl font-bold">{isRequest ? "Reset your password" : "Choose a new password"}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">{isRequest ? "Enter your account email. If a matching account exists, we’ll send a recovery link." : "Enter a new password of at least 10 characters."}</p>
    <form action={action} className="mt-7 space-y-4">{isRequest ? <div><label className="block text-sm font-semibold" htmlFor="recovery-email">Email address</label><input className="input-field mt-1 w-full" id="recovery-email" name="email" type="email" autoComplete="email" maxLength={254} required/></div> : <><div><label className="block text-sm font-semibold" htmlFor="new-password">New password</label><input className="input-field mt-1 w-full" id="new-password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required/></div><div><label className="block text-sm font-semibold" htmlFor="confirm-password">Confirm password</label><input className="input-field mt-1 w-full" id="confirm-password" name="confirm_password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required/></div></>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      {state.message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{state.message}</p>}
      <button disabled={pending} className="primary-btn w-full disabled:opacity-50">{pending ? "Please wait…" : isRequest ? "Send recovery email" : "Save new password"}</button></form>
  </div></AuthLayout>;
}
