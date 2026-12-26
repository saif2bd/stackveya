import { createReadStream, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { LOCAL_FILES, localMediaAllowed, MEDIA_ROOT } from "@/lib/lesson-catalogue";
import { SLUG } from "@/lib/lesson-videos";

export const dynamic = "force-dynamic";

/** Streams bundled lesson media from media/lessons/<slug>/ with HTTP Range support (needed for seeking). */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const { slug, file } = await params;
  const entry = LOCAL_FILES[file as keyof typeof LOCAL_FILES];
  if (!localMediaAllowed() || !SLUG.test(slug) || !entry) return new Response("Not found", { status: 404 });
  const path = join(MEDIA_ROOT(), slug, entry[0]);
  if (!existsSync(path)) return new Response("Not found", { status: 404 });
  const size = statSync(path).size;
  const headers: Record<string, string> = { "Content-Type": entry[1], "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, { headers: { ...headers, "Content-Length": String(size) } });
}
