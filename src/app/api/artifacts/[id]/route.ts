import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Returns one saved workspace item if RLS lets the signed-in user read it (owner, or the class lecturer). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404, headers });
  let supabase;
  try { supabase = await createClient(); } catch { return NextResponse.json({ error: "Unavailable" }, { status: 503, headers }); }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to open saved work." }, { status: 401, headers });
  const { data } = await supabase.from("workspace_artifacts")
    .select("id,user_id,project_id,milestone_key,tool,kind,title,content,updated_at").eq("id", id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404, headers });
  return NextResponse.json({ artifact: data, readOnly: data.user_id !== user.id }, { headers });
}
