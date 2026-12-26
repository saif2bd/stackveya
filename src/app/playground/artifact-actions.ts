"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { artifactInputSchema, MAX_ARTIFACTS_PER_PROJECT, type ArtifactInput } from "@/lib/artifacts";

export type SaveArtifactResult = { ok: true; id: string; workspaceUrl: string; message: string } | { ok: false; error: string };

/**
 * Saves (creates or updates) Developer Workspace work to one of the signed-in learner's projects.
 * Ownership is checked here and again by RLS + the composite (project_id, user_id) foreign key (migration 0007).
 * Content is stored as JSON and never rendered as HTML without sanitising.
 */
export async function saveArtifact(input: ArtifactInput): Promise<SaveArtifactResult> {
  const parsed = artifactInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the project, milestone and title." };
  let supabase;
  try { supabase = await createClient(); } catch { return { ok: false, error: "Saving is unavailable: StackVeya is not connected to its database." }; }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to save work to a project." };
  const { id, project_id, milestone_key, tool, kind, title, content } = parsed.data;
  // 30 saves per minute per user (migration 0008). Without the function (older database) saving still works.
  const limit = await supabase.rpc("consume_rate_limit", { p_action: "workspace_save", p_max: 30, p_window_seconds: 60 });
  if (limit.error && /too many/i.test(limit.error.message)) return { ok: false, error: limit.error.message };

  const { data: project } = await supabase.from("projects").select("id").eq("id", project_id).eq("user_id", user.id).maybeSingle();
  if (!project) return { ok: false, error: "That project was not found in your account." };

  const now = new Date().toISOString();
  if (id) {
    const { data, error } = await supabase.from("workspace_artifacts")
      .update({ milestone_key, title, content, updated_at: now })
      .eq("id", id).eq("user_id", user.id).eq("project_id", project_id).eq("tool", tool)
      .select("id").maybeSingle();
    if (error || !data) return { ok: false, error: "Could not update this saved item. It may have been deleted, or it belongs to another project." };
  } else {
    const { count } = await supabase.from("workspace_artifacts").select("id", { count: "exact", head: true }).eq("project_id", project_id);
    if ((count ?? 0) >= MAX_ARTIFACTS_PER_PROJECT) return { ok: false, error: `This project already has ${MAX_ARTIFACTS_PER_PROJECT} saved items. Delete some in the PBL Workspace first.` };
    const { data, error } = await supabase.from("workspace_artifacts")
      .insert({ user_id: user.id, project_id, milestone_key, tool, kind, title, content })
      .select("id").single();
    if (error || !data) return { ok: false, error: "Could not save. Please try again." };
    revalidatePath(`/projects/${project_id}/workspace`);
    return { ok: true, id: data.id, workspaceUrl: `/projects/${project_id}/workspace#${milestone_key}`, message: "Saved to your PBL Workspace." };
  }
  revalidatePath(`/projects/${project_id}/workspace`);
  return { ok: true, id, workspaceUrl: `/projects/${project_id}/workspace#${milestone_key}`, message: "Saved changes." };
}

export async function deleteArtifact(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Unknown item." };
  let supabase;
  try { supabase = await createClient(); } catch { return { ok: false, error: "Database unavailable." }; }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in first." };
  const { data, error } = await supabase.from("workspace_artifacts").delete().eq("id", id).eq("user_id", user.id).select("project_id").maybeSingle();
  if (error || !data) return { ok: false, error: "Could not delete this item." };
  revalidatePath(`/projects/${data.project_id}/workspace`);
  return { ok: true };
}
