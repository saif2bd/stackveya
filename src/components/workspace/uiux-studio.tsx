"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Copy, Eye, Monitor, MousePointer2, Plus, Smartphone, Trash2, TriangleAlert } from "lucide-react";
import { toPng } from "html-to-image";
import {
  blankUiux, elementInfo, elementTypes, fit, frameSize, GRID, makeElement, MAX_ELEMENTS, MAX_SCREENS, newScreen, nextY, prototypeIssues,
  sanitizeUiux, uid, uiuxTemplates, type El, type ElType, type Screen, type UiuxDoc,
} from "@/lib/uiux";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft } from "@/components/workspace/use-workspace";

type Drag = { id: string; mode: "move" | "resize"; startX: number; startY: number; orig: El } | null;

export default function UiuxStudio() {
  const [doc, setDoc, reset] = useLocalDraft<UiuxDoc>("uiux-studio", () => uiuxTemplates[0].make());
  const [screenId, setScreenId] = useState<string>(() => doc.start);
  const loaded = useArtifactFromUrl("uiux", a => { const d = sanitizeUiux(a.artifact.content.doc); if (d) { setDoc(d); setScreenId(d.start); } });
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<"design" | "prototype">("design");
  const [history, setHistory] = useState<string[]>([]);
  const [scale, setScale] = useState(1);
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag>(null);

  const screen = doc.screens.find(s => s.id === screenId) ?? doc.screens[0];
  const size = frameSize[screen.device];
  const sel = screen.elements.find(e => e.id === selected) ?? null;
  const issues = prototypeIssues(doc);

  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const update = () => setScale(Math.min(1, (el.clientWidth - 32) / size.w));
    update();
    const ro = new ResizeObserver(update); ro.observe(el);
    return () => ro.disconnect();
  }, [size.w]);

  function updateScreen(fn: (s: Screen) => Screen) { setDoc(d => ({ ...d, screens: d.screens.map(s => (s.id === screen.id ? fn(s) : s)) })); }
  function updateEl(id: string, patch: Partial<El>) { updateScreen(s => ({ ...s, elements: s.elements.map(e => (e.id === id ? fit({ ...e, ...patch }, s.device) : e)) })); }
  function add(type: ElType, at?: { x: number; y: number }) {
    if (screen.elements.length >= MAX_ELEMENTS) return;
    let e = makeElement(type, screen.device, nextY(screen));
    if (at) e = fit({ ...e, x: at.x - e.w / 2, y: at.y - e.h / 2 }, screen.device);
    updateScreen(s => ({ ...s, elements: [...s.elements, e] })); setSelected(e.id);
  }
  function remove(id: string) { updateScreen(s => ({ ...s, elements: s.elements.filter(e => e.id !== id) })); setSelected(null); }
  function addScreen(device = screen.device) {
    if (doc.screens.length >= MAX_SCREENS) return;
    const s = newScreen(`Screen ${doc.screens.length + 1}`, device);
    setDoc(d => ({ ...d, screens: [...d.screens, s] })); setScreenId(s.id); setSelected(null);
  }
  function duplicateScreen() {
    if (doc.screens.length >= MAX_SCREENS) return;
    const s: Screen = { ...screen, id: uid("s"), name: `${screen.name} copy`.slice(0, 60), elements: screen.elements.map(e => ({ ...e, id: uid() })) };
    setDoc(d => ({ ...d, screens: [...d.screens, s] })); setScreenId(s.id);
  }
  function deleteScreen() {
    if (doc.screens.length <= 1 || !window.confirm(`Delete “${screen.name}”? Links to it will stop working.`)) return;
    const rest = doc.screens.filter(s => s.id !== screen.id);
    setDoc(d => ({ ...d, screens: rest, start: d.start === screen.id ? rest[0].id : d.start })); setScreenId(rest[0].id);
  }
  function applyTemplate(id: string) {
    const t = uiuxTemplates.find(x => x.id === id); if (!t) return;
    if (!window.confirm(`Replace your screens with the “${t.title}” template?`)) return;
    const d = t.make(); setDoc(d); setScreenId(d.start); setSelected(null);
  }

  /* pointer drag (move / resize) in frame coordinates */
  function onPointerDown(e: React.PointerEvent, el: El, m: "move" | "resize") {
    if (mode !== "design") return;
    e.stopPropagation(); (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setSelected(el.id); drag.current = { id: el.id, mode: m, startX: e.clientX, startY: e.clientY, orig: el };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.startX) / scale, dy = (e.clientY - d.startY) / scale;
    updateEl(d.id, d.mode === "move" ? { x: d.orig.x + dx, y: d.orig.y + dy } : { w: d.orig.w + dx, h: d.orig.h + dy });
  }
  function onKey(e: React.KeyboardEvent, el: El) {
    const step = GRID;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (map[e.key]) { e.preventDefault(); const [dx, dy] = map[e.key]; updateEl(el.id, e.shiftKey ? { w: el.w + dx, h: el.h + dy } : { x: el.x + dx, y: el.y + dy }); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(el.id); }
  }
  function onDrop(e: React.DragEvent) {
    const type = e.dataTransfer.getData("text/x-stackveya-element") as ElType;
    if (!(elementTypes as readonly string[]).includes(type) || !frame.current) return;
    e.preventDefault();
    const r = frame.current.getBoundingClientRect();
    add(type, { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale });
  }

  function go(link: string) { if (!link || !doc.screens.some(s => s.id === link)) return; setHistory(h => [...h, screen.id]); setScreenId(link); }
  async function pngBlob(): Promise<Blob> {
    if (!frame.current) throw new Error("No screen to export");
    const url = await toPng(frame.current, { width: size.w, height: size.h, style: { transform: "none" }, backgroundColor: "#ffffff", pixelRatio: 2 });
    return (await fetch(url)).blob();
  }

  return (
    <div className="space-y-3" data-testid="uiux-studio">
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Mode" className="flex rounded-xl border border-sand p-0.5">
          <button type="button" role="radio" aria-checked={mode === "design"} onClick={() => { setMode("design"); }} className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${mode === "design" ? "bg-navy text-white" : "text-navy"}`}><MousePointer2 size={13} aria-hidden="true" />Design</button>
          <button type="button" role="radio" aria-checked={mode === "prototype"} onClick={() => { setMode("prototype"); setSelected(null); setHistory([]); setScreenId(doc.start); }} className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${mode === "prototype" ? "bg-navy text-white" : "text-navy"}`}><Eye size={13} aria-hidden="true" />Prototype</button>
        </div>
        <label htmlFor="ux-template" className="sr-only">Template</label>
        <select id="ux-template" value="" onChange={e => applyTemplate(e.target.value)} className="input-field !py-1.5 text-xs"><option value="">Templates…</option>{uiuxTemplates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
        <button type="button" onClick={() => { if (window.confirm("Start over with one empty screen?")) { reset(); const b = blankUiux(); setDoc(b); setScreenId(b.start); } }} className="btn-tertiary !py-1.5 text-xs">New</button>
        <span className="ml-auto text-xs text-muted">{doc.screens.length} screen{doc.screens.length === 1 ? "" : "s"} · {screen.elements.length} elements</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[200px_1fr_250px]">
        {/* screens + palette */}
        <aside className="space-y-3">
          <section className="rounded-2xl border border-sand bg-surface p-3" aria-labelledby="ux-screens">
            <h2 id="ux-screens" className="text-xs font-bold uppercase tracking-wide text-muted">Screens</h2>
            <ul className="mt-2 space-y-1">{doc.screens.map(s => (
              <li key={s.id}><button type="button" onClick={() => { setScreenId(s.id); setSelected(null); }} aria-current={s.id === screen.id ? "true" : undefined} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${s.id === screen.id ? "bg-navy text-white" : "hover:bg-pale"}`}>
                {s.device === "mobile" ? <Smartphone size={13} aria-hidden="true" /> : <Monitor size={13} aria-hidden="true" />}<span className="truncate">{s.name}</span>{s.id === doc.start && <span className={`ml-auto rounded px-1 text-[10px] font-bold ${s.id === screen.id ? "bg-white/20" : "bg-pale"}`}>start</span>}
              </button></li>
            ))}</ul>
            {mode === "design" && <div className="mt-2 flex gap-1"><button type="button" onClick={() => addScreen("mobile")} className="btn-tertiary flex-1 !px-2 !py-1 text-xs"><Plus size={12} aria-hidden="true" />Mobile</button><button type="button" onClick={() => addScreen("desktop")} className="btn-tertiary flex-1 !px-2 !py-1 text-xs"><Plus size={12} aria-hidden="true" />Desktop</button></div>}
          </section>
          {mode === "design" && (
            <section className="rounded-2xl border border-sand bg-surface p-3" aria-labelledby="ux-palette">
              <h2 id="ux-palette" className="text-xs font-bold uppercase tracking-wide text-muted">Elements</h2>
              <p className="mt-1 text-[11px] text-muted">Click to add, or drag onto the screen.</p>
              <ul className="mt-2 grid grid-cols-2 gap-1">{elementTypes.map(t => (
                <li key={t}><button type="button" draggable onDragStart={e => e.dataTransfer.setData("text/x-stackveya-element", t)} onClick={() => add(t)} className="w-full rounded-lg border border-sand bg-white px-2 py-1.5 text-left text-xs font-semibold text-navy hover:border-terracotta">{elementInfo[t].label}</button></li>
              ))}</ul>
            </section>
          )}
        </aside>

        {/* canvas */}
        <div ref={wrap} className="min-w-0 rounded-2xl border border-sand bg-[#E9E3DC] p-4" onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }} onClick={() => mode === "design" && setSelected(null)}>
          {mode === "prototype" && (
            <div className="mb-2 flex items-center gap-2 text-sm">
              <button type="button" disabled={!history.length} onClick={() => { const prev = history[history.length - 1]; setHistory(h => h.slice(0, -1)); setScreenId(prev); }} className="btn-tertiary !py-1 text-xs disabled:opacity-40"><ArrowLeft size={13} aria-hidden="true" />Back</button>
              <span className="font-semibold text-navy">{screen.name}</span><span className="text-xs text-muted">Click linked elements to move between screens.</span>
            </div>
          )}
          <div style={{ width: size.w * scale, height: size.h * scale }} className="mx-auto">
            <div ref={frame} data-testid="uiux-frame" aria-label={`${screen.name} (${screen.device})`} role="group" onDragOver={e => e.preventDefault()} onDrop={onDrop}
              style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: "top left", backgroundImage: mode === "design" ? "radial-gradient(#E4DCD4 1px, transparent 1px)" : undefined, backgroundSize: `${GRID * 2}px ${GRID * 2}px` }}
              className="relative overflow-hidden rounded-[18px] bg-white shadow-xl">
              {screen.elements.map(el => (
                <Widget key={el.id} el={el} selected={el.id === selected} mode={mode} linkName={doc.screens.find(s => s.id === el.link)?.name}
                  onPointerDown={(e, m) => onPointerDown(e, el, m)} onKeyDown={e => onKey(e, el)} onSelect={() => setSelected(el.id)} onFollow={() => go(el.link)} />
              ))}
              {screen.elements.length === 0 && <p className="absolute inset-0 grid place-items-center text-sm text-muted">Add elements from the left.</p>}
            </div>
          </div>
        </div>

        {/* inspector */}
        <aside className="space-y-3">
          <section className="rounded-2xl border border-sand bg-surface p-3" aria-labelledby="ux-props">
            <h2 id="ux-props" className="text-xs font-bold uppercase tracking-wide text-muted">{sel ? elementInfo[sel.type].label : "Screen"}</h2>
            {sel && mode === "design" ? (
              <div className="mt-2 space-y-2 text-sm">
                <label className="block text-xs font-semibold text-muted">Text<textarea value={sel.label} rows={sel.type === "list" ? 4 : 2} maxLength={300} onChange={e => updateEl(sel.id, { label: e.target.value })} className="input-field mt-0.5 w-full !py-1.5 text-sm" /></label>
                {elementInfo[sel.type].linkable && <label className="block text-xs font-semibold text-muted">On click, go to<select value={sel.link} onChange={e => updateEl(sel.id, { link: e.target.value })} className="input-field mt-0.5 w-full !py-1.5 text-sm"><option value="">— no link —</option>{doc.screens.filter(s => s.id !== screen.id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
                <div className="grid grid-cols-4 gap-1">{(["x", "y", "w", "h"] as const).map(k => <label key={k} className="text-[11px] font-semibold uppercase text-muted">{k}<input type="number" step={GRID} value={sel[k]} onChange={e => updateEl(sel.id, { [k]: Number(e.target.value) })} className="input-field mt-0.5 w-full !px-1.5 !py-1 text-xs" /></label>)}</div>
                <p className="text-[11px] text-muted">Arrow keys move by {GRID}px; Shift+arrows resize; Delete removes.</p>
                <button type="button" onClick={() => remove(sel.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800"><Trash2 size={13} aria-hidden="true" />Delete element</button>
              </div>
            ) : (
              <div className="mt-2 space-y-2 text-sm">
                <label className="block text-xs font-semibold text-muted">Screen name<input value={screen.name} maxLength={60} disabled={mode !== "design"} onChange={e => updateScreen(s => ({ ...s, name: e.target.value }))} className="input-field mt-0.5 w-full !py-1.5 text-sm" /></label>
                <p className="text-xs text-muted">{screen.device === "mobile" ? "Mobile" : "Desktop"} · {size.w}×{size.h}</p>
                {mode === "design" && <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => setDoc(d => ({ ...d, start: screen.id }))} disabled={doc.start === screen.id} className="btn-tertiary !px-2 !py-1 text-xs disabled:opacity-40">Set as start</button>
                  <button type="button" onClick={duplicateScreen} className="btn-tertiary !px-2 !py-1 text-xs"><Copy size={12} aria-hidden="true" />Duplicate</button>
                  <button type="button" onClick={deleteScreen} disabled={doc.screens.length <= 1} className="btn-tertiary !px-2 !py-1 text-xs disabled:opacity-40"><Trash2 size={12} aria-hidden="true" />Delete</button>
                </div>}
              </div>
            )}
          </section>
          <section className="rounded-2xl border border-sand bg-surface p-3" aria-labelledby="ux-check">
            <h2 id="ux-check" className="text-xs font-bold uppercase tracking-wide text-muted">Prototype check</h2>
            {issues.length === 0 ? <p className="mt-2 text-xs text-teal-900">Every screen is reachable and every link works.</p>
              : <ul className="mt-2 space-y-1">{issues.map(i => <li key={i} className="flex gap-1.5 text-xs text-amber-950"><TriangleAlert size={13} className="mt-0.5 shrink-0" aria-hidden="true" />{i}</li>)}</ul>}
          </section>
        </aside>
      </div>
      <SaveToProject tool="uiux" kind={screen.device === "desktop" ? "wireframe-desktop" : "wireframe-mobile"} defaultTitle={doc.title || `Wireframes — ${doc.screens[0].name}`} loaded={loaded.loaded}
        getContent={() => ({ doc })}
        exports={[
          { label: "This screen (PNG)", filename: `${screen.name.replace(/[^\w-]+/g, "-").toLowerCase() || "screen"}.png`, mime: "image/png", data: pngBlob },
          { label: "Wireframes (JSON)", filename: "wireframes.stackveya.json", mime: "application/json", data: () => JSON.stringify(doc, null, 2) },
        ]} />
    </div>
  );
}

function Widget({ el, selected, mode, linkName, onPointerDown, onKeyDown, onSelect, onFollow }: {
  el: El; selected: boolean; mode: "design" | "prototype"; linkName?: string;
  onPointerDown: (e: React.PointerEvent, m: "move" | "resize") => void; onKeyDown: (e: React.KeyboardEvent) => void; onSelect: () => void; onFollow: () => void;
}) {
  const style: React.CSSProperties = { left: el.x, top: el.y, width: el.w, height: el.h };
  const clickable = mode === "prototype" && !!el.link;
  const body = <Body el={el} />;
  if (mode === "prototype") {
    return clickable
      ? <button type="button" onClick={onFollow} style={style} className="absolute cursor-pointer text-left outline-offset-2 hover:ring-2 hover:ring-terracotta/50" aria-label={`${el.label || el.type} — go to ${linkName}`}>{body}</button>
      : <div style={style} className="absolute">{body}</div>;
  }
  return (
    <div role="button" tabIndex={0} aria-label={`${elementInfo[el.type].label}: ${el.label}${linkName ? ` (links to ${linkName})` : ""}`} aria-pressed={selected}
      onPointerDown={e => onPointerDown(e, "move")} onKeyDown={onKeyDown} onFocus={onSelect} onClick={e => e.stopPropagation()}
      style={style} className={`absolute touch-none select-none ${selected ? "z-10 outline outline-2 outline-terracotta" : "hover:outline hover:outline-1 hover:outline-terracotta/50"}`}>
      {body}
      {el.link && <span className="absolute -right-1 -top-1 rounded bg-terracotta px-1 text-[9px] font-bold text-white" aria-hidden="true">→ {linkName}</span>}
      {selected && <span onPointerDown={e => onPointerDown(e, "resize")} className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-se-resize rounded-sm border-2 border-white bg-terracotta" aria-hidden="true" />}
    </div>
  );
}

function Body({ el }: { el: El }) {
  const base = "h-full w-full overflow-hidden";
  switch (el.type) {
    case "header": return <div className={`${base} flex items-center bg-[#1D2D40] px-4 text-sm font-bold text-white`}>{el.label}</div>;
    case "nav": return <div className={`${base} flex items-center justify-around border-y border-[#D9D2CA] bg-[#F4EEE7] text-xs font-semibold text-[#1D2D40]`}>{el.label.split("·").map(x => <span key={x}>{x.trim()}</span>)}</div>;
    case "heading": return <div className={`${base} flex items-center text-[22px] font-extrabold leading-tight text-[#1D2D40]`}>{el.label}</div>;
    case "text": return <div className={`${base} text-[13px] leading-5 text-[#5A5855]`}>{el.label}</div>;
    case "button": return <div className={`${base} grid place-items-center rounded-xl bg-[#A15F49] text-sm font-bold text-white`}>{el.label}</div>;
    case "input": return <div className={`${base} flex items-center rounded-xl border-2 border-[#D9D2CA] bg-white px-3 text-sm text-[#8A8580]`}>{el.label}</div>;
    case "image": return <div className={`${base} grid place-items-center rounded-xl bg-[#E7EAE3] text-xs font-semibold text-[#6C746C]`} style={{ backgroundImage: "linear-gradient(to top right, transparent calc(50% - 1px), #C5CBC0, transparent calc(50% + 1px)), linear-gradient(to top left, transparent calc(50% - 1px), #C5CBC0, transparent calc(50% + 1px))" }}>{el.label}</div>;
    case "card": return <div className={`${base} rounded-2xl border border-[#E4DCD4] bg-[#FEFCFB] p-3 shadow-sm`}><div className="h-1/2 rounded-lg bg-[#E7EAE3]" /><p className="mt-2 text-sm font-bold text-[#1D2D40]">{el.label}</p></div>;
    case "list": return <ul className={`${base} divide-y divide-[#E4DCD4] rounded-xl border border-[#E4DCD4] bg-white`}>{el.label.split("\n").slice(0, 8).map((x, i) => <li key={i} className="px-3 py-2 text-[13px] text-[#1D2D40]">{x}</li>)}</ul>;
    case "footer": return <div className={`${base} flex items-center justify-center bg-[#F3EDE7] text-xs text-[#5A5855]`}>{el.label}</div>;
    case "divider": return <div className={`${base} flex items-center`}><span className="h-px w-full bg-[#D9D2CA]" /></div>;
    case "icon": return <div className={`${base} grid place-items-center rounded-full bg-[#E7EAE3] text-lg text-[#1D2D40]`}>{el.label}</div>;
  }
}
