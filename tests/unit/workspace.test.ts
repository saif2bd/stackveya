import { describe, expect, it } from "vitest";
import { buildPreviewDocument, codeTemplates, consoleBridge, HIDDEN_ERROR, languageOf, PREVIEW_SANDBOX, validateFileName } from "@/lib/code-workspace";
import { diagramKinds, diagramTemplates, historyInit, historyPush, historyRedo, historyUndo, mermaidTypeOf, sanitizeDiagram, validateMermaid, withAutoHandles } from "@/lib/diagram";
import { artifactInputSchema, artifactToolInfo, artifactTools, MAX_ARTIFACT_BYTES } from "@/lib/artifacts";
import { buildSrs, coverage, csvCell, emptyDoc, exampleDoc, newRow, nextId, riskLevel, riskScore, sanitizeRequirementsDoc, setPriority, toCsv } from "@/lib/requirements";
import { checkUrl, handlePractice, initialPracticeState, PRACTICE_BASE, readPath, runAssertions, toPostmanCollection, exampleRequests, type ApiResponse } from "@/lib/api-playground";
import { emptyRepo, missions, run, sanitizeRepo, tokenize, type Repo } from "@/lib/git-sim";
import { scanEnv, toEnvExample } from "@/lib/deploy-assistant";
import { docTemplates } from "@/lib/doc-templates";
import { workspaces, workspacesForMilestone, workspacesForStage } from "@/content/workspaces";
import { pblMilestones } from "@/content/practices";
import { stages } from "@/content/stages";

const milestoneKeys = new Set(pblMilestones.map(m => m.key));

describe("code workspace", () => {
  it("knows file languages and validates names", () => {
    expect(languageOf("index.html")).toBe("html");
    expect(languageOf("app.js")).toBe("javascript");
    expect(languageOf("a.php")).toBeNull();
    expect(validateFileName("about.html", ["index.html"])).toBeNull();
    expect(validateFileName("index.html", ["index.html"])).toMatch(/already/i);
    expect(validateFileName("../x.js", [])).not.toBeNull();
    expect(validateFileName("x.php", [])).not.toBeNull();
  });
  it("preview is sandboxed without same-origin access", () => {
    expect(PREVIEW_SANDBOX).toContain("allow-scripts");
    expect(PREVIEW_SANDBOX).not.toContain("allow-same-origin");
  });
  it("inlines linked CSS/JS and escapes closing tags", () => {
    const doc = buildPreviewDocument([
      { name: "index.html", content: '<link rel="stylesheet" href="style.css"><script src="script.js"></script><h1>Hi</h1>' },
      { name: "style.css", content: "h1{color:red}" },
      { name: "script.js", content: 'console.log("</script><b>x</b>")' },
    ], "index.html", "tok123");
    expect(doc).toContain("h1{color:red}");
    expect(doc).toContain("tok123");
    expect(doc).not.toContain('console.log("</script>');
    expect(doc).not.toContain('src="script.js"');
  });
  it("every template has an index.html", () => {
    for (const t of codeTemplates) expect(t.files.some(f => f.name === "index.html"), t.id).toBe(true);
  });
});

describe("diagram studio", () => {
  it("templates are valid, sanitise cleanly and use known kinds", () => {
    expect(diagramKinds.length).toBeGreaterThanOrEqual(15);
    for (const t of diagramTemplates) {
      const d = t.diagram();
      expect(diagramKinds).toContain(d.kind);
      const clean = sanitizeDiagram(d)!;
      expect(clean.nodes).toHaveLength(d.nodes.length);
      for (const e of d.edges) { expect(d.nodes.some(n => n.id === e.source)).toBe(true); expect(d.nodes.some(n => n.id === e.target)).toBe(true); }
    }
  });
  it("auto handles face each other", () => {
    const d = withAutoHandles({ kind: "flowchart", nodes: [
      { id: "a", type: "shape", position: { x: 0, y: 0 }, width: 100, height: 50, data: { label: "A", shape: "rect" } },
      { id: "b", type: "shape", position: { x: 400, y: 0 }, width: 100, height: 50, data: { label: "B", shape: "rect" } },
      { id: "c", type: "shape", position: { x: 0, y: 300 }, width: 100, height: 50, data: { label: "C", shape: "rect" } },
    ], edges: [{ id: "e1", source: "a", target: "b" }, { id: "e2", source: "a", target: "c" }] });
    expect(d.edges[0]).toMatchObject({ sourceHandle: "right", targetHandle: "left" });
    expect(d.edges[1]).toMatchObject({ sourceHandle: "bottom", targetHandle: "top" });
  });
  it("rejects malformed or oversized diagrams and unknown fields", () => {
    expect(sanitizeDiagram(null)).toBeNull();
    expect(sanitizeDiagram({ kind: "nope", nodes: [], edges: [] })?.kind).toBe("flowchart"); // unknown kinds fall back safely
    const many = { kind: "flowchart", nodes: Array.from({ length: 500 }, (_, i) => ({ id: `n${i}`, type: "shape", position: { x: i, y: i }, data: { label: "x", shape: "rect", onclick: "alert(1)" } })), edges: [] };
    const clean = sanitizeDiagram(many)!;
    expect(clean.nodes.length).toBeLessThanOrEqual(400);
    expect(JSON.stringify(clean)).not.toContain("onclick");
  });
  it("undo / redo history", () => {
    let h = historyInit(1); h = historyPush(h, 2); h = historyPush(h, 3);
    h = historyUndo(h); expect(h.present).toBe(2);
    h = historyRedo(h); expect(h.present).toBe(3);
  });
  it("Mermaid validation blocks init directives and unknown types", () => {
    expect(validateMermaid("flowchart TD\n A-->B")).toBeNull();
    expect(mermaidTypeOf("sequenceDiagram\n A->>B: hi")).toBe("sequenceDiagram");
    expect(validateMermaid('%%{init: {"securityLevel":"loose"}}%%\nflowchart TD\n A-->B')).not.toBeNull();
    expect(validateMermaid("notARealDiagram\n x")).not.toBeNull();
  });
});

describe("saved workspace artifacts", () => {
  const base = { project_id: "00000000-0000-4000-8000-000000000000", milestone_key: "requirements", tool: "requirements", kind: "requirements-set", title: "My SRS", content: { doc: {} } };
  it("accepts valid input and every tool has a page and a real milestone", () => {
    expect(artifactInputSchema.safeParse(base).success).toBe(true);
    for (const t of artifactTools) { expect(artifactToolInfo[t].href).toMatch(/^\/playground\//); expect(milestoneKeys.has(artifactToolInfo[t].defaultMilestone), t).toBe(true); }
  });
  it("rejects unknown tools, milestones, empty titles and oversized content", () => {
    expect(artifactInputSchema.safeParse({ ...base, tool: "shell" }).success).toBe(false);
    expect(artifactInputSchema.safeParse({ ...base, milestone_key: "x" }).success).toBe(false);
    expect(artifactInputSchema.safeParse({ ...base, title: " " }).success).toBe(false);
    expect(artifactInputSchema.safeParse({ ...base, content: { big: "x".repeat(MAX_ARTIFACT_BYTES + 10) } }).success).toBe(false);
  });
});

describe("requirements workspace", () => {
  it("generates sequential IDs without reusing numbers", () => {
    expect(nextId([{ id: "FR-1" }, { id: "FR-7" }], "FR")).toBe("FR-8");
    expect(newRow("functional", []).id).toBe("FR-1");
    expect(newRow("tests", [{ id: "TC-2" }]).id).toBe("TC-3");
  });
  it("scores risks", () => {
    expect(riskScore({ likelihood: "4", impact: "3" })).toBe(12);
    expect(riskLevel(12)).toBe("High"); expect(riskLevel(6)).toBe("Medium"); expect(riskLevel(2)).toBe("Low");
    expect(riskScore({ likelihood: "99", impact: "-3" })).toBe(5);
  });
  it("traceability coverage counts test cases and flags untested Musts", () => {
    const d = exampleDoc();
    const c = coverage(d);
    expect(c.total).toBe(11);
    expect(c.covered).toBe(2); // FR-3 and NFR-2
    expect(c.mustUncovered).toContain("FR-1");
    expect(c.mustUncovered).not.toContain("FR-3");
  });
  it("MoSCoW moves change priority in every table", () => {
    const d = setPriority(exampleDoc(), "US-2", "Could");
    expect(d.tables.stories.find(r => r.id === "US-2")!.priority).toBe("Could");
  });
  it("SRS contains every section and escapes table pipes", () => {
    const d = exampleDoc();
    d.tables.functional[0].requirement = "A | B";
    const srs = buildSrs(d, new Date("2027-01-01"));
    for (const h of ["# Software Requirements Specification — Student Appointment Booking", "## 3. Functional requirements", "## 6. Use case specifications", "## 8. Risks", "### 9.1 Traceability", "### 9.2 Test cases"]) expect(srs).toContain(h);
    expect(srs).toContain("A \\| B");
  });
  it("CSV escapes quotes and neutralises spreadsheet formulas", () => {
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(toCsv("risks", exampleDoc().tables.risks).split("\r\n")[0]).toContain("Score");
  });
  it("sanitises saved documents", () => {
    expect(sanitizeRequirementsDoc("x")).toBeNull();
    const d = sanitizeRequirementsDoc({ projectName: "P", tables: { functional: [{ id: "FR-1", requirement: "r", evil: "<script>" }] }, trace: { "bad id": {}, "FR-1": { tests: "TC-1" } } })!;
    expect(d.tables.functional[0]).not.toHaveProperty("evil");
    expect(Object.keys(d.trace)).toEqual(["FR-1"]);
    expect(emptyDoc().tables.tests).toEqual([]);
  });
});

describe("API playground", () => {
  it("URL rules: https, localhost, practice; no credentials in URL", () => {
    expect(checkUrl(`${PRACTICE_BASE}/api/tasks`)).toMatchObject({ ok: true, practice: true });
    expect(checkUrl("https://jsonplaceholder.typicode.com/todos/1")).toMatchObject({ ok: true, practice: false });
    expect(checkUrl("http://localhost:3000/api")).toMatchObject({ ok: true });
    expect(checkUrl("http://example.com").ok).toBe(false);
    expect(checkUrl("https://user:pass@example.com").ok).toBe(false);
    expect(checkUrl("javascript:alert(1)").ok).toBe(false);
  });
  it("practice API implements CRUD, validation and auth", () => {
    let s = initialPracticeState();
    const u = (p: string) => new URL(PRACTICE_BASE + p);
    const json = { "content-type": "application/json" };
    let r = handlePractice(s, "POST", u("/api/tasks"), json, '{"title":"Write tests"}'); s = r.state;
    expect(r.res.status).toBe(201); expect(JSON.parse(r.res.body).id).toBe(3);
    expect(handlePractice(s, "POST", u("/api/tasks"), json, '{"title":"x"}').res.status).toBe(400);
    expect(handlePractice(s, "POST", u("/api/tasks"), {}, '{"title":"Valid"}').res.status).toBe(415);
    expect(handlePractice(s, "POST", u("/api/tasks"), json, "{bad").res.status).toBe(400);
    r = handlePractice(s, "PATCH", u("/api/tasks/3"), json, '{"done":true}'); s = r.state;
    expect(JSON.parse(r.res.body).done).toBe(true);
    expect(handlePractice(s, "GET", u("/api/tasks?done=true"), {}, "").res.body).toContain("Write tests");
    r = handlePractice(s, "DELETE", u("/api/tasks/3"), {}, ""); s = r.state;
    expect(r.res.status).toBe(204);
    expect(handlePractice(s, "GET", u("/api/tasks/3"), {}, "").res.status).toBe(404);
    expect(handlePractice(s, "GET", u("/api/me"), {}, "").res.status).toBe(401);
    expect(handlePractice(s, "GET", u("/api/me"), { authorization: "Bearer demo-token" }, "").res.status).toBe(200);
    expect(JSON.parse(handlePractice(s, "GET", u("/api/students?year=2"), {}, "").res.body)).toHaveLength(2);
  });
  it("assertions read JSON paths safely (no eval, no prototype access)", () => {
    expect(readPath({ data: [{ title: "a" }] }, "data[0].title")).toBe("a");
    expect(readPath({}, "__proto__.polluted")).toBeUndefined();
    const res: ApiResponse = { status: 201, statusText: "Created", headers: { "content-type": "application/json" }, body: '{"id":3,"done":false}', timeMs: 40, sizeBytes: 20, source: "practice" };
    const out = runAssertions([
      { id: "1", type: "status", target: "", expected: "201" }, { id: "2", type: "jsonEquals", target: "done", expected: "false" },
      { id: "3", type: "jsonExists", target: "missing", expected: "" }, { id: "4", type: "headerContains", target: "Content-Type", expected: "json" }, { id: "5", type: "timeBelow", target: "", expected: "10" },
    ], res);
    expect(out.map(o => o.pass)).toEqual([true, true, false, true, false]);
  });
  it("exports a Postman v2.1 collection with tests", () => {
    const c = toPostmanCollection("Demo", exampleRequests());
    expect(c.info.schema).toContain("v2.1.0");
    expect(c.item).toHaveLength(5);
    expect(JSON.stringify(c.item[0])).toContain("pm.response.to.have.status(200)");
  });
});

describe("Git simulator", () => {
  const exec = (r: Repo, ...cmds: string[]) => cmds.reduce((repo, c) => run(repo, c).repo, r);
  it("tokenises quoted arguments", () => { expect(tokenize('git commit -m "Add home page"')).toEqual(["git", "commit", "-m", "Add home page"]); });
  it("requires init, stages, commits and completes missions 1–5", () => {
    expect(run(emptyRepo(), "git status").ok).toBe(false);
    let r = exec(emptyRepo(), "git init", "git add index.html", 'git commit -m "Add homepage"', 'edit index.html "<h1>My site</h1>"', "git add .", 'git commit -m "Update heading"',
      "git switch -c feature/contact", "touch contact.html", "git add .", 'git commit -m "Add contact page"', "git switch main", "git merge feature/contact");
    for (const m of missions.slice(0, 5)) expect(m.check(r), m.id).toBe(true);
    expect(run(r, "git log --oneline").output).toContain("HEAD -> main");
    expect(run(r, "git push").ok).toBe(false); // honest: no remotes in the simulator
    r = exec(r, "git branch -d feature/contact");
    expect(Object.keys(r.branches)).toEqual(["main"]);
  });
  it("detects and resolves a merge conflict", () => {
    let r = exec(emptyRepo(), "git init", "git add .", 'git commit -m "one"', "git branch idea", 'edit index.html "main version"', "git add .", 'git commit -m "main change"', "git switch idea", 'edit index.html "idea version"', "git add .", 'git commit -m "idea change"', "git switch main");
    const merged = run(r, "git merge idea");
    expect(merged.ok).toBe(false);
    expect(merged.output).toContain("CONFLICT");
    r = merged.repo;
    expect(run(r, 'git commit -m "x"').ok).toBe(false);
    r = exec(r, 'edit index.html "both versions"', "git add index.html");
    expect(r.conflict).toBeNull();
    r = exec(r, 'git commit -m "Merge idea"');
    expect(missions.find(m => m.id === "conflict")!.check(r)).toBe(true);
  });
  it("refuses switching with uncommitted changes and rejects bad names", () => {
    const r = exec(emptyRepo(), "git init", "git add .", 'git commit -m "one"', "git branch b", 'edit index.html "dirty"', "git add .");
    expect(run(r, "git switch b").ok).toBe(false);
    expect(run(r, "git branch ../evil").ok).toBe(false);
  });
  it("sanitises saved repositories", () => {
    expect(sanitizeRepo({})).toBeNull();
    const r = exec(emptyRepo(), "git init", "git add .", 'git commit -m "one"');
    expect(sanitizeRepo(JSON.parse(JSON.stringify(r)))!.seq).toBe(1);
  });
});

describe("deployment assistant", () => {
  it("flags browser-exposed secrets and real credentials", () => {
    const f = scanEnv(["NEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co", "NEXT_PUBLIC_SUPABASE_ANON_KEY=abc", "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=abc", "VITE_OPENAI_API_KEY=sk-abcdefghijklmnopqrstuvwxyz", "DATABASE_URL=postgres://u:secretpw@db.example.com/app", "API_URL=http://localhost:4000"].join("\n"));
    const at = (line: number) => f.filter(x => x.line === line).map(x => x.severity);
    expect(at(1)).toEqual([]); expect(at(2)).toEqual([]);
    expect(at(3)).toContain("danger"); expect(at(4)).toContain("danger");
    expect(at(5)).toContain("warning"); expect(at(6)).toContain("warning");
  });
  it(".env.example keeps names only", () => {
    expect(toEnvExample("A=1\n# note\nexport B=\"two\"")).toBe("A=\n# note\nexport B=");
  });
});

describe("workspace catalogue", () => {
  it("every workspace links to a playground page, real stages and real milestones", () => {
    for (const w of workspaces) {
      expect(w.href).toMatch(/^\/playground\//);
      for (const n of w.stages) expect(stages.some(s => s.number === n)).toBe(true);
      for (const k of w.milestones) expect(milestoneKeys.has(k), `${w.id}:${k}`).toBe(true);
    }
    for (const t of docTemplates) expect(milestoneKeys.has(t.milestone), t.id).toBe(true);
  });
  it("the stakeholder's workspace categories all exist, honestly classified", () => {
    for (const id of ["code", "sql", "api", "diagrams", "uiux", "requirements", "git", "testing", "docs", "deploy"]) expect(workspaces.find(w => w.id === id)?.kind).toBe("built-in");
    expect(workspaces.find(w => w.id === "figma")?.kind).toBe("preview");
    expect(workspaces.find(w => w.id === "stackblitz")?.kind).toBe("embedded");
    expect(workspacesForStage(5).map(w => w.id)).toContain("sql");
    expect(workspacesForMilestone("requirements").map(w => w.id)).toContain("requirements");
  });
});

describe("site search", async () => {
  const { buildSearchIndex, searchIndex } = await import("@/lib/search");
  const index = buildSearchIndex();
  it("indexes every stage, workspace, project and milestone with internal links", () => {
    expect(index.filter(e => e.type === "Stage")).toHaveLength(10);
    expect(index.filter(e => e.type === "Milestone")).toHaveLength(19);
    expect(index.filter(e => e.type === "Project")).toHaveLength(10);
    expect(index.filter(e => e.type === "Workspace")).toHaveLength(workspaces.length);
    for (const e of index) expect(e.href.startsWith("/"), e.title).toBe(true);
  });
  it("ranks title matches first and requires every word", () => {
    expect(searchIndex(index, "diagram studio")[0].title).toBe("Diagram Studio");
    expect(searchIndex(index, "React")[0].title).toBe("React");
    expect(searchIndex(index, "erd").length).toBeGreaterThan(0);
    expect(searchIndex(index, "react zzzz")).toEqual([]);
    expect(searchIndex(index, "   ")).toEqual([]);
    expect(() => searchIndex(index, "c++ (.*")).not.toThrow();
  });
});

describe("preview console bridge", () => {
  it("explains errors whose details the browser hides, and keeps the others", () => {
    const handlers: Record<string, (e: unknown) => void> = {};
    const sent: string[] = [];
    const js = consoleBridge("t").replace(/^<script>|<\/script>$/g, "");
    new Function("window", "parent", "console", js)(
      { addEventListener: (name: string, fn: (e: unknown) => void) => { handlers[name] = fn; } },
      { postMessage: (m: { args: string[] }) => { sent.push(m.args[0]); } }, {},
    );
    handlers.error({ message: "Script error.", lineno: 0 });
    handlers.error({ message: "x is not defined", lineno: 3 });
    expect(sent).toEqual([HIDDEN_ERROR, "x is not defined (line 3)"]);
  });
});
