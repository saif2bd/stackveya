import { describe, expect, it } from "vitest";
import { casesCsv, defectsCsv, emptyTestingDoc, exampleTestingDoc, newCase, newDefect, recordResult, sanitizeTestingDoc, summary, testReportMarkdown } from "@/lib/testing-studio";
import { blankUiux, fit, frameSize, makeElement, nextY, prototypeIssues, sanitizeUiux, uiuxTemplates } from "@/lib/uiux";
import { autoLayout } from "@/lib/diagram-layout";
import { exerciseProgress, exercises } from "@/lib/diagram-exercises";
import { diagramTemplates, makeNode, type Diagram } from "@/lib/diagram";
import { resolveResource, savedResourceSchema } from "@/lib/saved-resources";
import { artifactInputSchema, artifactToolInfo, artifactTools } from "@/lib/artifacts";
import { workspaces } from "@/content/workspaces";

describe("Testing Studio", () => {
  it("numbers cases and defects and records results", () => {
    let d = emptyTestingDoc();
    const c = newCase(d); expect(c.id).toBe("TC-1");
    d = { ...d, cases: [{ ...c, title: "Book a slot" }] };
    const r = recordResult(d, "TC-1", "Fail", new Date("2027-01-10"));
    expect(r.needsDefect).toBe(true);
    expect(r.doc.cases[0]).toMatchObject({ status: "Fail", lastRun: "2027-01-10" });
    const bug = newDefect(r.doc, r.doc.cases[0]);
    expect(bug).toMatchObject({ id: "BUG-1", testCase: "TC-1", status: "Open" });
    const withBug = { ...r.doc, defects: [bug] };
    expect(recordResult(withBug, "TC-1", "Fail").needsDefect).toBe(false); // already tracked
  });
  it("summarises results and decides release readiness", () => {
    const ex = exampleTestingDoc();
    const s = summary(ex);
    expect(s).toMatchObject({ total: 4, executed: 2, passRate: 50, openDefects: 1, releaseReady: false });
    expect(s.bySeverity.High).toBe(1);
    const ready = { ...ex, cases: ex.cases.map(c => ({ ...c, status: "Pass" as const })), defects: ex.defects.map(d => ({ ...d, status: "Verified" as const })) };
    expect(summary(ready).releaseReady).toBe(true);
    expect(summary(emptyTestingDoc()).releaseReady).toBe(false);
  });
  it("exports report and CSV safely, sanitises saved docs", () => {
    const ex = exampleTestingDoc();
    expect(testReportMarkdown(ex)).toContain("| Open defects | 1 (Critical 0, High 1");
    ex.cases[0].title = "=cmd|' /C calc'!A0";
    expect(casesCsv(ex)).toContain("TC-1,'=cmd|' /C calc'!A0,");
    expect(defectsCsv(ex).split("\r\n")).toHaveLength(2);
    expect(sanitizeTestingDoc("x")).toBeNull();
    const clean = sanitizeTestingDoc({ cases: [{ id: "TC-1", status: "Hacked", type: "x", evil: 1 }], defects: [{ severity: "Apocalyptic" }] })!;
    expect(clean.cases[0]).toMatchObject({ status: "Not run", type: "Functional" });
    expect(clean.cases[0]).not.toHaveProperty("evil");
    expect(clean.defects[0].severity).toBe("Medium");
  });
});

describe("UI/UX Studio", () => {
  it("keeps elements on the grid and inside the frame", () => {
    const e = fit({ id: "a", type: "button", x: -50, y: 9999, w: 3, h: 5000, label: "", link: "" }, "mobile");
    expect(e.x).toBe(0); expect(e.w).toBe(16); expect(e.h).toBe(frameSize.mobile.h); expect(e.y + e.h).toBeLessThanOrEqual(frameSize.mobile.h);
    expect(makeElement("header", "desktop", 0)).toMatchObject({ x: 0, w: 1200 });
    const s = blankUiux().screens[0]; expect(nextY(s)).toBe(16);
  });
  it("templates form a working prototype", () => {
    for (const t of uiuxTemplates) { const d = t.make(); expect(prototypeIssues(d), t.id).toEqual([]); expect(d.screens.some(s => s.elements.some(e => e.link))).toBe(true); }
  });
  it("detects broken links and unreachable screens", () => {
    const d = uiuxTemplates[0].make();
    d.screens[0].elements = d.screens[0].elements.map(e => ({ ...e, link: "" }));
    expect(prototypeIssues(d).some(i => i.includes("cannot be reached"))).toBe(true);
    d.screens[0].elements[0].link = "missing";
    expect(prototypeIssues(d).some(i => i.includes("deleted screen"))).toBe(true);
  });
  it("sanitises saved wireframes", () => {
    expect(sanitizeUiux({})).toBeNull();
    const d = sanitizeUiux({ start: "nope", screens: [{ name: "A", device: "tv", elements: [{ type: "script", x: 1 }, { type: "button", x: 3, y: 3, w: 100, h: 40, label: "Go", onclick: "x" }] }] })!;
    expect(d.screens[0].device).toBe("mobile");
    expect(d.screens[0].elements).toHaveLength(1);
    expect(d.screens[0].elements[0]).not.toHaveProperty("onclick");
    expect(d.start).toBe(d.screens[0].id);
  });
});

describe("Diagram Studio: auto-arrange and guided exercises", () => {
  it("arranges a flow into ordered layers without overlaps", () => {
    const d = diagramTemplates.find(t => t.id === "order-flow")!.diagram();
    const tb = autoLayout(d, "TB");
    const ys = tb.nodes.map(n => n.position.y);
    expect(new Set(ys).size).toBeGreaterThan(1);
    const edgeDown = tb.edges.filter(e => { const s = tb.nodes.find(n => n.id === e.source)!, t = tb.nodes.find(n => n.id === e.target)!; return t.position.y > s.position.y; }).length;
    expect(edgeDown).toBeGreaterThanOrEqual(Math.floor(tb.edges.length / 2));
    const lr = autoLayout(d, "LR");
    expect(new Set(lr.nodes.map(n => n.position.x)).size).toBeGreaterThan(1);
    for (const a of tb.nodes) for (const b of tb.nodes) if (a.id < b.id) {
      const ov = a.position.x < b.position.x + (b.width ?? 160) && b.position.x < a.position.x + (a.width ?? 160) && a.position.y < b.position.y + (b.height ?? 64) && b.position.y < a.position.y + (a.height ?? 64);
      expect(ov, `${a.id}/${b.id}`).toBe(false);
    }
  });
  it("handles cycles, unconnected nodes and keeps containers in place", () => {
    const n = (id: string, shape = "rect") => ({ ...makeNode({ shape: shape as never, label: id }, { x: 5, y: 5 }), id });
    const d: Diagram = { kind: "flowchart", nodes: [n("a"), n("b"), n("c"), n("box", "boundary")], edges: [{ id: "1", source: "a", target: "b" }, { id: "2", source: "b", target: "a" }] };
    const out = autoLayout(d);
    expect(out.nodes.find(x => x.id === "box")!.position).toEqual({ x: 5, y: 5 });
    expect(out.nodes.find(x => x.id === "a")!.position).not.toEqual(out.nodes.find(x => x.id === "b")!.position);
  });
  it("exercise steps are checked against the diagram", () => {
    const ex = exercises.find(e => e.id === "flow-login")!;
    const empty: Diagram = { kind: "flowchart", nodes: [], edges: [] };
    expect(exerciseProgress(ex, empty).every(x => !x)).toBe(true);
    const start = { ...makeNode({ shape: "start", label: "Start" }, { x: 0, y: 0 }), id: "s" };
    const input = { ...makeNode({ shape: "rect", label: "Enter email and password" }, { x: 0, y: 100 }), id: "i" };
    const dec = { ...makeNode({ shape: "diamond", label: "Correct?" }, { x: 0, y: 200 }), id: "d" };
    const err = { ...makeNode({ shape: "rect", label: "Show error" }, { x: 200, y: 200 }), id: "e" };
    const ok = { ...makeNode({ shape: "end", label: "Dashboard" }, { x: 0, y: 300 }), id: "o" };
    const solved: Diagram = { kind: "flowchart", nodes: [start, input, dec, err, ok], edges: [
      { id: "1", source: "s", target: "i" }, { id: "2", source: "i", target: "d" }, { id: "3", source: "d", target: "o", label: "Yes" }, { id: "4", source: "d", target: "e", label: "No" }, { id: "5", source: "e", target: "i" }] };
    expect(exerciseProgress(ex, solved)).toEqual([true, true, true, true, true]);
    for (const e of exercises) expect(e.steps.length).toBeGreaterThanOrEqual(4);
  });
});

describe("saved resources and new tools", () => {
  it("validates and resolves bookmarks", () => {
    expect(savedResourceSchema.safeParse({ type: "tool", slug: "react" }).success).toBe(true);
    expect(savedResourceSchema.safeParse({ type: "tool", slug: "../x" }).success).toBe(false);
    expect(resolveResource("tool", "react")?.href).toBe("/tools/react");
    expect(resolveResource("workspace", "testing")?.href).toBe("/playground/testing");
    expect(resolveResource("tool", "no-such-tool")).toBeNull();
  });
  it("Testing and UI/UX studios can save to projects", () => {
    expect(artifactTools).toContain("testing"); expect(artifactTools).toContain("uiux");
    expect(artifactToolInfo.testing.href).toBe("/playground/testing");
    expect(artifactInputSchema.safeParse({ project_id: "00000000-0000-4000-8000-000000000000", milestone_key: "testing", tool: "testing", kind: "test-plan", title: "Tests", content: { doc: {} } }).success).toBe(true);
  });
  it("the eleven studios named in the brief exist with their own pages", () => {
    const names = ["Code Studio", "Diagram Studio", "Database Studio", "API Studio", "Requirements Studio", "UI/UX Studio", "Prompt Studio", "Git Workspace", "Testing Studio", "Documentation Studio", "Deployment Assistant"];
    for (const n of names) { const w = workspaces.find(x => x.title === n); expect(w, n).toBeDefined(); expect(w!.kind).toBe("built-in"); expect(w!.href).toMatch(/^\/playground\/[a-z]+$/); }
  });
});
