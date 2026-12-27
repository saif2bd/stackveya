/**
 * The trusted origin used in auth emails, or null when it is not set up safely.
 * APP_URL is the stable production origin. On Vercel Preview deployments, fall back to the
 * deployment-specific VERCEL_URL so auth links return to the deployment that initiated sign-up.
 * Plain http is accepted in production mode only for this computer (testing `next start`).
 */
export function trustedAppUrl(env: Record<string, string | undefined> = process.env): string | null {
  const configured = env.APP_URL?.trim() || (env.VERCEL_URL ? `https://${env.VERCEL_URL}` : "http://localhost:3000");
  let url: URL;
  try { url = new URL(configured); } catch { return null; }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) return null;
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (env.NODE_ENV === "production" && url.protocol !== "https:" && !local) return null;
  return url.origin;
}
