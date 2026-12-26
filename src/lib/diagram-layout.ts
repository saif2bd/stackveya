import type { Diagram, DNode } from "@/lib/diagram";

/**
 * Automatic arrangement (layered layout, Sugiyama-style, simplified):
 * 1. rank nodes by longest path from sources (cycles broken by DFS order),
 * 2. order each layer by the average position of its parents (barycentre, 2 sweeps),
 * 3. place layers top-to-bottom ("TB") or left-to-right ("LR"), centred.
 * Containers (system boundary, frame, wireframe page) and unconnected nodes keep their place
 * unless every node is unconnected, in which case nodes are arranged in a grid.
 */
const CONTAINERS = new Set<string>(["boundary", "page"]);

export function autoLayout(d: Diagram, direction: "TB" | "LR" = "TB", gapMain = 70, gapCross = 50): Diagram {
  const movable = d.nodes.filter(n => !CONTAINERS.has(n.data.shape));
  const ids = new Set(movable.map(n => n.id));
  const edges = d.edges.filter(e => ids.has(e.source) && ids.has(e.target) && e.source !== e.target);
  const connected = new Set(edges.flatMap(e => [e.source, e.target]));
  if (!movable.length) return d;
  const size = (n: DNode) => ({ w: n.width ?? 160, h: n.height ?? 64 });

  if (connected.size === 0) {
    const cols = Math.ceil(Math.sqrt(movable.length));
    const cw = Math.max(...movable.map(n => size(n).w)) + gapCross, ch = Math.max(...movable.map(n => size(n).h)) + gapCross;
    const pos = new Map(movable.map((n, i) => [n.id, { x: (i % cols) * cw, y: Math.floor(i / cols) * ch }]));
    return { ...d, nodes: d.nodes.map(n => (pos.has(n.id) ? { ...n, position: pos.get(n.id)! } : n)) };
  }

  const out = new Map<string, string[]>(), inn = new Map<string, string[]>();
  for (const id of connected) { out.set(id, []); inn.set(id, []); }
  // break cycles: keep an edge only if it does not close a cycle in DFS order
  const state = new Map<string, number>(); const keep: typeof edges = [];
  const adj = new Map<string, string[]>(); for (const e of edges) adj.set(e.source, [...(adj.get(e.source) ?? []), e.target]);
  const back = new Set<string>();
  const visit = (u: string) => { state.set(u, 1); for (const v of adj.get(u) ?? []) { if (state.get(v) === 1) back.add(`${u}>${v}`); else if (!state.get(v)) visit(v); } state.set(u, 2); };
  for (const n of movable) if (connected.has(n.id) && !state.get(n.id)) visit(n.id);
  for (const e of edges) if (!back.has(`${e.source}>${e.target}`)) keep.push(e);
  for (const e of keep) { out.get(e.source)!.push(e.target); inn.get(e.target)!.push(e.source); }

  // longest-path ranking (topological order)
  const rank = new Map<string, number>(); const indeg = new Map([...connected].map(id => [id, inn.get(id)!.length]));
  const queue = [...connected].filter(id => indeg.get(id) === 0);
  for (const id of queue) rank.set(id, 0);
  while (queue.length) { const u = queue.shift()!; for (const v of out.get(u)!) { rank.set(v, Math.max(rank.get(v) ?? 0, rank.get(u)! + 1)); indeg.set(v, indeg.get(v)! - 1); if (indeg.get(v) === 0) queue.push(v); } }

  const layers: string[][] = [];
  for (const id of connected) { const r = rank.get(id) ?? 0; (layers[r] ??= []).push(id); }
  const order = new Map<string, number>(); layers.forEach(l => l.forEach((id, i) => order.set(id, i)));
  for (let sweep = 0; sweep < 2; sweep++) for (let r = 1; r < layers.length; r++) {
    const bary = (id: string) => { const p = inn.get(id)!.map(x => order.get(x) ?? 0); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : order.get(id)!; };
    layers[r].sort((a, b) => bary(a) - bary(b)); layers[r].forEach((id, i) => order.set(id, i));
  }

  const byId = new Map(movable.map(n => [n.id, n]));
  const pos = new Map<string, { x: number; y: number }>();
  const along = (n: DNode) => (direction === "TB" ? size(n).h : size(n).w), across = (n: DNode) => (direction === "TB" ? size(n).w : size(n).h);
  const crossLen = layers.map(l => l.reduce((s, id) => s + across(byId.get(id)!), 0) + gapCross * (l.length - 1));
  const widest = Math.max(...crossLen);
  let main = 0;
  layers.forEach((l, r) => {
    let c = (widest - crossLen[r]) / 2;
    const depth = Math.max(...l.map(id => along(byId.get(id)!)));
    for (const id of l) {
      const n = byId.get(id)!;
      const offsetMain = main + (depth - along(n)) / 2;
      pos.set(id, direction === "TB" ? { x: Math.round(c), y: Math.round(offsetMain) } : { x: Math.round(offsetMain), y: Math.round(c) });
      c += across(n) + gapCross;
    }
    main += depth + gapMain;
  });
  // unconnected nodes go in a row after the layout
  let extra = 0;
  for (const n of movable) if (!connected.has(n.id)) { pos.set(n.id, direction === "TB" ? { x: extra, y: main } : { x: main, y: extra }); extra += across(n) + gapCross; }
  return { ...d, nodes: d.nodes.map(n => (pos.has(n.id) ? { ...n, position: pos.get(n.id)! } : n)) };
}
