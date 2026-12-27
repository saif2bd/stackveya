import { RecoveryForm } from "@/components/recovery-form";
import { linkErrorMessage } from "@/lib/auth-links";
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const { error } = await searchParams;
  return <RecoveryForm mode="request" linkError={linkErrorMessage(error)}/>;
}
