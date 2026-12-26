"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({ user_id: z.uuid(), role: z.enum(["lecturer", "admin"]), grant: z.enum(["true", "false"]), q: z.string().max(100).optional() });

export async function setUserRole(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  const back = (k: "message" | "error", v: string) => redirect(`/admin/users?${new URLSearchParams({ ...(parsed.success && parsed.data.q ? { q: parsed.data.q } : {}), [k]: v })}`);
  if (!parsed.success) back("error", "Invalid request.");
  const { user_id, role, grant } = parsed.data!;
  const { error } = await supabase.rpc("admin_set_role", { p_user: user_id, p_role: role, p_grant: grant === "true" });
  if (error) back("error", error.message.includes("own admin") ? "You cannot remove your own admin role." : "Could not change the role. Is migration 0008 applied?");
  revalidatePath("/admin/users");
  back("message", `${role === "admin" ? "Admin" : "Lecturer"} role ${grant === "true" ? "granted" : "removed"}.`);
}
