import { redirect } from "next/navigation";
import { RecoveryForm } from "@/components/recovery-form";
import { createClient } from "@/lib/supabase/server";

export default async function ResetPasswordPage() {
  // Without the session from a reset link, saving would fail only after the person typed a new password.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/forgot-password?error=reset-needed");
  }
  return <RecoveryForm mode="update"/>;
}
