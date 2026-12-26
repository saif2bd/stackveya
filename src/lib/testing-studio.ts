/**
 * Testing Studio model (pure, unit-tested): test cases, test runs and a defect tracker.
 * Learners run tests against their own website; StackVeya records the results.
 */
import { csvCell } from "@/lib/requirements";

export const caseStatuses = ["Not run", "Pass", "Fail", "Blocked"] as const;
export const caseTypes = ["Functional", "UI", "Validation", "Security", "Accessibility", "Performance", "Regression"] as const;
export const severities = ["Critical", "High", "Medium", "Low"] as const;
export const priorities = ["P1", "P2", "P3"] as const;
export const defectStatuses = ["Open", "In progress", "Fixed", "Verified", "Closed", "Won't fix"] as const;

export type CaseStatus = (typeof caseStatuses)[number];
export type Severity = (typeof severities)[number];
export type DefectStatus = (typeof defectStatuses)[number];

export type TestCase = { id: string; title: string; type: string; requirement: string; preconditions: string; steps: string; data: string; expected: string; actual: string; status: CaseStatus; lastRun: string };
export type Defect = { id: string; title: string; severity: Severity; priority: string; status: DefectStatus; testCase: string; steps: string; expected: string; actual: string; environment: string; assignee: string; found: string; notes: string };
export type TestingDoc = { version: 1; project: string; build: string; cases: TestCase[]; defects: Defect[] };

export const emptyTestingDoc = (): TestingDoc => ({ version: 1, project: "", build: "", cases: [], defects: [] });

export function nextNumber(ids: string[], prefix: string): string {
  const max = ids.reduce((m, id) => { const k = new RegExp(`^${prefix}-(\\d+)$`).exec(id); return k ? Math.max(m, Number(k[1])) : m; }, 0);
  return `${prefix}-${max + 1}`;
}
export function newCase(doc: TestingDoc): TestCase {
  return { id: nextNumber(doc.cases.map(c => c.id), "TC"), title: "", type: "Functional", requirement: "", preconditions: "", steps: "", data: "", expected: "", actual: "", status: "Not run", lastRun: "" };
}
export function newDefect(doc: TestingDoc, from?: TestCase): Defect {
  return {
    id: nextNumber(doc.defects.map(d => d.id), "BUG"), title: from ? `${from.title || from.id} fails` : "", severity: "Medium", priority: "P2", status: "Open",
    testCase: from?.id ?? "", steps: from?.steps ?? "", expected: from?.expected ?? "", actual: from?.actual ?? "", environment: "", assignee: "", found: new Date().toISOString().slice(0, 10), notes: "",
  };
}

/** Records a test result with the run date; a failed case with no open defect is reported so the UI can offer to log one. */
export function recordResult(doc: TestingDoc, id: string, status: CaseStatus, today = new Date()): { doc: TestingDoc; needsDefect: boolean } {
  const cases = doc.cases.map(c => (c.id === id ? { ...c, status, lastRun: status === "Not run" ? "" : today.toISOString().slice(0, 10) } : c));
  const open = doc.defects.some(d => d.testCase === id && !["Closed", "Verified", "Won't fix"].includes(d.status));
  return { doc: { ...doc, cases }, needsDefect: status === "Fail" && !open };
}

export function summary(doc: TestingDoc) {
  const byStatus = Object.fromEntries(caseStatuses.map(s => [s, doc.cases.filter(c => c.status === s).length])) as Record<CaseStatus, number>;
  const executed = doc.cases.length - byStatus["Not run"];
  const openDefects = doc.defects.filter(d => !["Closed", "Verified", "Won't fix"].includes(d.status));
  const bySeverity = Object.fromEntries(severities.map(s => [s, openDefects.filter(d => d.severity === s).length])) as Record<Severity, number>;
  return {
    total: doc.cases.length, executed, byStatus,
    passRate: executed ? Math.round((byStatus.Pass / executed) * 100) : 0,
    executionRate: doc.cases.length ? Math.round((executed / doc.cases.length) * 100) : 0,
    openDefects: openDefects.length, bySeverity,
    /** Ready to release when every case ran, none failed or blocked, and no Critical/High defect is open. */
    releaseReady: doc.cases.length > 0 && byStatus["Not run"] === 0 && byStatus.Fail === 0 && byStatus.Blocked === 0 && bySeverity.Critical === 0 && bySeverity.High === 0,
  };
}

export function casesCsv(doc: TestingDoc): string {
  const cols: (keyof TestCase)[] = ["id", "title", "type", "requirement", "preconditions", "steps", "data", "expected", "actual", "status", "lastRun"];
  return [cols.join(","), ...doc.cases.map(c => cols.map(k => csvCell(String(c[k] ?? ""))).join(","))].join("\r\n");
}
export function defectsCsv(doc: TestingDoc): string {
  const cols: (keyof Defect)[] = ["id", "title", "severity", "priority", "status", "testCase", "steps", "expected", "actual", "environment", "assignee", "found", "notes"];
  return [cols.join(","), ...doc.defects.map(d => cols.map(k => csvCell(String(d[k] ?? ""))).join(","))].join("\r\n");
}

const md = (s: string) => (s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>").replace(/</g, "&lt;");
export function testReportMarkdown(doc: TestingDoc, date = new Date()): string {
  const s = summary(doc);
  return `# Test report — ${md(doc.project || "Project")}

**Build / version:** ${md(doc.build || "—")} · **Date:** ${date.toISOString().slice(0, 10)}

## Summary
| Measure | Value |
| --- | --- |
| Test cases | ${s.total} |
| Executed | ${s.executed} (${s.executionRate}%) |
| Passed | ${s.byStatus.Pass} |
| Failed | ${s.byStatus.Fail} |
| Blocked | ${s.byStatus.Blocked} |
| Pass rate (of executed) | ${s.passRate}% |
| Open defects | ${s.openDefects} (Critical ${s.bySeverity.Critical}, High ${s.bySeverity.High}, Medium ${s.bySeverity.Medium}, Low ${s.bySeverity.Low}) |
| Release decision | ${s.releaseReady ? "Ready: all cases ran, none failed or blocked, no Critical/High defects open" : "Not ready"} |

## Test cases
${doc.cases.length ? `| ID | Test | Type | Req. | Expected | Actual | Status |\n| --- | --- | --- | --- | --- | --- | --- |\n${doc.cases.map(c => `| ${md(c.id)} | ${md(c.title)} | ${md(c.type)} | ${md(c.requirement)} | ${md(c.expected)} | ${md(c.actual)} | ${md(c.status)} |`).join("\n")}` : "_None yet._"}

## Defects
${doc.defects.length ? `| ID | Defect | Severity | Priority | Status | Test |\n| --- | --- | --- | --- | --- | --- |\n${doc.defects.map(d => `| ${md(d.id)} | ${md(d.title)} | ${md(d.severity)} | ${md(d.priority)} | ${md(d.status)} | ${md(d.testCase)} |`).join("\n")}` : "_None logged._"}
`;
}

const str = (v: unknown, n = 4000) => (typeof v === "string" ? v.slice(0, n) : "");
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
export function sanitizeTestingDoc(input: unknown): TestingDoc | null {
  if (!input || typeof input !== "object") return null;
  const x = input as Record<string, unknown>;
  const cases = Array.isArray(x.cases) ? x.cases.slice(0, 500) : [];
  const defects = Array.isArray(x.defects) ? x.defects.slice(0, 500) : [];
  return {
    version: 1, project: str(x.project, 120), build: str(x.build, 60),
    cases: cases.filter(c => c && typeof c === "object").map(c => { const r = c as Record<string, unknown>; return {
      id: str(r.id, 12), title: str(r.title, 200), type: pick(r.type, caseTypes, "Functional"), requirement: str(r.requirement, 20), preconditions: str(r.preconditions), steps: str(r.steps), data: str(r.data),
      expected: str(r.expected), actual: str(r.actual), status: pick(r.status, caseStatuses, "Not run"), lastRun: str(r.lastRun, 10) }; }),
    defects: defects.filter(d => d && typeof d === "object").map(d => { const r = d as Record<string, unknown>; return {
      id: str(r.id, 12), title: str(r.title, 200), severity: pick(r.severity, severities, "Medium"), priority: pick(r.priority, priorities, "P2"), status: pick(r.status, defectStatuses, "Open"),
      testCase: str(r.testCase, 12), steps: str(r.steps), expected: str(r.expected), actual: str(r.actual), environment: str(r.environment, 200), assignee: str(r.assignee, 80), found: str(r.found, 10), notes: str(r.notes) }; }),
  };
}

export function exampleTestingDoc(): TestingDoc {
  return {
    version: 1, project: "Student Appointment Booking", build: "v0.3 (staging)",
    cases: [
      { id: "TC-1", title: "Sign in with valid account", type: "Functional", requirement: "FR-1", preconditions: "Account student1 exists", steps: "1. Open /sign-in\n2. Enter valid email and password\n3. Press Sign in", data: "student1@example.edu / (test password)", expected: "Dashboard opens with the student's name", actual: "Dashboard opened", status: "Pass", lastRun: "2027-01-10" },
      { id: "TC-2", title: "Book a free slot", type: "Functional", requirement: "FR-3", preconditions: "Signed in; Monday 10:00 is free", steps: "1. Choose Counselling\n2. Pick Monday 10:00\n3. Confirm", data: "", expected: "Confirmation shown; slot no longer free", actual: "Slot still shown as free after booking", status: "Fail", lastRun: "2027-01-10" },
      { id: "TC-3", title: "Empty email shows an error", type: "Validation", requirement: "FR-1", preconditions: "", steps: "1. Leave email empty\n2. Press Sign in", data: "", expected: "\"Enter your email\" message next to the field", actual: "", status: "Not run", lastRun: "" },
      { id: "TC-4", title: "Booking works with keyboard only", type: "Accessibility", requirement: "NFR-3", preconditions: "", steps: "Complete TC-2 using Tab, Enter and arrow keys only", data: "", expected: "Every control reachable with visible focus", actual: "", status: "Not run", lastRun: "" },
    ],
    defects: [
      { id: "BUG-1", title: "Booked slot still listed as free", severity: "High", priority: "P1", status: "Open", testCase: "TC-2", steps: "See TC-2", expected: "Slot disappears from the free list", actual: "Slot still listed until page reload", environment: "Chrome 131, Windows 11, staging", assignee: "", found: "2027-01-10", notes: "List is not refreshed after POST /api/bookings" },
    ],
  };
}
