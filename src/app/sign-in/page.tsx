import { AuthForm } from "@/components/auth-form";
import { linkErrorMessage } from "@/lib/auth-links";
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ message?: string; error?: string | string[] }> }) {
  const { message, error } = await searchParams;
  return <AuthForm mode="sign-in" message={message} linkError={linkErrorMessage(error)}/>;
}
