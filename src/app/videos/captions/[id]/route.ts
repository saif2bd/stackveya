import { publishedCaptions } from "@/lib/lesson-videos-server";

/** Same-origin WebVTT for <track>: no cross-origin captions, no CORS setup needed. */
export const revalidate = 300;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const vtt = await publishedCaptions(id);
  if (!vtt) return new Response("Not found", { status: 404 });
  return new Response(vtt, { headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
