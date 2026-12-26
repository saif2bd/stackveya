"use client";

import { useActionState } from "react";
import { changePassword, updateDisplayName, type AccountState } from "@/app/account/actions";

function Status({ state }: { state: AccountState }) {
  if (state.error) return <p role="alert" className="mt-2 text-sm text-rose-800">{state.error}</p>;
  if (state.message) return <p role="status" className="mt-2 text-sm text-teal-800">{state.message}</p>;
  return null;
}

export function NameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(updateDisplayName, {});
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="display_name" className="text-sm font-semibold text-navy">Display name</label>
      <div className="flex flex-wrap gap-2"><input id="display_name" name="display_name" defaultValue={current} maxLength={80} required autoComplete="name" className="input-field min-w-0 flex-1" />
        <button disabled={pending} className="primary-btn">{pending ? "Saving…" : "Save"}</button></div>
      <p className="text-xs text-slate-500">Shown to lecturers in classes you join.</p>
      <Status state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <div><label htmlFor="current_password" className="text-sm font-semibold text-navy">Current password</label><input id="current_password" name="current_password" type="password" required autoComplete="current-password" className="input-field mt-1 w-full" /></div>
      <div><label htmlFor="new_password" className="text-sm font-semibold text-navy">New password</label><input id="new_password" name="new_password" type="password" required minLength={10} autoComplete="new-password" aria-describedby="pw-hint" className="input-field mt-1 w-full" /></div>
      <div><label htmlFor="confirm_password" className="text-sm font-semibold text-navy">Confirm new password</label><input id="confirm_password" name="confirm_password" type="password" required minLength={10} autoComplete="new-password" className="input-field mt-1 w-full" /></div>
      <p id="pw-hint" className="text-xs text-slate-500 sm:col-span-3">At least 10 characters. A long passphrase is easier to remember and harder to guess.</p>
      <div className="sm:col-span-3"><button disabled={pending} className="primary-btn">{pending ? "Changing…" : "Change password"}</button><Status state={state} /></div>
    </form>
  );
}
