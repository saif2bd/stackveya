/**
 * Diagram Studio model (pure, unit-tested). The visual editor stores diagrams as plain JSON
 * ({ kind, nodes, edges }) — never as HTML — so saved diagrams are safe to reopen.
 */
export type Shape =
  | "rect" | "rounded" | "ellipse" | "diamond" | "circle" | "parallelogram" | "cylinder" | "actor"
  | "note" | "datastore" | "start" | "end" | "boundary" | "table" | "page" | "button" | "input" | "image" | "text";

export type DNodeData = { label: string; shape: Shape; rows?: string[]; methods?: string[]; color?: "cream" | "peach" | "sage" | "navy" | "white" };
export type DNode = { id: string; type: "shape"; position: { x: number; y: number }; data: DNodeData; width?: number; height?: number; zIndex?: number };
export type DEdge = { id: string; source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null; label?: string; data?: { dashed?: boolean; arrow?: "end" | "none" | "both" } };
export type Diagram = { kind: DiagramKind; nodes: DNode[]; edges: DEdge[] };

export const diagramKinds = [
  "use-case", "flowchart", "activity", "sequence", "erd", "class", "dfd", "state", "architecture", "component",
  "deployment", "context", "sitemap", "journey", "wireframe",
] as const;
export type DiagramKind = (typeof diagramKinds)[number];

export type PaletteItem = { shape: Shape; label: string; data?: Partial<DNodeData>; size?: { w: number; h: number } };

const base: PaletteItem[] = [{ shape: "rect", label: "Box" }, { shape: "note", label: "Note" }, { shape: "text", label: "Text" }];

/** Shape library per diagram kind. Sequence diagrams are better written as text (Mermaid tab). */
export const diagramInfo: Record<DiagramKind, { label: string; purpose: string; palette: PaletteItem[]; mermaidHint?: string }> = {
  "use-case": { label: "Use case diagram", purpose: "Actors, the system boundary and what users can do.", palette: [
    { shape: "actor", label: "Actor", size: { w: 80, h: 110 } }, { shape: "ellipse", label: "Use case", size: { w: 180, h: 70 } },
    { shape: "boundary", label: "System", size: { w: 360, h: 420 } }, ...base] },
  flowchart: { label: "Flowchart", purpose: "Steps and decisions in a process.", palette: [
    { shape: "start", label: "Start" }, { shape: "rect", label: "Process" }, { shape: "diamond", label: "Decision?", size: { w: 150, h: 110 } },
    { shape: "parallelogram", label: "Input / output" }, { shape: "end", label: "End" }, { shape: "note", label: "Note" }] },
  activity: { label: "Activity diagram", purpose: "Workflow with actions, decisions and an end point.", palette: [
    { shape: "circle", label: "", size: { w: 30, h: 30 }, data: { color: "navy" } }, { shape: "rounded", label: "Action" },
    { shape: "diamond", label: "Guard?", size: { w: 140, h: 100 } }, { shape: "end", label: "End" }, { shape: "boundary", label: "Swimlane", size: { w: 260, h: 420 } }, ...base] },
  sequence: { label: "Sequence diagram", purpose: "Messages between users and system parts over time.", mermaidHint: "sequence", palette: [
    { shape: "actor", label: "User", size: { w: 80, h: 110 } }, { shape: "rect", label: "Frontend" }, { shape: "rect", label: "API" }, { shape: "cylinder", label: "Database" }, ...base] },
  erd: { label: "ER diagram", purpose: "Entities, attributes, keys and relationships.", palette: [
    { shape: "table", label: "Entity", data: { rows: ["id PK", "name"] }, size: { w: 200, h: 120 } }, { shape: "diamond", label: "relationship", size: { w: 140, h: 90 } }, ...base] },
  class: { label: "Class diagram", purpose: "Classes with properties, methods and relationships.", palette: [
    { shape: "table", label: "ClassName", data: { rows: ["- id: string"], methods: ["+ save(): void"] }, size: { w: 220, h: 150 } }, { shape: "note", label: "Note" }] },
  dfd: { label: "Data flow diagram", purpose: "How data moves between people, processes and stores.", palette: [
    { shape: "rect", label: "External entity" }, { shape: "circle", label: "1.0 Process", size: { w: 130, h: 130 } }, { shape: "datastore", label: "D1 Data store" }, ...base] },
  state: { label: "State machine diagram", purpose: "States an object moves through and what triggers each change.", palette: [
    { shape: "circle", label: "", size: { w: 30, h: 30 }, data: { color: "navy" } }, { shape: "rounded", label: "State" }, { shape: "end", label: "Final" }, ...base] },
  architecture: { label: "System architecture", purpose: "Main parts of the system and how they connect.", palette: [
    { shape: "actor", label: "User", size: { w: 80, h: 110 } }, { shape: "rect", label: "Frontend (React)" }, { shape: "rect", label: "API (Express)" },
    { shape: "cylinder", label: "PostgreSQL" }, { shape: "rounded", label: "External service" }, { shape: "boundary", label: "Cloud / host", size: { w: 360, h: 260 } }, ...base] },
  component: { label: "Component diagram", purpose: "Software components and the interfaces between them.", palette: [
    { shape: "rect", label: "«component» Name" }, { shape: "circle", label: "Interface", size: { w: 70, h: 70 } }, { shape: "boundary", label: "Subsystem", size: { w: 320, h: 240 } }, ...base] },
  deployment: { label: "Deployment diagram", purpose: "Where each part runs: browser, servers, database, CI.", palette: [
    { shape: "boundary", label: "«device» Vercel", size: { w: 260, h: 200 } }, { shape: "rect", label: "«artifact» frontend" }, { shape: "cylinder", label: "Supabase PostgreSQL" }, ...base] },
  context: { label: "Context diagram", purpose: "The system as one process and everything outside it.", palette: [
    { shape: "circle", label: "0 System", size: { w: 160, h: 160 } }, { shape: "rect", label: "External entity" }, ...base] },
  sitemap: { label: "Website sitemap", purpose: "Pages of the website and how they link.", palette: [
    { shape: "page", label: "Home" }, { shape: "page", label: "Page" }, { shape: "rounded", label: "Section" }, ...base] },
  journey: { label: "User journey map", purpose: "Steps a user takes, with feelings and pain points.", palette: [
    { shape: "rounded", label: "Step" }, { shape: "note", label: "Pain point", data: { color: "peach" } }, { shape: "note", label: "Opportunity", data: { color: "sage" } }, { shape: "actor", label: "Persona", size: { w: 80, h: 110 } }] },
  wireframe: { label: "Website wireframe", purpose: "Low-fidelity layout of a page.", palette: [
    { shape: "boundary", label: "Screen", size: { w: 360, h: 520 } }, { shape: "rect", label: "Header / nav", size: { w: 320, h: 50 } },
    { shape: "text", label: "Heading text" }, { shape: "image", label: "Image", size: { w: 160, h: 100 } }, { shape: "button", label: "Button", size: { w: 120, h: 42 } },
    { shape: "input", label: "Input field", size: { w: 220, h: 42 } }, { shape: "rect", label: "Card", size: { w: 150, h: 120 } }] },
};

export const defaultSize: Partial<Record<Shape, { w: number; h: number }>> = {
  rect: { w: 160, h: 64 }, rounded: { w: 160, h: 60 }, ellipse: { w: 170, h: 70 }, diamond: { w: 140, h: 100 }, circle: { w: 100, h: 100 },
  parallelogram: { w: 170, h: 64 }, cylinder: { w: 130, h: 90 }, actor: { w: 80, h: 110 }, note: { w: 160, h: 90 }, datastore: { w: 180, h: 56 },
  start: { w: 130, h: 50 }, end: { w: 130, h: 50 }, boundary: { w: 320, h: 360 }, table: { w: 200, h: 120 }, page: { w: 150, h: 90 },
  button: { w: 120, h: 42 }, input: { w: 220, h: 42 }, image: { w: 160, h: 100 }, text: { w: 160, h: 40 },
};

let counter = 0;
export function newId(prefix = "n") { counter += 1; return `${prefix}${Date.now().toString(36)}${counter}`; }

export function makeNode(item: PaletteItem, position: { x: number; y: number }): DNode {
  const size = item.size ?? defaultSize[item.shape] ?? { w: 160, h: 64 };
  return {
    id: newId(), type: "shape", position, width: size.w, height: size.h,
    zIndex: item.shape === "boundary" ? -1 : 0,
    data: { label: item.label, shape: item.shape, ...item.data },
  };
}

const n = (id: string, shape: Shape, label: string, x: number, y: number, extra: Partial<DNodeData> = {}, size?: { w: number; h: number }): DNode => {
  const s = size ?? defaultSize[shape] ?? { w: 160, h: 64 };
  return { id, type: "shape", position: { x, y }, width: s.w, height: s.h, zIndex: shape === "boundary" ? -1 : 0, data: { label, shape, ...extra } };
};
const e = (id: string, source: string, target: string, label = "", data: DEdge["data"] = { arrow: "end" }): DEdge => ({ id, source, target, label, data });

/** Chooses the facing sides for edges without explicit handles, so connectors take the short route. */
export function withAutoHandles(d: Diagram): Diagram {
  const byId = new Map(d.nodes.map(x => [x.id, x]));
  const centre = (x: DNode) => ({ x: x.position.x + (x.width ?? 160) / 2, y: x.position.y + (x.height ?? 64) / 2 });
  return { ...d, edges: d.edges.map(ed => {
    const a = byId.get(ed.source), b = byId.get(ed.target);
    if (!a || !b || ed.sourceHandle || ed.targetHandle) return ed;
    const ca = centre(a), cb = centre(b), dx = cb.x - ca.x, dy = cb.y - ca.y;
    const [sh, th] = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? ["right", "left"] : ["left", "right"]) : (dy >= 0 ? ["bottom", "top"] : ["top", "bottom"]);
    return { ...ed, sourceHandle: sh, targetHandle: th };
  }) };
}

const rawTemplates: { id: string; kind: DiagramKind; title: string; diagram: () => Diagram }[] = [
  { id: "booking-use-case", kind: "use-case", title: "Appointment booking — use cases", diagram: () => ({ kind: "use-case", nodes: [
    n("sys", "boundary", "Appointment Booking System", 200, 0, {}, { w: 380, h: 430 }),
    n("student", "actor", "Student", 20, 120), n("staff", "actor", "Clinic staff", 640, 120),
    n("u1", "ellipse", "Sign in", 300, 40), n("u2", "ellipse", "Book appointment", 300, 140), n("u3", "ellipse", "Cancel appointment", 300, 240), n("u4", "ellipse", "Manage time slots", 300, 340),
  ], edges: [e("a1", "student", "u1", "", { arrow: "none" }), e("a2", "student", "u2", "", { arrow: "none" }), e("a3", "student", "u3", "", { arrow: "none" }), e("a4", "staff", "u4", "", { arrow: "none" }), e("a5", "u2", "u1", "«include»", { dashed: true, arrow: "end" })] }) },
  { id: "order-flow", kind: "flowchart", title: "Food order — flowchart", diagram: () => ({ kind: "flowchart", nodes: [
    n("s", "start", "Start", 160, 0), n("p1", "rect", "Choose items", 145, 80), n("d1", "diamond", "Cart empty?", 155, 180),
    n("p2", "rect", "Show message", 380, 198), n("p3", "parallelogram", "Enter address", 140, 320), n("p4", "rect", "Place order", 145, 420), n("x", "end", "End", 160, 520),
  ], edges: [e("f1", "s", "p1"), e("f2", "p1", "d1"), e("f3", "d1", "p2", "Yes"), e("f4", "p2", "p1"), e("f5", "d1", "p3", "No"), e("f6", "p3", "p4"), e("f7", "p4", "x")] }) },
  { id: "student-erd", kind: "erd", title: "Student enrolment — ERD", diagram: () => ({ kind: "erd", nodes: [
    n("st", "table", "students", 0, 40, { rows: ["id PK", "full_name", "email UNIQUE", "year_of_study"] }, { w: 200, h: 150 }),
    n("en", "table", "enrollments", 290, 40, { rows: ["student_id PK, FK", "course_id PK, FK", "grade"] }, { w: 200, h: 130 }),
    n("co", "table", "courses", 580, 40, { rows: ["id PK", "code UNIQUE", "title", "credits"] }, { w: 200, h: 150 }),
  ], edges: [e("r1", "st", "en", "1 — many", { arrow: "end" }), e("r2", "co", "en", "1 — many", { arrow: "end" })] }) },
  { id: "library-class", kind: "class", title: "Library — class diagram", diagram: () => ({ kind: "class", nodes: [
    n("b", "table", "Book", 0, 0, { rows: ["- isbn: string", "- title: string", "- available: boolean"], methods: ["+ borrow(member): Loan"] }, { w: 230, h: 170 }),
    n("m", "table", "Member", 330, 0, { rows: ["- id: string", "- name: string"], methods: ["+ loans(): Loan[]"] }, { w: 220, h: 150 }),
    n("l", "table", "Loan", 165, 230, { rows: ["- dueDate: Date", "- returned: boolean"], methods: ["+ isOverdue(): boolean"] }, { w: 230, h: 150 }),
  ], edges: [e("c1", "b", "l", "1 — 0..*"), e("c2", "m", "l", "1 — 0..*")] }) },
  { id: "order-dfd", kind: "dfd", title: "Online ordering — DFD level 1", diagram: () => ({ kind: "dfd", nodes: [
    n("cust", "rect", "Customer", 0, 120), n("p1", "circle", "1.0 Take order", 230, 20, {}, { w: 130, h: 130 }), n("p2", "circle", "2.0 Prepare order", 230, 210, {}, { w: 130, h: 130 }),
    n("d1", "datastore", "D1 Orders", 470, 120), n("kit", "rect", "Kitchen staff", 470, 280),
  ], edges: [e("g1", "cust", "p1", "order details"), e("g2", "p1", "d1", "new order"), e("g3", "d1", "p2", "pending orders"), e("g4", "p2", "kit", "ticket"), e("g5", "p2", "cust", "status")] }) },
  { id: "fullstack-architecture", kind: "architecture", title: "Full-stack architecture", diagram: () => ({ kind: "architecture", nodes: [
    n("u", "actor", "Student", 0, 60), n("fe", "rect", "React frontend (Vercel)", 140, 80, {}, { w: 190, h: 64 }), n("api", "rect", "Express API (Render)", 400, 80, {}, { w: 190, h: 64 }),
    n("db", "cylinder", "PostgreSQL (Supabase)", 420, 220, {}, { w: 150, h: 90 }), n("gh", "rounded", "GitHub + Actions", 140, 230),
  ], edges: [e("h1", "u", "fe", "HTTPS"), e("h2", "fe", "api", "JSON / REST"), e("h3", "api", "db", "SQL"), e("h4", "gh", "fe", "deploy", { dashed: true, arrow: "end" }), e("h5", "gh", "api", "deploy", { dashed: true, arrow: "end" })] }) },
  { id: "booking-state", kind: "state", title: "Booking — state machine", diagram: () => ({ kind: "state", nodes: [
    n("i", "circle", "", 0, 85, { color: "navy" }, { w: 30, h: 30 }), n("r", "rounded", "Requested", 80, 70), n("c", "rounded", "Confirmed", 300, 70), n("x", "rounded", "Cancelled", 300, 200), n("d", "end", "Completed", 520, 75),
  ], edges: [e("t1", "i", "r"), e("t2", "r", "c", "staff confirms"), e("t3", "r", "x", "student cancels"), e("t4", "c", "x", "cancel"), e("t5", "c", "d", "visit done")] }) },
  { id: "portfolio-sitemap", kind: "sitemap", title: "Portfolio — sitemap", diagram: () => ({ kind: "sitemap", nodes: [
    n("h", "page", "Home", 230, 0), n("a", "page", "About", 0, 160), n("p", "page", "Projects", 230, 160), n("c", "page", "Contact", 460, 160), n("pd", "page", "Project detail", 230, 310),
  ], edges: [e("s1", "h", "a", "", { arrow: "none" }), e("s2", "h", "p", "", { arrow: "none" }), e("s3", "h", "c", "", { arrow: "none" }), e("s4", "p", "pd", "", { arrow: "none" })] }) },
  { id: "home-wireframe", kind: "wireframe", title: "Home page — wireframe", diagram: () => ({ kind: "wireframe", nodes: [
    n("scr", "boundary", "Mobile home screen", 0, 0, {}, { w: 360, h: 560 }), n("nav", "rect", "Logo · Menu", 20, 40, {}, { w: 320, h: 50 }),
    n("h1", "text", "Book a clinic appointment", 20, 110, {}, { w: 320, h: 40 }), n("img", "image", "Hero image", 20, 160, {}, { w: 320, h: 140 }),
    n("in", "input", "Search services", 20, 320, {}, { w: 320, h: 42 }), n("btn", "button", "Book now", 120, 380, {}, { w: 120, h: 42 }),
    n("c1", "rect", "Card", 20, 440, {}, { w: 150, h: 100 }), n("c2", "rect", "Card", 190, 440, {}, { w: 150, h: 100 }),
  ], edges: [] }) },
];

/** Prebuilt examples based on the course's PBL projects. */
export const diagramTemplates = rawTemplates.map(t => ({ ...t, diagram: () => withAutoHandles(t.diagram()) }));

export function blankDiagram(kind: DiagramKind): Diagram { return { kind, nodes: [], edges: [] }; }

/* ---------- undo / redo ---------- */
export type History<T> = { past: T[]; present: T; future: T[] };
export const HISTORY_LIMIT = 60;
export function historyInit<T>(present: T): History<T> { return { past: [], present, future: [] }; }
export function historyPush<T>(h: History<T>, next: T): History<T> {
  if (JSON.stringify(next) === JSON.stringify(h.present)) return h;
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}
export function historyUndo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}
export function historyRedo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}

/* ---------- validation of saved / imported JSON ---------- */
const shapes = new Set<Shape>(["rect", "rounded", "ellipse", "diamond", "circle", "parallelogram", "cylinder", "actor", "note", "datastore", "start", "end", "boundary", "table", "page", "button", "input", "image", "text"]);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-50000, Math.min(50000, v)) : fallback);

/** Accepts only known fields and types; anything else is dropped. Max 400 nodes / 800 edges. */
export function sanitizeDiagram(input: unknown): Diagram | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const kind = diagramKinds.includes(raw.kind as DiagramKind) ? (raw.kind as DiagramKind) : "flowchart";
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) return null;
  const nodes: DNode[] = [];
  for (const item of raw.nodes.slice(0, 400)) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>; const d = (r.data ?? {}) as Record<string, unknown>; const p = (r.position ?? {}) as Record<string, unknown>;
    const shape = shapes.has(d.shape as Shape) ? (d.shape as Shape) : "rect";
    const id = str(r.id, 60); if (!id) continue;
    nodes.push({
      id, type: "shape", position: { x: num(p.x, 0), y: num(p.y, 0) },
      width: Math.max(20, Math.min(2000, num(r.width, defaultSize[shape]?.w ?? 160))), height: Math.max(20, Math.min(2000, num(r.height, defaultSize[shape]?.h ?? 64))),
      zIndex: shape === "boundary" ? -1 : 0,
      data: {
        label: str(d.label, 200), shape,
        ...(Array.isArray(d.rows) ? { rows: d.rows.slice(0, 40).map(x => str(x, 120)) } : {}),
        ...(Array.isArray(d.methods) ? { methods: d.methods.slice(0, 40).map(x => str(x, 120)) } : {}),
        ...(["cream", "peach", "sage", "navy", "white"].includes(d.color as string) ? { color: d.color as DNodeData["color"] } : {}),
      },
    });
  }
  const ids = new Set(nodes.map(x => x.id));
  const edges: DEdge[] = [];
  for (const item of raw.edges.slice(0, 800)) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>; const d = (r.data ?? {}) as Record<string, unknown>;
    const source = str(r.source, 60), target = str(r.target, 60);
    if (!ids.has(source) || !ids.has(target)) continue;
    edges.push({
      id: str(r.id, 60) || newId("e"), source, target, label: str(r.label, 120),
      sourceHandle: typeof r.sourceHandle === "string" ? r.sourceHandle.slice(0, 20) : null, targetHandle: typeof r.targetHandle === "string" ? r.targetHandle.slice(0, 20) : null,
      data: { dashed: d.dashed === true, arrow: d.arrow === "none" || d.arrow === "both" ? d.arrow : "end" },
    });
  }
  return { kind, nodes, edges };
}

/* ---------- Mermaid (text-based diagrams) ---------- */
export const mermaidTemplates: { id: string; label: string; code: string }[] = [
  { id: "flowchart", label: "Flowchart", code: `flowchart TD
  A([Start]) --> B[Choose items]
  B --> C{Cart empty?}
  C -- Yes --> D[Show message] --> B
  C -- No --> E[/Enter address/] --> F[Place order] --> G([End])` },
  { id: "use-case", label: "Use case (flowchart style)", code: `flowchart LR
  student((Student))
  staff((Clinic staff))
  subgraph System [Appointment Booking System]
    u1([Sign in])
    u2([Book appointment])
    u3([Cancel appointment])
    u4([Manage time slots])
  end
  student --- u1 & u2 & u3
  staff --- u4
  u2 -. include .-> u1` },
  { id: "sequence", label: "Sequence diagram", code: `sequenceDiagram
  actor S as Student
  participant F as React frontend
  participant A as Express API
  participant D as PostgreSQL
  S->>F: Click "Book"
  F->>A: POST /api/bookings
  A->>D: INSERT INTO bookings ...
  D-->>A: new row
  A-->>F: 201 Created (JSON)
  F-->>S: "Booking confirmed"` },
  { id: "class", label: "Class diagram", code: `classDiagram
  class Book {
    -string isbn
    -string title
    +borrow(member) Loan
  }
  class Member {
    -string id
    -string name
  }
  class Loan {
    -Date dueDate
    +isOverdue() bool
  }
  Book "1" --> "0..*" Loan
  Member "1" --> "0..*" Loan` },
  { id: "erd", label: "ER diagram", code: `erDiagram
  STUDENT ||--o{ ENROLLMENT : has
  COURSE ||--o{ ENROLLMENT : includes
  STUDENT {
    int id PK
    string full_name
    string email UK
  }
  COURSE {
    int id PK
    string code UK
    string title
  }
  ENROLLMENT {
    int student_id FK
    int course_id FK
    string grade
  }` },
  { id: "state", label: "State diagram", code: `stateDiagram-v2
  [*] --> Requested
  Requested --> Confirmed: staff confirms
  Requested --> Cancelled: student cancels
  Confirmed --> Cancelled: cancel
  Confirmed --> Completed: visit done
  Completed --> [*]` },
  { id: "journey", label: "User journey", code: `journey
  title Booking a clinic appointment
  section Find a slot
    Open the website: 4: Student
    Search for a service: 3: Student
  section Book
    Choose a time: 4: Student
    Confirm booking: 5: Student, Clinic staff` },
  { id: "activity", label: "Activity (flowchart)", code: `flowchart TD
  start((●)) --> a[Receive order]
  a --> b{Payment ok?}
  b -- yes --> c[Prepare food]
  b -- no --> d[Notify customer]
  c --> e[Deliver]
  d --> stop((◉))
  e --> stop` },
];

/** Mermaid diagram types allowed in StackVeya (first keyword of the source). */
export const allowedMermaidTypes = ["flowchart", "graph", "sequenceDiagram", "classDiagram", "erDiagram", "stateDiagram", "stateDiagram-v2", "journey", "gantt", "mindmap", "timeline", "C4Context", "C4Container", "C4Component", "C4Deployment", "block-beta", "architecture-beta"];
export function mermaidTypeOf(source: string): string | null {
  const first = source.split("\n").map(l => l.trim()).find(l => l && !l.startsWith("%%"));
  return first ? first.split(/\s+/)[0] : null;
}
export function validateMermaid(source: string): string | null {
  if (!source.trim()) return "Write a diagram first.";
  if (source.length > 20000) return "Keep diagrams under 20,000 characters.";
  if (/%%\s*\{\s*init/i.test(source) || /\binit\s*:/i.test(source.slice(0, 200))) return "Configuration (init) directives are not allowed here.";
  const type = mermaidTypeOf(source);
  if (!type || !allowedMermaidTypes.includes(type)) return `Start with a diagram type such as flowchart, sequenceDiagram, classDiagram, erDiagram or stateDiagram-v2.`;
  return null;
}
