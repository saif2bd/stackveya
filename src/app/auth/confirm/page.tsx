import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmLinkForm } from "@/components/confirm-link-form";
import { linkFailurePath, parseEmailLink } from "@/lib/auth-links";

// The address holds a one-time token: keep it out of search engines and away from other sites.
export const metadata: Metadata = { title: "Continue", robots: { index: false, follow: false }, referrer: "same-origin" };

export default async function ConfirmLinkPage({ searchParams }: { searchParams: Promise<{ token_hash?: string | string[]; type?: string | string[] }> }) {
  const { token_hash, type } = await searchParams;
  const link = parseEmailLink(token_hash, type);
  if (!link) redirect(linkFailurePath(type === "recovery"));
  return <ConfirmLinkForm link={link}/>;
}
