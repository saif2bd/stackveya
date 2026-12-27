"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/app/auth/actions";
import { AuthLayout } from "@/components/auth-layout";

export function AuthForm({ mode, message, linkError }: { mode: "sign-in" | "sign-up"; message?: string; linkError?: string }) {
  const action = mode === "sign-in" ? signIn : signUp;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const [show, setShow] = useState(false);
  const isSignUp = mode === "sign-up";
  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold tracking-tight">{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">{isSignUp ? "Start learning and building in minutes." : "Sign in to continue your project."}</p>
      {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {linkError && !state.error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{linkError}</p>}
      <form action={formAction} className="mt-7 space-y-4" noValidate={false}>
        {isSignUp && <div><label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-navy">Your name</label><input id="name" name="name" autoComplete="name" required maxLength={80} className="input-field w-full" placeholder="Alex Morgan" /></div>}
        <div><label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-navy">Email address</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="input-field w-full" placeholder="you@university.edu" /></div>
        <div>
          <div className="mb-1.5 flex items-center justify-between"><label htmlFor="password" className="text-sm font-semibold text-navy">Password</label>{!isSignUp && <Link href="/forgot-password" className="text-sm font-semibold text-terracotta-dark hover:underline">Forgot password?</Link>}</div>
          <div className="relative">
            <input id="password" name="password" type={show ? "text" : "password"} autoComplete={isSignUp ? "new-password" : "current-password"} required minLength={isSignUp ? 10 : 1} maxLength={128} aria-describedby={isSignUp ? "pw-help" : undefined} className="input-field w-full !pr-12" placeholder={isSignUp ? "At least 10 characters" : "Your password"} />
            <button type="button" onClick={() => setShow(v => !v)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-pale">{show ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</button>
          </div>
          {isSignUp && <p id="pw-help" className="mt-1.5 text-xs text-slate-500">At least 10 characters. A short sentence works well.</p>}
        </div>
        {state.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{state.error}</p>}
        <button disabled={pending} className="primary-btn w-full justify-center !py-3.5 disabled:cursor-not-allowed disabled:opacity-60">{pending ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">{isSignUp ? "Already have an account?" : "New to StackVeya?"} <Link className="font-semibold text-terracotta-dark hover:underline" href={isSignUp ? "/sign-in" : "/sign-up"}>{isSignUp ? "Sign in" : "Create an account"}</Link></p>
      {isSignUp && <p className="mt-4 rounded-xl bg-pale p-3 text-xs leading-5 text-slate-600"><strong className="text-navy">Lecturers:</strong> create an account here, then ask your StackVeya administrator to turn on lecturer access. Lecturer access is never self-assigned.</p>}
    </AuthLayout>
  );
}
