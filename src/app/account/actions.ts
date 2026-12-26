"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: string; message?: string };

const nameSchema = z.string().trim().min(2, "Use at least 2 characters.").max(80, "Use at most 80 characters.").regex(/^[^<>]*$/, "Do not use < or >.");

export async function updateDisplayName(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = nameSchema.safeParse(formData.get("display_name"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid name." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has ended. Sign in again." };
  const { error } = await supabase.from("profiles").update({ display_name: parsed.data, updated_at: new Date().toISOString() }).eq("id", user.id);
  if (error) return { error: "Could not save your name. Try again." };
  revalidatePath("/account");
  return { message: "Name saved." };
}

/** Changing a password while signed in requires the current password (re-authentication). */
export async function changePassword(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const current = z.string().min(1).max(128).safeParse(formData.get("current_password"));
  const next = z.string().min(10, "Use at least 10 characters.").max(128).safeParse(formData.get("new_password"));
  if (!current.success) return { error: "Enter your current password." };
  if (!next.success) return { error: next.error.issues[0]?.message ?? "Invalid password." };
  if (next.data !== formData.get("confirm_password")) return { error: "The new passwords do not match." };
  if (next.data === current.data) return { error: "Choose a password you have not used for this account." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Your session has ended. Sign in again." };
  const { error: reauth } = await supabase.auth.signInWithPassword({ email: user.email, password: current.data });
  if (reauth) return { error: "Your current password is incorrect." };
  const { error } = await supabase.auth.updateUser({ password: next.data });
  if (error) return { error: error.code === "weak_password" ? "Choose a stronger password." : "Could not change the password. Try again." };
  return { message: "Password changed." };
}

/** Signs out on every device (revokes all refresh tokens for this user). */
export async function signOutEverywhere() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/sign-in?message=" + encodeURIComponent("Signed out on all devices."));
}
