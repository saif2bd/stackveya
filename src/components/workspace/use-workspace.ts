"use client";

import { useEffect, useRef, useState } from "react";
import type { Artifact, ArtifactTool } from "@/lib/artifacts";

/**
 * Local draft that survives reloads in this browser only (localStorage). Tools using it are
 * client-only (loaded with ssr:false), so reading storage in the initializer is safe.
 */
export function useLocalDraft<T>(key: string, initial: () => T): [T, (v: T | ((p: T) => T)) => void, () => void] {
  const storageKey = `stackveya:draft:${key}`;
  const [value, setValue] = useState<T>(() => {
    try { const raw = window.localStorage.getItem(storageKey); if (raw) return JSON.parse(raw) as T; } catch { /* ignore */ }
    return initial();
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = window.setTimeout(() => { try { window.localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* quota or privacy mode */ } }, 400);
    return () => window.clearTimeout(t);
  }, [storageKey, value]);
  const reset = () => { try { window.localStorage.removeItem(storageKey); } catch { /* ignore */ } setValue(initial()); };
  return [value, setValue, reset];
}

export type LoadedArtifact = { artifact: Artifact; readOnly: boolean };

/** Opens saved work when the URL has ?artifact=<id> (from the PBL Workspace). */
export function useArtifactFromUrl(tool: ArtifactTool, onLoad: (a: LoadedArtifact) => void) {
  const [state, setState] = useState<{ status: "idle" | "loading" | "loaded" | "error"; error?: string; loaded?: LoadedArtifact }>(() => {
    const id = new URLSearchParams(window.location.search).get("artifact");
    return { status: id && /^[0-9a-f-]{36}$/i.test(id) ? "loading" : "idle" };
  });
  const callback = useRef(onLoad);
  useEffect(() => { callback.current = onLoad; });
  useEffect(() => {
    if (state.status !== "loading") return;
    const id = new URLSearchParams(window.location.search).get("artifact")!;
    let cancelled = false;
    fetch(`/api/artifacts/${id}`, { cache: "no-store" })
      .then(async r => ({ ok: r.ok, body: await r.json() as { artifact?: Artifact; readOnly?: boolean; error?: string } }))
      .then(({ ok, body }) => {
        if (cancelled) return;
        if (!ok || !body.artifact) { setState({ status: "error", error: body.error ?? "Could not open the saved item." }); return; }
        if (body.artifact.tool !== tool) { setState({ status: "error", error: "That saved item belongs to another tool." }); return; }
        const loaded = { artifact: body.artifact, readOnly: !!body.readOnly };
        callback.current(loaded);
        setState({ status: "loaded", loaded });
      })
      .catch(() => { if (!cancelled) setState({ status: "error", error: "Could not open the saved item." }); });
    return () => { cancelled = true; };
  }, [state.status, tool]);
  return state;
}
