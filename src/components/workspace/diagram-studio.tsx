"use client";

import "@xyflow/react/dist/style.css";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge, Background, BackgroundVariant, ConnectionMode, Controls, Handle, MarkerType, MiniMap, NodeResizer, Panel, Position,
  ReactFlow, ReactFlowProvider, getNodesBounds, getViewportForBounds, useEdgesState, useNodesState, useReactFlow,
  type Connection, type Edge, type Node, type NodeProps,
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";
import { ArrowRightLeft, CheckCircle2, Circle, GraduationCap, Grid3x3, Magnet, Network, Redo2, Trash2, Undo2, Upload } from "lucide-react";
import { autoLayout } from "@/lib/diagram-layout";
import { exerciseProgress, exercises, type Exercise } from "@/lib/diagram-exercises";
import {
  blankDiagram, diagramInfo, diagramKinds, diagramTemplates, historyInit, historyPush, historyRedo, historyUndo, makeNode,
  newId, sanitizeDiagram, type DEdge, type Diagram, type DiagramKind, type DNode, type DNodeData, type History, type PaletteItem,
} from "@/lib/diagram";
import { SaveToProject } from "@/components/workspace/save-to-project";
import { useArtifactFromUrl, useLocalDraft, type LoadedArtifact } from "@/components/workspace/use-workspace";
import { MermaidEditor } from "@/components/workspace/mermaid-editor";

type RFNode = Node<DNodeData, "shape">;
const fills: Record<NonNullable<DNodeData["color"]>, string> = { cream: "#F4EEE7", peach: "#F3D7CB", sage: "#DDE3DC", navy: "#1D2D40", white: "#FFFFFF" };

/* ---------------- shapes ---------------- */
const ShapeNode = memo(function ShapeNode({ data, selected, width, height }: NodeProps<RFNode>) {
  const w = width ?? 160, h = height ?? 64;
  const fill = fills[data.color ?? "white"];
  const text = data.color === "navy" ? "#fff" : "#151E2C";
  const stroke = selected ? "#A15F49" : "#1D2D40";
  const label = <span className="pointer-events-none px-2 text-center text-[13px] font-semibold leading-tight" style={{ color: text }}>{data.label}</span>;
  let body: React.ReactNode;
  switch (data.shape) {
    case "ellipse": case "circle":
      body = <div className="grid h-full w-full place-items-center rounded-[50%] border-2" style={{ background: fill, borderColor: stroke }}>{label}</div>; break;
    case "start": case "end":
      body = <div className="grid h-full w-full place-items-center rounded-full border-2" style={{ background: data.shape === "end" ? "#1D2D40" : fill, borderColor: stroke }}><span className="text-[13px] font-semibold" style={{ color: data.shape === "end" ? "#fff" : text }}>{data.label}</span></div>; break;
    case "rounded":
      body = <div className="grid h-full w-full place-items-center rounded-2xl border-2" style={{ background: fill, borderColor: stroke }}>{label}</div>; break;
    case "diamond":
      body = <svg width={w} height={h} className="absolute inset-0" aria-hidden="true"><polygon points={`${w / 2},2 ${w - 2},${h / 2} ${w / 2},${h - 2} 2,${h / 2}`} fill={fill} stroke={stroke} strokeWidth={2} /></svg>; break;
    case "parallelogram":
      body = <svg width={w} height={h} className="absolute inset-0" aria-hidden="true"><polygon points={`${w * 0.15},2 ${w - 2},2 ${w * 0.85},${h - 2} 2,${h - 2}`} fill={fill} stroke={stroke} strokeWidth={2} /></svg>; break;
    case "cylinder":
      body = <svg width={w} height={h} className="absolute inset-0" aria-hidden="true"><path d={`M2,12 A${w / 2 - 2},10 0 0 1 ${w - 2},12 V${h - 12} A${w / 2 - 2},10 0 0 1 2,${h - 12} Z`} fill={fill} stroke={stroke} strokeWidth={2} /><path d={`M2,12 A${w / 2 - 2},10 0 0 0 ${w - 2},12`} fill="none" stroke={stroke} strokeWidth={2} /></svg>; break;
    case "actor":
      body = <svg width={w} height={h} className="absolute inset-0" aria-hidden="true"><circle cx={w / 2} cy={14} r={11} fill="#fff" stroke={stroke} strokeWidth={2} /><path d={`M${w / 2},25 V${h - 45} M${w / 2 - 22},38 H${w / 2 + 22} M${w / 2},${h - 45} L${w / 2 - 18},${h - 22} M${w / 2},${h - 45} L${w / 2 + 18},${h - 22}`} stroke={stroke} strokeWidth={2} fill="none" /></svg>; break;
    case "note":
      body = <div className="h-full w-full border-2 p-2" style={{ background: data.color ? fill : "#FFF8E6", borderColor: stroke, clipPath: "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)" }}><span className="text-[12px] leading-snug" style={{ color: text }}>{data.label}</span></div>; break;
    case "datastore":
      body = <div className="flex h-full w-full items-center border-y-2 border-l-2 px-3" style={{ background: fill, borderColor: stroke }}><span className="text-[13px] font-semibold">{data.label}</span></div>; break;
    case "boundary":
      body = <div className="h-full w-full rounded-xl border-2 border-dashed p-2" style={{ borderColor: stroke, background: "rgba(246,238,232,.45)" }}><span className="text-[12px] font-bold uppercase tracking-wide text-[#1D2D40]">{data.label}</span></div>; break;
    case "table":
      body = (
        <div className="h-full w-full overflow-hidden rounded-lg border-2 bg-white text-left" style={{ borderColor: stroke }}>
          <div className="bg-[#1D2D40] px-2 py-1 text-[13px] font-bold text-white">{data.label}</div>
          <ul className="px-2 py-1 font-mono text-[11px] leading-4">{(data.rows ?? []).map((r, i) => <li key={i}>{r}</li>)}</ul>
          {data.methods && <ul className="border-t border-[#C9BFB5] px-2 py-1 font-mono text-[11px] leading-4">{data.methods.map((r, i) => <li key={i}>{r}</li>)}</ul>}
        </div>); break;
    case "page":
      body = <div className="h-full w-full rounded-md border-2 bg-white" style={{ borderColor: stroke }}><div className="flex gap-1 border-b border-[#C9BFB5] px-1.5 py-1">{[0, 1, 2].map(i => <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#C9BFB5]" />)}</div><div className="grid h-[calc(100%-14px)] place-items-center">{label}</div></div>; break;
    case "button":
      body = <div className="grid h-full w-full place-items-center rounded-lg border-2 bg-[#A15F49]" style={{ borderColor: stroke }}><span className="text-[13px] font-bold text-white">{data.label}</span></div>; break;
    case "input":
      body = <div className="flex h-full w-full items-center rounded-md border-2 bg-white px-2" style={{ borderColor: stroke }}><span className="text-[12px] text-[#6C6A67]">{data.label}</span></div>; break;
    case "image":
      body = <div className="relative grid h-full w-full place-items-center border-2 bg-[#EFE6DE]" style={{ borderColor: stroke }}><svg className="absolute inset-0 h-full w-full" aria-hidden="true"><line x1="0" y1="0" x2="100%" y2="100%" stroke="#C9BFB5" /><line x1="100%" y1="0" x2="0" y2="100%" stroke="#C9BFB5" /></svg><span className="relative text-[12px] font-semibold">{data.label}</span></div>; break;
    case "text":
      body = <div className="grid h-full w-full place-items-start"><span className="text-[15px] font-bold" style={{ color: text }}>{data.label}</span></div>; break;
    default:
      body = <div className="grid h-full w-full place-items-center rounded-md border-2" style={{ background: fill, borderColor: stroke }}>{label}</div>;
  }
  const overlayLabel = ["diamond", "parallelogram", "cylinder"].includes(data.shape);
  return (
    <div className="relative h-full w-full" style={{ width: w, height: h }}>
      <NodeResizer isVisible={selected} minWidth={24} minHeight={20} lineStyle={{ borderColor: "#A15F49" }} handleStyle={{ background: "#A15F49", width: 8, height: 8 }} />
      {body}
      {overlayLabel && <div className="absolute inset-0 grid place-items-center">{label}</div>}
      {data.shape === "actor" && <div className="absolute inset-x-0 bottom-0 text-center text-[12px] font-semibold">{data.label}</div>}
      {(["top", "right", "bottom", "left"] as const).map(side => (
        <Handle key={side} id={side} type="source" position={{ top: Position.Top, right: Position.Right, bottom: Position.Bottom, left: Position.Left }[side]}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#A15F49]" />
      ))}
    </div>
  );
});
const nodeTypes = { shape: ShapeNode };

/* ---------------- conversions ---------------- */
function toRFEdge(e: DEdge): Edge {
  const arrow = e.data?.arrow ?? "end";
  return {
    id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? undefined, targetHandle: e.targetHandle ?? undefined,
    label: e.label || undefined, type: "smoothstep", data: e.data,
    style: { stroke: "#1D2D40", strokeWidth: 1.6, ...(e.data?.dashed ? { strokeDasharray: "6 4" } : {}) },
    markerEnd: arrow === "none" ? undefined : { type: MarkerType.ArrowClosed, color: "#1D2D40" },
    markerStart: arrow === "both" ? { type: MarkerType.ArrowClosed, color: "#1D2D40" } : undefined,
    labelStyle: { fontSize: 12, fontWeight: 600, fill: "#1D2D40" }, labelBgStyle: { fill: "#FEFCFB" }, labelBgPadding: [4, 2],
  };
}
function fromRFEdge(e: Edge): DEdge {
  const data = (e.data ?? {}) as DEdge["data"];
  return { id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle ?? null, targetHandle: e.targetHandle ?? null, label: typeof e.label === "string" ? e.label : "", data: { dashed: !!data?.dashed, arrow: data?.arrow ?? "end" } };
}
function fromRFNode(n: RFNode): DNode {
  return { id: n.id, type: "shape", position: { x: Math.round(n.position.x), y: Math.round(n.position.y) }, width: Math.round(n.width ?? n.measured?.width ?? 160), height: Math.round(n.height ?? n.measured?.height ?? 64), zIndex: n.zIndex, data: n.data };
}
const toRFNode = (n: DNode): RFNode => ({ ...n, type: "shape" });

/* ---------------- visual editor ---------------- */
function VisualEditor({ initial, onChange, loaded }: { initial: Diagram; onChange: (d: Diagram) => void; loaded?: LoadedArtifact }) {
  const [kind, setKind] = useState<DiagramKind>(initial.kind);
  const [nodes, setNodes, onNodesChange] = useNodesState<RFNode>(initial.nodes.map(toRFNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges.map(toRFEdge));
  const [history, setHistory] = useState<History<Diagram>>(() => historyInit(initial));
  const [snap, setSnap] = useState(true);
  const [showExercise, setShowExercise] = useState(() => new URLSearchParams(window.location.search).has("exercise"));
  const [grid, setGrid] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const flow = useReactFlow<RFNode, Edge>();
  const wrapper = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const snapshot = useCallback((ns: RFNode[] = nodes, es: Edge[] = edges, k: DiagramKind = kind): Diagram => ({ kind: k, nodes: ns.map(fromRFNode), edges: es.map(fromRFEdge) }), [nodes, edges, kind]);
  const commit = useCallback((d: Diagram) => { setHistory(h => historyPush(h, d)); onChange(d); }, [onChange]);
  const apply = useCallback((d: Diagram) => { setKind(d.kind); setNodes(d.nodes.map(toRFNode)); setEdges(d.edges.map(toRFEdge)); onChange(d); }, [onChange, setEdges, setNodes]);

  const selectedNode = nodes.find(n => n.selected);
  const selectedEdge = edges.find(e => e.selected);
  const info = diagramInfo[kind];

  const onConnect = useCallback((c: Connection) => {
    setEdges(es => { const next = addEdge(toRFEdge({ id: newId("e"), source: c.source!, target: c.target!, sourceHandle: c.sourceHandle, targetHandle: c.targetHandle, label: "", data: { dashed: false, arrow: kind === "use-case" || kind === "sitemap" ? "none" : "end" } }), es); commit(snapshot(nodes, next)); return next; });
  }, [commit, kind, nodes, setEdges, snapshot]);

  function addShape(item: PaletteItem, at?: { x: number; y: number }) {
    const box = wrapper.current?.getBoundingClientRect();
    const pos = at ?? flow.screenToFlowPosition({ x: (box?.left ?? 0) + (box?.width ?? 600) / 2 - 60, y: (box?.top ?? 0) + (box?.height ?? 400) / 2 - 30 });
    const node = toRFNode(makeNode(item, { x: Math.round(pos.x / 10) * 10, y: Math.round(pos.y / 10) * 10 }));
    const next = [...nodes.map(n => ({ ...n, selected: false })), { ...node, selected: true }];
    setNodes(next); commit(snapshot(next));
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const idx = Number(e.dataTransfer.getData("application/stackveya-shape"));
    const item = info.palette[idx]; if (!item) return;
    addShape(item, flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }));
  }
  function updateNode(patch: Partial<DNodeData>) {
    if (!selectedNode) return;
    const next = nodes.map(n => n.id === selectedNode.id ? { ...n, data: { ...n.data, ...patch } } : n);
    setNodes(next); commit(snapshot(next));
  }
  function updateEdge(patch: { label?: string; dashed?: boolean; arrow?: "end" | "none" | "both" }) {
    if (!selectedEdge) return;
    const next = edges.map(e => {
      if (e.id !== selectedEdge.id) return e;
      const d = fromRFEdge(e);
      return { ...toRFEdge({ ...d, label: patch.label ?? d.label, data: { dashed: patch.dashed ?? d.data?.dashed, arrow: patch.arrow ?? d.data?.arrow } }), selected: true };
    });
    setEdges(next); commit(snapshot(nodes, next));
  }
  function removeSelected() {
    const ns = nodes.filter(n => !n.selected);
    const keep = new Set(ns.map(n => n.id));
    const es = edges.filter(e => !e.selected && keep.has(e.source) && keep.has(e.target));
    setNodes(ns); setEdges(es); commit(snapshot(ns, es));
  }
  function undo() { setHistory(h => { const u = historyUndo(h); if (u !== h) apply(u.present); return u; }); }
  function redo() { setHistory(h => { const r = historyRedo(h); if (r !== h) apply(r.present); return r; }); }
  function clear() {
    if (!window.confirm("Clear the canvas? You can undo this.")) return;
    const d = blankDiagram(kind); apply(d); commit(d);
  }
  function loadTemplate(id: string) {
    const t = diagramTemplates.find(x => x.id === id); if (!t) return;
    if (nodes.length && !window.confirm(`Replace the canvas with “${t.title}”? You can undo this.`)) return;
    const d = t.diagram(); apply(d); commit(d);
    window.setTimeout(() => flow.fitView({ padding: 0.2 }), 50);
  }
  function changeKind(k: DiagramKind) { setKind(k); commit(snapshot(nodes, edges, k)); }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable=true]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function exportImage(type: "png" | "svg"): Promise<Blob> {
    const viewport = wrapper.current?.querySelector<HTMLElement>(".react-flow__viewport");
    if (!viewport || nodes.length === 0) throw new Error("The canvas is empty.");
    const bounds = getNodesBounds(nodes);
    const width = Math.min(4000, Math.max(400, bounds.width + 120)), height = Math.min(4000, Math.max(300, bounds.height + 120));
    const vp = getViewportForBounds(bounds, width, height, 0.2, 2, 0.08);
    const options = { backgroundColor: "#FEFCFB", width, height, style: { width: `${width}px`, height: `${height}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` } };
    const url = type === "png" ? await toPng(viewport, options) : await toSvg(viewport, options);
    return (await fetch(url)).blob();
  }
  function arrange(direction: "TB" | "LR") {
    const d = autoLayout(snapshot(), direction);
    apply(d); commit(d); window.setTimeout(() => flow.fitView({ padding: 0.2, duration: 300 }), 30);
  }
  function importJson(file: File) {
    file.text().then(text => {
      const d = sanitizeDiagram(JSON.parse(text));
      if (!d) { setMessage("That file is not a StackVeya diagram."); return; }
      apply(d); commit(d); setMessage(`Imported ${d.nodes.length} shapes.`); window.setTimeout(() => flow.fitView({ padding: 0.2 }), 50);
    }).catch(() => setMessage("Could not read that file."));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div><label htmlFor="dg-kind" className="block text-xs font-bold uppercase tracking-wide text-muted">Diagram type</label>
          <select id="dg-kind" value={kind} onChange={e => changeKind(e.target.value as DiagramKind)} className="input-field mt-1 !py-2 text-sm">{diagramKinds.map(k => <option key={k} value={k}>{diagramInfo[k].label}</option>)}</select></div>
        <div><label htmlFor="dg-template" className="block text-xs font-bold uppercase tracking-wide text-muted">Template</label>
          <select id="dg-template" value="" onChange={e => loadTemplate(e.target.value)} className="input-field mt-1 !py-2 text-sm"><option value="">Start from an example…</option>{diagramTemplates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
        <div className="ml-auto flex flex-wrap gap-1.5" role="toolbar" aria-label="Diagram tools">
          <button type="button" onClick={undo} disabled={!history.past.length} className="btn-tertiary !px-3 !py-2 text-sm" aria-label="Undo (Ctrl+Z)"><Undo2 size={15} aria-hidden="true" /></button>
          <button type="button" onClick={redo} disabled={!history.future.length} className="btn-tertiary !px-3 !py-2 text-sm" aria-label="Redo (Ctrl+Shift+Z)"><Redo2 size={15} aria-hidden="true" /></button>
          <button type="button" onClick={() => setSnap(s => !s)} aria-pressed={snap} className="btn-tertiary !px-3 !py-2 text-sm"><Magnet size={15} aria-hidden="true" />Snap</button>
          <button type="button" onClick={() => setGrid(g => !g)} aria-pressed={grid} className="btn-tertiary !px-3 !py-2 text-sm"><Grid3x3 size={15} aria-hidden="true" />Grid</button>
          <button type="button" onClick={() => arrange("TB")} disabled={nodes.length < 2} className="btn-tertiary !px-3 !py-2 text-sm" title="Arrange top to bottom"><Network size={15} aria-hidden="true" />Auto-arrange</button>
          <button type="button" onClick={() => arrange("LR")} disabled={nodes.length < 2} className="btn-tertiary !px-3 !py-2 text-sm" aria-label="Auto-arrange left to right"><ArrowRightLeft size={15} aria-hidden="true" /></button>
          <button type="button" onClick={() => setShowExercise(v => !v)} aria-pressed={showExercise} className="btn-tertiary !px-3 !py-2 text-sm"><GraduationCap size={15} aria-hidden="true" />Guided exercise</button>
          <button type="button" onClick={() => importRef.current?.click()} className="btn-tertiary !px-3 !py-2 text-sm"><Upload size={15} aria-hidden="true" />Import JSON</button>
          <input ref={importRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ""; }} />
          <button type="button" onClick={clear} className="btn-tertiary !px-3 !py-2 text-sm"><Trash2 size={15} aria-hidden="true" />Clear</button>
        </div>
      </div>
      <p className="text-sm text-muted">{info.purpose}{info.mermaidHint && " Tip: sequence diagrams are quicker in the Text (Mermaid) tab."}</p>
      {message && <p role="status" className="rounded-xl bg-pale p-2 text-sm">{message}</p>}
      {showExercise && <ExercisePanel diagram={snapshot()} onStart={ex => { if (nodes.length && !window.confirm("Start the exercise on an empty canvas? You can undo this.")) return; const d = { kind: ex.kind, nodes: [], edges: [] }; apply(d); commit(d); }} />}

      <div className="grid gap-3 lg:grid-cols-[170px_1fr_240px]">
        <div className="rounded-2xl border border-sand p-2" aria-label="Shapes">
          <p className="px-1 pb-1 text-xs font-bold uppercase tracking-wide text-muted">Shapes</p>
          <p className="px-1 pb-2 text-[11px] text-muted">Drag onto the canvas, or press to add.</p>
          <ul className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {info.palette.map((item, i) => (
              <li key={`${item.shape}-${i}`}>
                <button type="button" draggable onDragStart={e => { e.dataTransfer.setData("application/stackveya-shape", String(i)); e.dataTransfer.effectAllowed = "move"; }}
                  onClick={() => addShape(item)} className="w-full rounded-xl border border-sand bg-white px-2.5 py-2 text-left text-sm font-semibold text-navy hover:border-terracotta-dark">
                  {item.label || "Start dot"} <span className="block text-[11px] font-normal text-muted">{item.shape}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div ref={wrapper} className="h-[560px] overflow-hidden rounded-2xl border border-sand bg-white" onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }} onDrop={onDrop} data-testid="diagram-canvas">
          <ReactFlow<RFNode, Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
            onNodeDragStop={() => commit(snapshot())} onNodesDelete={() => window.setTimeout(() => commit(snapshot()), 0)} onEdgesDelete={() => window.setTimeout(() => commit(snapshot()), 0)}
            onNodeDoubleClick={(_, node) => { const label = window.prompt("Label", node.data.label); if (label !== null) { const next = nodes.map(n => n.id === node.id ? { ...n, data: { ...n.data, label: label.slice(0, 200) } } : n); setNodes(next); commit(snapshot(next)); } }}
            connectionMode={ConnectionMode.Loose} snapToGrid={snap} snapGrid={[10, 10]} fitView fitViewOptions={{ padding: 0.2 }} minZoom={0.2} maxZoom={3}
            deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: false }} aria-label={`${info.label} canvas`}>
            {grid && <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#C9BFB5" />}
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap pannable zoomable position="bottom-right" nodeColor={() => "#E4B4A1"} maskColor="rgba(246,238,232,.6)" />
            {nodes.length === 0 && <Panel position="top-center"><p className="rounded-xl bg-pale px-3 py-2 text-sm text-ink">Add shapes from the left, or choose a template. Connect shapes by dragging from a dot to another shape.</p></Panel>}
          </ReactFlow>
        </div>

        <aside className="rounded-2xl border border-sand p-3 text-sm" aria-label="Properties">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Properties</p>
          {selectedNode ? (
            <div className="mt-2 space-y-2">
              <label className="block font-semibold" htmlFor="dg-label">Label</label>
              <input id="dg-label" value={selectedNode.data.label} maxLength={200} onChange={e => setNodes(ns => ns.map(n => n.id === selectedNode.id ? { ...n, data: { ...n.data, label: e.target.value } } : n))} onBlur={() => commit(snapshot())} className="input-field w-full !py-1.5 text-sm" />
              {selectedNode.data.shape === "table" && <>
                <label className="block font-semibold" htmlFor="dg-rows">{kind === "class" ? "Properties (one per line)" : "Attributes (one per line, mark PK / FK)"}</label>
                <textarea id="dg-rows" rows={5} value={(selectedNode.data.rows ?? []).join("\n")} onChange={e => updateNode({ rows: e.target.value.split("\n").slice(0, 40) })} className="input-field w-full !py-1.5 font-mono text-xs" />
                {(kind === "class" || selectedNode.data.methods) && <>
                  <label className="block font-semibold" htmlFor="dg-methods">Methods (one per line)</label>
                  <textarea id="dg-methods" rows={3} value={(selectedNode.data.methods ?? []).join("\n")} onChange={e => updateNode({ methods: e.target.value.split("\n").slice(0, 40) })} className="input-field w-full !py-1.5 font-mono text-xs" />
                </>}
              </>}
              <label className="block font-semibold" htmlFor="dg-color">Colour</label>
              <select id="dg-color" value={selectedNode.data.color ?? "white"} onChange={e => updateNode({ color: e.target.value as DNodeData["color"] })} className="input-field w-full !py-1.5 text-sm">
                {Object.keys(fills).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button type="button" onClick={removeSelected} className="btn-tertiary w-full !py-1.5 text-sm text-rose-800"><Trash2 size={14} aria-hidden="true" />Delete shape</button>
            </div>
          ) : selectedEdge ? (
            <div className="mt-2 space-y-2">
              <label className="block font-semibold" htmlFor="dg-elabel">Connection label</label>
              <input id="dg-elabel" defaultValue={typeof selectedEdge.label === "string" ? selectedEdge.label : ""} key={selectedEdge.id} maxLength={120} onBlur={e => updateEdge({ label: e.target.value })} placeholder="e.g. 1 — many, «include», yes" className="input-field w-full !py-1.5 text-sm" />
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!(selectedEdge.data as DEdge["data"])?.dashed} onChange={e => updateEdge({ dashed: e.target.checked })} className="accent-[#A15F49]" />Dashed line</label>
              <label className="block font-semibold" htmlFor="dg-arrow">Arrow</label>
              <select id="dg-arrow" value={(selectedEdge.data as DEdge["data"])?.arrow ?? "end"} onChange={e => updateEdge({ arrow: e.target.value as "end" | "none" | "both" })} className="input-field w-full !py-1.5 text-sm"><option value="end">One end</option><option value="both">Both ends</option><option value="none">No arrow</option></select>
              <button type="button" onClick={removeSelected} className="btn-tertiary w-full !py-1.5 text-sm text-rose-800"><Trash2 size={14} aria-hidden="true" />Delete connection</button>
            </div>
          ) : <p className="mt-2 text-muted">Select a shape or a connection to edit it. Double-click a shape to rename it. Delete removes the selection; Ctrl+Z undoes.</p>}
          <p className="mt-4 text-xs text-muted">{nodes.length} shapes · {edges.length} connections</p>
        </aside>
      </div>

      <SaveToProject tool="diagram" kind={kind} defaultTitle={info.label} loaded={loaded} getContent={() => ({ format: "visual", diagram: snapshot() })}
        exports={[
          { label: "PNG", filename: `${kind}.png`, mime: "image/png", data: () => exportImage("png") },
          { label: "SVG", filename: `${kind}.svg`, mime: "image/svg+xml", data: () => exportImage("svg") },
          { label: "JSON", filename: `${kind}.stackveya.json`, mime: "application/json", data: () => JSON.stringify(snapshot(), null, 2) },
        ]} />
    </div>
  );
}

/* ---------------- studio shell ---------------- */
type StudioDraft = { mode: "visual" | "text"; diagram: Diagram; mermaid: string };

export default function DiagramStudio({ initialKind: requestedKind }: { initialKind?: string }) {
  const initialKind = (diagramKinds as readonly string[]).includes(requestedKind ?? "") ? (requestedKind as DiagramKind) : undefined;
  const [draft, setDraft] = useLocalDraft<StudioDraft>("diagram-studio", () => {
    const t = diagramTemplates.find(x => x.kind === (initialKind ?? "use-case"));
    return { mode: "visual", diagram: t ? t.diagram() : blankDiagram(initialKind ?? "use-case"), mermaid: "" };
  });
  const [version, setVersion] = useState(0);
  const [loadedInfo, setLoadedInfo] = useState<LoadedArtifact | undefined>();
  const loaded = useArtifactFromUrl("diagram", a => {
    const c = a.artifact.content as { format?: string; diagram?: unknown; source?: unknown };
    if (c.format === "mermaid" && typeof c.source === "string") setDraft(d => ({ ...d, mode: "text", mermaid: c.source as string }));
    else { const d = sanitizeDiagram(c.diagram); if (d) setDraft(prev => ({ ...prev, mode: "visual", diagram: d })); }
    setLoadedInfo(a); setVersion(v => v + 1);
  });
  const onVisualChange = useCallback((d: Diagram) => setDraft(prev => ({ ...prev, diagram: d })), [setDraft]);
  const initial = useMemo(() => draft.diagram, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  // A link such as ?kind=wireframe asks for a diagram type; if a different draft is open, offer to switch instead of overwriting it.
  const [askSwitch, setAskSwitch] = useState(() => !!initialKind && draft.diagram.kind !== initialKind && draft.diagram.nodes.length > 0 && !new URLSearchParams(window.location.search).has("artifact"));
  function startRequested() {
    if (!initialKind) return;
    const t = diagramTemplates.find(x => x.kind === initialKind);
    setDraft(d => ({ ...d, mode: "visual", diagram: t ? t.diagram() : blankDiagram(initialKind) }));
    setLoadedInfo(undefined); setVersion(v => v + 1); setAskSwitch(false);
  }

  return (
    <div className="space-y-4" data-testid="diagram-studio">
      {askSwitch && initialKind && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-sand bg-pale p-3 text-sm">
          <span>Your last {diagramInfo[draft.diagram.kind].label.toLowerCase()} draft is open. Start a new {diagramInfo[initialKind].label.toLowerCase()} instead? (Save or export your draft first if you need it.)</span>
          <span className="ml-auto flex gap-2"><button type="button" onClick={startRequested} className="primary-btn !px-3 !py-1.5 text-xs">Start {diagramInfo[initialKind].label}</button><button type="button" onClick={() => setAskSwitch(false)} className="btn-tertiary !px-3 !py-1.5 text-xs">Keep my draft</button></span>
        </div>
      )}
      {loaded.status === "loading" && <p role="status" className="text-sm text-muted">Opening saved diagram…</p>}
      {loaded.status === "error" && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loaded.error}</p>}
      <div role="radiogroup" aria-label="Editing mode" className="inline-flex rounded-xl border border-sand bg-pale p-1">
        {([["visual", "Visual editor"], ["text", "Text (Mermaid)"]] as const).map(([m, label]) => (
          <button key={m} type="button" role="radio" aria-checked={draft.mode === m} onClick={() => setDraft(d => ({ ...d, mode: m }))} className={`rounded-lg px-4 py-1.5 text-sm font-bold ${draft.mode === m ? "bg-surface text-navy shadow-sm" : "text-muted"}`}>{label}</button>
        ))}
      </div>
      {draft.mode === "visual"
        ? <ReactFlowProvider key={version}><VisualEditor initial={initial} onChange={onVisualChange} loaded={loadedInfo && (loadedInfo.artifact.content as { format?: string }).format !== "mermaid" ? loadedInfo : undefined} /></ReactFlowProvider>
        : <MermaidEditor key={version} value={draft.mermaid} onChange={v => setDraft(d => ({ ...d, mermaid: v }))} loaded={loadedInfo?.artifact.content && (loadedInfo.artifact.content as { format?: string }).format === "mermaid" ? loadedInfo : undefined} />}
    </div>
  );
}

/** Guided exercise: scenario, steps checked live against the canvas, and the learning outcome. */
function ExercisePanel({ diagram, onStart }: { diagram: Diagram; onStart: (ex: Exercise) => void }) {
  const [id, setId] = useState(() => exercises.find(e => e.kind === diagram.kind)?.id ?? exercises[0].id);
  const ex = exercises.find(e => e.id === id)!;
  const done = exerciseProgress(ex, diagram);
  const count = done.filter(Boolean).length;
  const current = done.findIndex(x => !x);
  return (
    <section aria-labelledby="ex-title" className="rounded-2xl border border-terracotta/30 bg-[#FBF5F1] p-4" data-testid="diagram-exercise">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="ex-title" className="font-bold text-navy">Guided exercise</h3>
        <label htmlFor="ex-pick" className="sr-only">Exercise</label>
        <select id="ex-pick" value={id} onChange={e => setId(e.target.value)} className="input-field !py-1 text-xs">{exercises.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
        <span className="text-xs font-bold text-terracotta-dark">{count}/{ex.steps.length} steps</span>
        {diagram.kind !== ex.kind && <button type="button" onClick={() => onStart(ex)} className="ml-auto rounded-full bg-terracotta px-3 py-1 text-xs font-bold text-white">Start on a blank {ex.kind} canvas</button>}
      </div>
      <p className="mt-2 text-sm text-ink"><strong>Scenario:</strong> {ex.scenario}</p>
      <ol className="mt-2 grid gap-1.5 md:grid-cols-2">
        {ex.steps.map((s, i) => (
          <li key={s.text} className={`flex gap-2 rounded-lg p-2 text-sm ${i === current ? "bg-white ring-1 ring-terracotta/40" : ""}`}>
            {done[i] ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-teal-700" aria-label="Done" /> : <Circle size={16} className="mt-0.5 shrink-0 text-muted" aria-label="Not done" />}
            <span>{s.text}{i === current && <span className="block text-xs text-muted">Hint: {s.hint}</span>}</span>
          </li>
        ))}
      </ol>
      {count === ex.steps.length && <p role="status" className="mt-2 rounded-lg bg-teal-50 p-2 text-sm font-semibold text-teal-900">Exercise complete — {ex.outcome} Save it to your project as evidence.</p>}
    </section>
  );
}
