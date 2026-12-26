/**
 * API Playground logic (pure, unit-tested).
 * - The Practice API is a small REST API that runs entirely in the learner's browser (no server).
 * - Real requests go directly from the browser to the URL the learner types (CORS applies).
 *   StackVeya never proxies requests, so it cannot be used to reach internal networks (no SSRF).
 */
export const PRACTICE_BASE = "https://practice-api.stackveya.test";
export const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type Method = (typeof methods)[number];
export type KV = { key: string; value: string; enabled: boolean };
export type ApiRequest = { id: string; name: string; method: Method; url: string; headers: KV[]; body: string; tests: Assertion[] };
export type ApiResponse = { status: number; statusText: string; headers: Record<string, string>; body: string; timeMs: number; sizeBytes: number; source: "practice" | "network" };

export type Assertion = { id: string; type: "status" | "bodyContains" | "jsonEquals" | "jsonExists" | "timeBelow" | "headerContains"; target: string; expected: string };
export type AssertionResult = { id: string; label: string; pass: boolean; detail: string };

/* ---------- URL rules ---------- */
export function checkUrl(raw: string): { ok: true; url: URL; practice: boolean } | { ok: false; error: string } {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return { ok: false, error: "Enter a full URL, e.g. https://jsonplaceholder.typicode.com/todos/1" }; }
  if (url.username || url.password) return { ok: false, error: "Do not put usernames or passwords in the URL. Use an Authorization header." };
  if (url.origin === PRACTICE_BASE) return { ok: true, url, practice: true };
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol === "https:" || (url.protocol === "http:" && local)) return { ok: true, url, practice: false };
  return { ok: false, error: "Use https:// (or http://localhost for an API running on your own computer)." };
}

/* ---------- Practice API (in-browser) ---------- */
type Task = { id: number; title: string; done: boolean };
type Student = { id: number; name: string; year: number; email: string };
export type PracticeState = { tasks: Task[]; students: Student[]; nextId: number };
export const initialPracticeState = (): PracticeState => ({
  tasks: [{ id: 1, title: "Draw the ERD", done: true }, { id: 2, title: "Build the tasks API", done: false }],
  students: [{ id: 1, name: "Aina Rahman", year: 2, email: "aina@example.edu" }, { id: 2, name: "Ben Tan", year: 2, email: "ben@example.edu" }, { id: 3, name: "Chloe Lim", year: 3, email: "chloe@example.edu" }],
  nextId: 3,
});

export const practiceRoutes = [
  "GET /api/tasks", "GET /api/tasks/:id", "POST /api/tasks  {\"title\": \"…\"}", "PATCH /api/tasks/:id  {\"done\": true}", "PUT /api/tasks/:id  {\"title\": \"…\", \"done\": false}",
  "DELETE /api/tasks/:id", "GET /api/students?year=2", "GET /api/me  (needs header Authorization: Bearer demo-token)",
];

const json = (status: number, body: unknown, statusText: string) => ({ status, statusText, body: body === null ? "" : JSON.stringify(body, null, 2), headers: { "content-type": "application/json; charset=utf-8" } });

export function handlePractice(state: PracticeState, method: Method, url: URL, headers: Record<string, string>, rawBody: string): { state: PracticeState; res: Omit<ApiResponse, "timeMs" | "sizeBytes" | "source"> } {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  let body: Record<string, unknown> = {};
  if (rawBody.trim() && ["POST", "PUT", "PATCH"].includes(method)) {
    if (!(headers["content-type"] ?? "").includes("application/json")) return { state, res: json(415, { error: "Send JSON with the header Content-Type: application/json" }, "Unsupported Media Type") };
    try { const parsed = JSON.parse(rawBody); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(); body = parsed; }
    catch { return { state, res: json(400, { error: "Request body is not valid JSON" }, "Bad Request") }; }
  }
  const taskMatch = /^\/api\/tasks\/(\d+)$/.exec(path);
  if (path === "/api/tasks") {
    if (method === "GET") {
      const done = url.searchParams.get("done");
      const list = done === null ? state.tasks : state.tasks.filter(t => String(t.done) === done);
      return { state, res: json(200, list, "OK") };
    }
    if (method === "POST") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (title.length < 3 || title.length > 100) return { state, res: json(400, { error: "title must be 3-100 characters" }, "Bad Request") };
      const task = { id: state.nextId, title, done: false };
      return { state: { ...state, tasks: [...state.tasks, task], nextId: state.nextId + 1 }, res: { ...json(201, task, "Created"), headers: { "content-type": "application/json; charset=utf-8", location: `/api/tasks/${task.id}` } } };
    }
    return { state, res: json(405, { error: `${method} is not allowed on /api/tasks` }, "Method Not Allowed") };
  }
  if (taskMatch) {
    const id = Number(taskMatch[1]);
    const task = state.tasks.find(t => t.id === id);
    if (!task) return { state, res: json(404, { error: "Task not found" }, "Not Found") };
    if (method === "GET") return { state, res: json(200, task, "OK") };
    if (method === "DELETE") return { state: { ...state, tasks: state.tasks.filter(t => t.id !== id) }, res: json(204, null, "No Content") };
    if (method === "PATCH" || method === "PUT") {
      const next = { ...task };
      if (method === "PUT" && (typeof body.title !== "string" || typeof body.done !== "boolean")) return { state, res: json(400, { error: "PUT needs both title (string) and done (boolean)" }, "Bad Request") };
      if ("title" in body) { if (typeof body.title !== "string" || body.title.trim().length < 3) return { state, res: json(400, { error: "title must be 3-100 characters" }, "Bad Request") }; next.title = body.title.trim().slice(0, 100); }
      if ("done" in body) { if (typeof body.done !== "boolean") return { state, res: json(400, { error: "done must be true or false" }, "Bad Request") }; next.done = body.done; }
      return { state: { ...state, tasks: state.tasks.map(t => (t.id === id ? next : t)) }, res: json(200, next, "OK") };
    }
    return { state, res: json(405, { error: `${method} is not allowed here` }, "Method Not Allowed") };
  }
  if (path === "/api/students" && method === "GET") {
    const year = url.searchParams.get("year");
    return { state, res: json(200, year ? state.students.filter(s => String(s.year) === year) : state.students, "OK") };
  }
  if (path === "/api/me" && method === "GET") {
    if ((headers.authorization ?? "") !== "Bearer demo-token") return { state, res: { ...json(401, { error: "Missing or invalid token" }, "Unauthorized"), headers: { "content-type": "application/json; charset=utf-8", "www-authenticate": "Bearer" } } };
    return { state, res: json(200, { id: 1, name: "Aina Rahman", role: "student" }, "OK") };
  }
  return { state, res: json(404, { error: `No route for ${method} ${path}`, routes: practiceRoutes }, "Not Found") };
}

/* ---------- assertions (no eval) ---------- */
/** Reads a value with a simple path such as  data[0].title  or  id. Only dots and [index]. */
export function readPath(value: unknown, path: string): unknown {
  const parts = path.trim().replace(/^body\.?/, "").match(/[^.[\]]+|\[\d+\]/g) ?? [];
  let cur: unknown = value;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    const key = p.startsWith("[") ? Number(p.slice(1, -1)) : p;
    if (key === "__proto__" || key === "constructor" || key === "prototype") return undefined;
    cur = (cur as Record<string | number, unknown>)[key];
  }
  return cur;
}

export function assertionLabel(a: Assertion): string {
  switch (a.type) {
    case "status": return `Status is ${a.expected}`;
    case "bodyContains": return `Body contains “${a.expected}”`;
    case "jsonEquals": return `${a.target || "(body)"} equals ${a.expected}`;
    case "jsonExists": return `${a.target} exists`;
    case "timeBelow": return `Response time below ${a.expected} ms`;
    case "headerContains": return `Header ${a.target} contains “${a.expected}”`;
  }
}

export function runAssertions(tests: Assertion[], res: ApiResponse): AssertionResult[] {
  let parsed: unknown; let isJson = true;
  try { parsed = res.body ? JSON.parse(res.body) : null; } catch { isJson = false; }
  return tests.map(a => {
    const label = assertionLabel(a);
    switch (a.type) {
      case "status": return { id: a.id, label, pass: String(res.status) === a.expected.trim(), detail: `got ${res.status}` };
      case "bodyContains": return { id: a.id, label, pass: res.body.includes(a.expected), detail: "" };
      case "timeBelow": return { id: a.id, label, pass: res.timeMs < Number(a.expected), detail: `took ${res.timeMs} ms` };
      case "headerContains": { const v = res.headers[a.target.toLowerCase()] ?? ""; return { id: a.id, label, pass: v.toLowerCase().includes(a.expected.toLowerCase()), detail: v ? `was “${v}”` : "header missing" }; }
      case "jsonExists": { if (!isJson) return { id: a.id, label, pass: false, detail: "body is not JSON" }; const v = readPath(parsed, a.target); return { id: a.id, label, pass: v !== undefined, detail: "" }; }
      case "jsonEquals": {
        if (!isJson) return { id: a.id, label, pass: false, detail: "body is not JSON" };
        const v = readPath(parsed, a.target);
        let expected: unknown = a.expected; try { expected = JSON.parse(a.expected); } catch { /* compare as string */ }
        return { id: a.id, label, pass: JSON.stringify(v) === JSON.stringify(expected), detail: `got ${JSON.stringify(v)}` };
      }
    }
  });
}

/* ---------- Postman collection v2.1 export ---------- */
const jsString = (s: string) => JSON.stringify(s);
function postmanTest(a: Assertion): string {
  switch (a.type) {
    case "status": return `pm.test(${jsString(assertionLabel(a))}, () => pm.response.to.have.status(${Number(a.expected) || 0}));`;
    case "bodyContains": return `pm.test(${jsString(assertionLabel(a))}, () => pm.expect(pm.response.text()).to.include(${jsString(a.expected)}));`;
    case "timeBelow": return `pm.test(${jsString(assertionLabel(a))}, () => pm.expect(pm.response.responseTime).to.be.below(${Number(a.expected) || 0}));`;
    case "headerContains": return `pm.test(${jsString(assertionLabel(a))}, () => pm.expect(pm.response.headers.get(${jsString(a.target)}) || "").to.include(${jsString(a.expected)}));`;
    case "jsonExists": return `pm.test(${jsString(assertionLabel(a))}, () => pm.expect(_.get(pm.response.json(), ${jsString(a.target.replace(/^body\.?/, ""))})).to.not.be.undefined);`;
    case "jsonEquals": return `pm.test(${jsString(assertionLabel(a))}, () => pm.expect(JSON.stringify(_.get(pm.response.json(), ${jsString(a.target.replace(/^body\.?/, ""))}))).to.eql(${jsString(JSON.stringify((() => { try { return JSON.parse(a.expected); } catch { return a.expected; } })()))}));`;
  }
}
export function toPostmanCollection(name: string, requests: ApiRequest[]) {
  return {
    info: { name: name || "StackVeya API tests", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
    item: requests.map(r => ({
      name: r.name || `${r.method} ${r.url}`,
      request: {
        method: r.method,
        header: r.headers.filter(h => h.enabled && h.key).map(h => ({ key: h.key, value: h.value })),
        url: { raw: r.url },
        ...(r.body.trim() && r.method !== "GET" ? { body: { mode: "raw", raw: r.body, options: { raw: { language: "json" } } } } : {}),
      },
      ...(r.tests.length ? { event: [{ listen: "test", script: { type: "text/javascript", exec: r.tests.map(postmanTest) } }] } : {}),
    })),
  };
}

export function newRequestId() { return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; }

export const exampleRequests = (): ApiRequest[] => [
  { id: "ex1", name: "List tasks", method: "GET", url: `${PRACTICE_BASE}/api/tasks`, headers: [], body: "", tests: [{ id: "a1", type: "status", target: "", expected: "200" }, { id: "a2", type: "jsonExists", target: "[0].title", expected: "" }] },
  { id: "ex2", name: "Create a task", method: "POST", url: `${PRACTICE_BASE}/api/tasks`, headers: [{ key: "Content-Type", value: "application/json", enabled: true }], body: "{\n  \"title\": \"Write API tests\"\n}", tests: [{ id: "a3", type: "status", target: "", expected: "201" }, { id: "a4", type: "jsonEquals", target: "done", expected: "false" }] },
  { id: "ex3", name: "Invalid task (expect 400)", method: "POST", url: `${PRACTICE_BASE}/api/tasks`, headers: [{ key: "Content-Type", value: "application/json", enabled: true }], body: "{\n  \"title\": \"x\"\n}", tests: [{ id: "a5", type: "status", target: "", expected: "400" }] },
  { id: "ex4", name: "Protected route", method: "GET", url: `${PRACTICE_BASE}/api/me`, headers: [{ key: "Authorization", value: "Bearer demo-token", enabled: true }], body: "", tests: [{ id: "a6", type: "status", target: "", expected: "200" }] },
  { id: "ex5", name: "Public API (needs internet + CORS)", method: "GET", url: "https://jsonplaceholder.typicode.com/todos/1", headers: [], body: "", tests: [{ id: "a7", type: "status", target: "", expected: "200" }] },
];
