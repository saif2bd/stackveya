"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmEmailLink, type AuthState } from "@/app/auth/actions";
import { AuthLayout } from "@/components/auth-layout";
import type { EmailLink } from "@/lib/auth-links";

export function ConfirmLinkForm({ link }: { link: EmailLink }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(confirmEmailLink, {});
  const recovery = link.type === "recovery";
  return <AuthLayout><div>
    <p className="text-xs font-bold uppercase tracking-widest text-terracotta-dark">{recovery ? "Account recovery" : "Almost done"}</p>
    <h1 className="mt-2 text-3xl font-bold">{recovery ? "Reset your password" : "Confirm your email"}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">{recovery ? "Continue to choose a new password for your account." : "Confirm your email address to start using StackVeya."}</p>
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="token_hash" value={link.tokenHash}/><input type="hidden" name="type" value={link.type}/>
      {state.error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending} className="primary-btn w-full disabled:opacity-50">{pending ? "Please wait…" : recovery ? "Choose a new password" : "Confirm my email"}</button>
    </form>
    <Link href="/sign-in" className="mt-6 inline-block text-sm font-semibold text-terracotta-dark">← Back to sign in</Link>
  </div></AuthLayout>;
}
