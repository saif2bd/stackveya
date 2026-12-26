import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveResource, savedResourceSchema } from "@/lib/saved-resources";

const noStore = { "Cache-Control": "no-store" };

async function context() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return { supabase, user };
  } catch { return { supabase: null as never, user: null }; } // database not configured: behave as signed out
}

export async function GET() {
  const { supabase, user } = await context();
  if (!user) return NextResponse.json({ signedIn: false, items: [] }, { headers: noStore });
  const { data, error } = await supabase.from("saved_resources").select("resource_type,resource_slug").limit(300);
  if (error) return NextResponse.json({ signedIn: true, items: [], unavailable: true }, { headers: noStore });
  return NextResponse.json({ signedIn: true, items: (data ?? []).map(r => `${r.resource_type}:${r.resource_slug}`) }, { headers: noStore });
}

async function mutate(request: Request, kind: "save" | "remove") {
  const { supabase, user } = await context();
  if (!user) return NextResponse.json({ error: "Sign in to save resources." }, { status: 401, headers: noStore });
  const parsed = savedResourceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !resolveResource(parsed.data.type, parsed.data.slug)) return NextResponse.json({ error: "Unknown resource." }, { status: 400, headers: noStore });
  const limited = await supabase.rpc("consume_rate_limit", { p_action: "saved_resources", p_max: 60, p_window_seconds: 60 });
  if (limited.error) return NextResponse.json({ error: limited.error.message.includes("Too many") ? limited.error.message : "Saving is unavailable right now." }, { status: 429, headers: noStore });
  const { error } = kind === "save"
    ? await supabase.from("saved_resources").insert({ resource_type: parsed.data.type, resource_slug: parsed.data.slug })
    : await supabase.from("saved_resources").delete().eq("resource_type", parsed.data.type).eq("resource_slug", parsed.data.slug);
  if (error && !(kind === "save" && error.code === "23505")) return NextResponse.json({ error: error.message.includes("300") ? error.message : "Could not update your saved resources." }, { status: 400, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
export const POST = (request: Request) => mutate(request, "save");
export const DELETE = (request: Request) => mutate(request, "remove");
