import type { Diagram, DiagramKind } from "@/lib/diagram";

/**
 * Guided diagram exercises. Each step is checked automatically against the learner's diagram,
 * so learners practise drawing instead of only reading theory.
 */
export type Step = { text: string; hint: string; check: (d: Diagram) => boolean };
export type Exercise = { id: string; kind: DiagramKind; title: string; scenario: string; outcome: string; steps: Step[] };

const shapes = (d: Diagram, ...s: string[]) => d.nodes.filter(n => s.includes(n.data.shape));
const labelled = (d: Diagram, re: RegExp, ...s: string[]) => shapes(d, ...s).filter(n => re.test(n.data.label));
const connectedTo = (d: Diagram, a: string, b: string) => d.edges.some(e => (e.source === a && e.target === b) || (e.source === b && e.target === a));
const rowsOf = (n: { data: { rows?: string[] } }) => (n.data.rows ?? []).join("\n");
const methodsOf = (n: { data: { methods?: string[] } }) => (n.data.methods ?? []).join("\n");
const degree = (d: Diagram, id: string) => d.edges.filter(e => e.source === id || e.target === id).length;

export const exercises: Exercise[] = [
  { id: "uc-library", kind: "use-case", title: "Use case: library borrowing", outcome: "Identify actors, goals and the system boundary.",
    scenario: "Students search the catalogue and borrow books. Librarians add new books. Borrowing needs the student to be signed in.",
    steps: [
      { text: "Add a system boundary named “Library System”.", hint: "Use the Boundary shape and rename it.", check: d => labelled(d, /library/i, "boundary").length > 0 },
      { text: "Add two actors: Student and Librarian.", hint: "Actors stand outside the boundary.", check: d => labelled(d, /student/i, "actor").length > 0 && labelled(d, /librarian/i, "actor").length > 0 },
      { text: "Add at least three use cases (ovals) such as Search catalogue, Borrow book, Add book.", hint: "Name use cases with a verb + noun.", check: d => shapes(d, "ellipse").length >= 3 },
      { text: "Connect every actor to at least one use case.", hint: "Drag from a dot on the actor to the oval.", check: d => shapes(d, "actor").length >= 2 && shapes(d, "actor").every(a => degree(d, a.id) > 0) },
      { text: "Add a dashed «include» from Borrow book to a Sign in use case.", hint: "Select the edge, tick Dashed and label it «include».", check: d => d.edges.some(e => e.data?.dashed && /include/i.test(e.label ?? "")) },
    ] },
  { id: "erd-shop", kind: "erd", title: "ERD: online shop", outcome: "Model entities, keys and one-to-many relationships.",
    scenario: "A customer places many orders. Each order contains many products through order items.",
    steps: [
      { text: "Add tables Customer, Order, Product and OrderItem.", hint: "Use the Table shape; one per entity.", check: d => ["customer", "order", "product", "item"].every(w => labelled(d, new RegExp(w, "i"), "table").length > 0) },
      { text: "Give every table a primary key row (e.g. id PK).", hint: "Edit rows in the inspector: one row per line.", check: d => shapes(d, "table").length >= 4 && shapes(d, "table").every(t => /\bPK\b|primary/i.test(rowsOf(t))) },
      { text: "Add foreign keys: Order.customer_id and OrderItem.order_id, OrderItem.product_id.", hint: "Mark them FK.", check: d => shapes(d, "table").filter(t => /\bFK\b/i.test(rowsOf(t))).length >= 2 },
      { text: "Connect the tables with relationship lines (Customer–Order, Order–OrderItem, Product–OrderItem).", hint: "Label each edge 1..* to show cardinality.", check: d => d.edges.length >= 3 },
      { text: "Label at least two relationships with their cardinality (e.g. 1..*).", hint: "Select an edge and type a label.", check: d => d.edges.filter(e => /\d|\*|many|one/i.test(e.label ?? "")).length >= 2 },
    ] },
  { id: "flow-login", kind: "flowchart", title: "Flowchart: sign-in", outcome: "Show a process with a decision and both outcomes.",
    scenario: "A user enters email and password. If they are correct the dashboard opens; otherwise an error is shown and the user tries again.",
    steps: [
      { text: "Start with a Start terminator.", hint: "The Start shape.", check: d => shapes(d, "start", "end").length >= 1 },
      { text: "Add a process “Enter email and password”.", hint: "Rectangle = process.", check: d => labelled(d, /email|password/i, "rect").length > 0 },
      { text: "Add a decision diamond “Correct?”.", hint: "Decisions ask a yes/no question.", check: d => shapes(d, "diamond").length >= 1 },
      { text: "Give the decision two labelled exits: Yes and No.", hint: "Label the two edges leaving the diamond.", check: d => shapes(d, "diamond").some(x => { const outs = d.edges.filter(e => e.source === x.id || e.target === x.id).map(e => (e.label ?? "").toLowerCase()); return outs.includes("yes") && outs.includes("no"); }) },
      { text: "Loop the No path back to the input step.", hint: "Connect the error step back to “Enter email and password”.", check: d => { const input = labelled(d, /email|password/i, "rect")[0]; return !!input && d.edges.filter(e => e.target === input.id || e.source === input.id).length >= 2; } },
    ] },
  { id: "class-booking", kind: "class", title: "Class diagram: booking", outcome: "Show classes with attributes, methods and associations.",
    scenario: "A Student makes Bookings for TimeSlots. A Booking can be cancelled.",
    steps: [
      { text: "Add classes Student, Booking and TimeSlot.", hint: "Use the ClassName shape.", check: d => ["student", "booking", "slot"].every(w => labelled(d, new RegExp(w, "i"), "table").length > 0) },
      { text: "Give each class at least one attribute.", hint: "Attributes go in the rows box, e.g. - name: string.", check: d => shapes(d, "table").length >= 3 && shapes(d, "table").every(c => rowsOf(c).trim().length > 0) },
      { text: "Add a cancel() method to Booking.", hint: "Methods go in the methods box.", check: d => labelled(d, /booking/i, "table").some(c => /cancel\s*\(/i.test(methodsOf(c))) },
      { text: "Associate Student–Booking and Booking–TimeSlot.", hint: "Connect the classes.", check: d => { const s = labelled(d, /student/i, "table")[0], b = labelled(d, /booking/i, "table")[0], t = labelled(d, /slot/i, "table")[0]; return !!(s && b && t) && connectedTo(d, s.id, b.id) && connectedTo(d, b.id, t.id); } },
    ] },
];

export const exerciseProgress = (ex: Exercise, d: Diagram) => ex.steps.map(s => { try { return s.check(d); } catch { return false; } });
