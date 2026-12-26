/**
 * Requirements Engineering workspace model (pure, unit-tested).
 * One RequirementsDoc holds every section so the traceability matrix and the SRS builder
 * can connect requirements, use cases, risks and test cases.
 */
export type FieldType = "text" | "textarea" | "select" | "number" | "ref";
export type Field = { key: string; label: string; type: FieldType; options?: readonly string[]; placeholder?: string; width?: string; refSection?: TableSectionId };
export type Row = Record<string, string>;

export const moscow = ["Must", "Should", "Could", "Won't"] as const;
export const tableSections = ["stakeholders", "functional", "nonFunctional", "stories", "useCases", "risks", "tests"] as const;
export type TableSectionId = (typeof tableSections)[number];
export type SectionId = TableSectionId | "scope" | "moscow" | "traceability" | "srs";

export type Scope = { purpose: string; objectives: string; inScope: string; outOfScope: string; deliverables: string; constraints: string; assumptions: string; successCriteria: string };
export type TraceLink = { design: string; implementation: string; tests: string; status: string };
export type RequirementsDoc = { version: 1; projectName: string; scope: Scope; tables: Record<TableSectionId, Row[]>; trace: Record<string, TraceLink> };

export const sectionMeta: Record<SectionId, { title: string; purpose: string; idPrefix?: string; tip: string }> = {
  scope: { title: "Project Scope", purpose: "Objectives, boundaries and deliverables.", tip: "Write what is OUT of scope too — it prevents arguments later." },
  stakeholders: { title: "Stakeholder Analysis", purpose: "Who cares about the system and what they expect.", tip: "Include people who use, pay for, run or are affected by the system." },
  functional: { title: "Functional Requirements", purpose: "What the system must do.", idPrefix: "FR", tip: "Start with “The system shall…”. One testable behaviour per line." },
  nonFunctional: { title: "Non-functional Requirements", purpose: "How well it must do it: speed, security, usability…", idPrefix: "NFR", tip: "Make each one measurable, e.g. “pages load in under 2 s on 4G”." },
  stories: { title: "User Stories", purpose: "Requirements from the user's point of view, with acceptance criteria.", idPrefix: "US", tip: "As a <role>, I want <goal> so that <benefit>. Acceptance: Given / When / Then." },
  moscow: { title: "MoSCoW Prioritisation", purpose: "Sort requirements into Must, Should, Could and Won't (this time).", tip: "If everything is a Must, nothing is. Aim for about 60% Must." },
  useCases: { title: "Use Case Specification", purpose: "Actors, preconditions, the main flow and alternatives.", idPrefix: "UC", tip: "Number the main-flow steps. Alternative flows say which step they branch from." },
  traceability: { title: "Requirements Traceability", purpose: "Connect each requirement to design, code and tests.", tip: "Every Must requirement should have at least one test case." },
  risks: { title: "Risk Assessment", purpose: "What could go wrong, how likely, and what you will do.", idPrefix: "R", tip: "Score = likelihood × impact (1–25). Plan mitigations for 12 and above first." },
  tests: { title: "Test Case Builder", purpose: "Steps, expected result, actual result and pass/fail.", idPrefix: "TC", tip: "Write the expected result BEFORE you run the test." },
  srs: { title: "SRS Builder", purpose: "Compile everything into a Software Requirements Specification.", tip: "Review the preview, then download it as Markdown or HTML (print to PDF)." },
};

export const sectionOrder: SectionId[] = ["scope", "stakeholders", "functional", "nonFunctional", "stories", "moscow", "useCases", "traceability", "risks", "tests", "srs"];

export const fields: Record<TableSectionId, Field[]> = {
  stakeholders: [
    { key: "name", label: "Stakeholder / role", type: "text", placeholder: "Students" },
    { key: "type", label: "Type", type: "select", options: ["Primary user", "Secondary user", "Key stakeholder", "Affected party"] },
    { key: "expectations", label: "Interests & expectations", type: "textarea", placeholder: "Book without queuing" },
    { key: "influence", label: "Influence", type: "select", options: ["High", "Medium", "Low"] },
    { key: "involvement", label: "How to involve them", type: "text", placeholder: "Interview, usability test" },
  ],
  functional: [
    { key: "id", label: "ID", type: "text", width: "5.5rem" },
    { key: "requirement", label: "Requirement", type: "textarea", placeholder: "The system shall let a student book an available time slot." },
    { key: "category", label: "Feature area", type: "text", placeholder: "Booking" },
    { key: "priority", label: "Priority", type: "select", options: moscow },
    { key: "source", label: "Source", type: "text", placeholder: "Students (interview)" },
  ],
  nonFunctional: [
    { key: "id", label: "ID", type: "text", width: "5.5rem" },
    { key: "category", label: "Category", type: "select", options: ["Performance", "Security", "Usability", "Accessibility", "Reliability", "Maintainability", "Compatibility"] },
    { key: "requirement", label: "Requirement", type: "textarea", placeholder: "Pages shall load in under 2 seconds on a 4G connection." },
    { key: "measure", label: "How it is measured", type: "text", placeholder: "Lighthouse performance ≥ 90" },
    { key: "priority", label: "Priority", type: "select", options: moscow },
  ],
  stories: [
    { key: "id", label: "ID", type: "text", width: "5.5rem" },
    { key: "role", label: "As a…", type: "text", placeholder: "student" },
    { key: "goal", label: "I want…", type: "textarea", placeholder: "to cancel a booking" },
    { key: "benefit", label: "So that…", type: "textarea", placeholder: "someone else can use the slot" },
    { key: "acceptance", label: "Acceptance criteria", type: "textarea", placeholder: "Given a confirmed booking, when I cancel it, then the slot becomes available." },
    { key: "priority", label: "Priority", type: "select", options: moscow },
  ],
  useCases: [
    { key: "id", label: "ID", type: "text", width: "5.5rem" },
    { key: "name", label: "Use case", type: "text", placeholder: "Book appointment" },
    { key: "actors", label: "Actors", type: "text", placeholder: "Student" },
    { key: "preconditions", label: "Preconditions", type: "textarea", placeholder: "Student is signed in." },
    { key: "mainFlow", label: "Main flow", type: "textarea", placeholder: "1. Student opens the calendar…" },
    { key: "alternativeFlows", label: "Alternative flows", type: "textarea", placeholder: "3a. Slot already taken → show next free slot." },
    { key: "postconditions", label: "Postconditions", type: "textarea", placeholder: "Booking saved; confirmation shown." },
  ],
  risks: [
    { key: "id", label: "ID", type: "text", width: "4.5rem" },
    { key: "risk", label: "Risk", type: "textarea", placeholder: "Team member unavailable during exams" },
    { key: "likelihood", label: "Likelihood (1–5)", type: "number" },
    { key: "impact", label: "Impact (1–5)", type: "number" },
    { key: "mitigation", label: "Mitigation", type: "textarea", placeholder: "Share tasks on the board; pair on critical features." },
    { key: "owner", label: "Owner", type: "text" },
  ],
  tests: [
    { key: "id", label: "ID", type: "text", width: "5.5rem" },
    { key: "requirement", label: "Requirement", type: "ref" },
    { key: "title", label: "Test", type: "text", placeholder: "Book a free slot" },
    { key: "steps", label: "Steps & test data", type: "textarea", placeholder: "1. Sign in as student1\n2. Choose Mon 10:00\n3. Press Book" },
    { key: "expected", label: "Expected result", type: "textarea", placeholder: "Confirmation shown; slot no longer free" },
    { key: "actual", label: "Actual result", type: "textarea" },
    { key: "status", label: "Status", type: "select", options: ["Not run", "Pass", "Fail", "Blocked"] },
  ],
};

export const emptyScope = (): Scope => ({ purpose: "", objectives: "", inScope: "", outOfScope: "", deliverables: "", constraints: "", assumptions: "", successCriteria: "" });
export function emptyDoc(projectName = ""): RequirementsDoc {
  return { version: 1, projectName, scope: emptyScope(), tables: { stakeholders: [], functional: [], nonFunctional: [], stories: [], useCases: [], risks: [], tests: [] }, trace: {} };
}

/** Next free ID such as FR-4 (never reuses a higher existing number). */
export function nextId(rows: Row[], prefix: string): string {
  const max = rows.reduce((m, r) => { const k = new RegExp(`^${prefix}-(\\d+)$`).exec(r.id ?? ""); return k ? Math.max(m, Number(k[1])) : m; }, 0);
  return `${prefix}-${max + 1}`;
}
export function newRow(section: TableSectionId, rows: Row[]): Row {
  const row: Row = {};
  for (const f of fields[section]) row[f.key] = f.type === "select" ? (f.options?.[0] ?? "") : "";
  const prefix = sectionMeta[section].idPrefix;
  if (prefix) row.id = nextId(rows, prefix);
  if (section === "risks") { row.likelihood = "3"; row.impact = "3"; }
  if (section === "functional" || section === "nonFunctional" || section === "stories") row.priority = "Must";
  return row;
}

export function riskScore(row: Row): number {
  const l = Math.min(5, Math.max(1, Number(row.likelihood) || 1));
  const i = Math.min(5, Math.max(1, Number(row.impact) || 1));
  return l * i;
}
export function riskLevel(score: number): "Low" | "Medium" | "High" { return score >= 12 ? "High" : score >= 6 ? "Medium" : "Low"; }

/** All requirement-like items that can be prioritised and traced. */
export function requirementItems(doc: RequirementsDoc) {
  const t = doc.tables;
  return [
    ...t.functional.map(r => ({ id: r.id, text: r.requirement, priority: r.priority, section: "functional" as const })),
    ...t.nonFunctional.map(r => ({ id: r.id, text: r.requirement, priority: r.priority, section: "nonFunctional" as const })),
    ...t.stories.map(r => ({ id: r.id, text: `As a ${r.role}, I want ${r.goal}`, priority: r.priority, section: "stories" as const })),
  ].filter(r => r.id);
}

export function setPriority(doc: RequirementsDoc, id: string, priority: (typeof moscow)[number]): RequirementsDoc {
  const tables = { ...doc.tables };
  for (const s of ["functional", "nonFunctional", "stories"] as const) tables[s] = tables[s].map(r => (r.id === id ? { ...r, priority } : r));
  return { ...doc, tables };
}

/** Coverage: a requirement is covered when at least one test case references it (directly or via the trace row). */
export function coverage(doc: RequirementsDoc) {
  const items = requirementItems(doc);
  const tested = new Set(doc.tables.tests.map(t => t.requirement).filter(Boolean));
  for (const [id, link] of Object.entries(doc.trace)) if (link.tests.trim()) tested.add(id);
  const covered = items.filter(i => tested.has(i.id));
  const mustUncovered = items.filter(i => i.priority === "Must" && !tested.has(i.id)).map(i => i.id);
  return { total: items.length, covered: covered.length, percent: items.length ? Math.round((covered.length / items.length) * 100) : 0, mustUncovered };
}

export function testSummary(doc: RequirementsDoc) {
  const counts = { "Not run": 0, Pass: 0, Fail: 0, Blocked: 0 } as Record<string, number>;
  for (const t of doc.tables.tests) counts[t.status || "Not run"] = (counts[t.status || "Not run"] ?? 0) + 1;
  return counts;
}

/* ---------- export ---------- */
/** CSV cell: quotes, doubles quotes, and neutralises spreadsheet formulas (CSV injection). */
export function csvCell(value: string): string {
  let v = value ?? "";
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}
export function toCsv(section: TableSectionId, rows: Row[]): string {
  const f = fields[section];
  const header = [...f.map(x => x.label), ...(section === "risks" ? ["Score", "Level"] : [])];
  const lines = rows.map(r => [...f.map(x => r[x.key] ?? ""), ...(section === "risks" ? [String(riskScore(r)), riskLevel(riskScore(r))] : [])].map(csvCell).join(","));
  return [header.map(csvCell).join(","), ...lines].join("\r\n");
}

const mdEscape = (s: string) => (s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>").replace(/</g, "&lt;");
export function toMarkdownTable(section: TableSectionId, rows: Row[]): string {
  if (!rows.length) return "_None yet._";
  const f = fields[section];
  const header = [...f.map(x => x.label), ...(section === "risks" ? ["Score"] : [])];
  return [
    `| ${header.join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`,
    ...rows.map(r => `| ${[...f.map(x => mdEscape(r[x.key] ?? "")), ...(section === "risks" ? [`${riskScore(r)} (${riskLevel(riskScore(r))})`] : [])].join(" | ")} |`),
  ].join("\n");
}
const para = (s: string) => (s.trim() ? mdEscape(s).replace(/<br>/g, "\n") : "_To be completed._");
const list = (s: string) => (s.trim() ? s.split(/\r?\n/).filter(Boolean).map(l => `- ${mdEscape(l.replace(/^[-*]\s*/, ""))}`).join("\n") : "_To be completed._");

/** Software Requirements Specification in Markdown (structure adapted from IEEE 29148 for student projects). */
export function buildSrs(doc: RequirementsDoc, date = new Date()): string {
  const s = doc.scope, t = doc.tables, cov = coverage(doc), tests = testSummary(doc);
  const name = doc.projectName.trim() || "Untitled project";
  const traceRows = requirementItems(doc).map(i => {
    const l = doc.trace[i.id] ?? { design: "", implementation: "", tests: "", status: "" };
    const tcs = [...new Set([...t.tests.filter(x => x.requirement === i.id).map(x => x.id), ...l.tests.split(/[,\s]+/).filter(Boolean)])].join(", ");
    return `| ${i.id} | ${mdEscape(i.priority ?? "")} | ${mdEscape(l.design)} | ${mdEscape(l.implementation)} | ${mdEscape(tcs)} | ${mdEscape(l.status)} |`;
  });
  return `# Software Requirements Specification — ${mdEscape(name)}

_Version ${date.toISOString().slice(0, 10)} · prepared in StackVeya_

## 1. Introduction
### 1.1 Purpose
${para(s.purpose)}

### 1.2 Objectives
${list(s.objectives)}

### 1.3 Scope
**In scope**

${list(s.inScope)}

**Out of scope**

${list(s.outOfScope)}

### 1.4 Deliverables
${list(s.deliverables)}

## 2. Overall description
### 2.1 Stakeholders
${toMarkdownTable("stakeholders", t.stakeholders)}

### 2.2 Constraints
${list(s.constraints)}

### 2.3 Assumptions
${list(s.assumptions)}

## 3. Functional requirements
${toMarkdownTable("functional", t.functional)}

## 4. Non-functional requirements
${toMarkdownTable("nonFunctional", t.nonFunctional)}

## 5. User stories
${toMarkdownTable("stories", t.stories)}

## 6. Use case specifications
${toMarkdownTable("useCases", t.useCases)}

## 7. Prioritisation (MoSCoW)
${moscow.map(p => `- **${p}:** ${requirementItems(doc).filter(i => i.priority === p).map(i => i.id).join(", ") || "—"}`).join("\n")}

## 8. Risks
${toMarkdownTable("risks", t.risks)}

## 9. Verification
### 9.1 Traceability
Coverage: **${cov.covered} of ${cov.total}** requirements have at least one test (${cov.percent}%).${cov.mustUncovered.length ? ` Must requirements without a test: ${cov.mustUncovered.join(", ")}.` : ""}

${traceRows.length ? `| Requirement | Priority | Design | Implementation | Tests | Status |\n| --- | --- | --- | --- | --- | --- |\n${traceRows.join("\n")}` : "_None yet._"}

### 9.2 Test cases
Results: ${Object.entries(tests).map(([k, v]) => `${k} ${v}`).join(" · ")}

${toMarkdownTable("tests", t.tests)}

## 10. Success criteria
${list(s.successCriteria)}
`;
}

/* ---------- validation of saved / imported docs ---------- */
const cap = (v: unknown, max = 4000) => (typeof v === "string" ? v.slice(0, max) : "");
export function sanitizeRequirementsDoc(input: unknown): RequirementsDoc | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const doc = emptyDoc(cap(raw.projectName, 120));
  const scope = (raw.scope ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(doc.scope) as (keyof Scope)[]) doc.scope[k] = cap(scope[k]);
  const tables = (raw.tables ?? {}) as Record<string, unknown>;
  for (const s of tableSections) {
    const rows = Array.isArray(tables[s]) ? (tables[s] as unknown[]).slice(0, 300) : [];
    doc.tables[s] = rows.filter(r => r && typeof r === "object").map(r => {
      const out: Row = {};
      for (const f of fields[s]) out[f.key] = cap((r as Record<string, unknown>)[f.key]);
      if (sectionMeta[s].idPrefix && !out.id) out.id = "";
      return out;
    });
  }
  const trace = (raw.trace ?? {}) as Record<string, unknown>;
  for (const [id, v] of Object.entries(trace).slice(0, 1000)) {
    if (!/^[A-Za-z]{1,4}-\d{1,5}$/.test(id) || !v || typeof v !== "object") continue;
    const l = v as Record<string, unknown>;
    doc.trace[id] = { design: cap(l.design, 300), implementation: cap(l.implementation, 300), tests: cap(l.tests, 300), status: cap(l.status, 40) };
  }
  return doc;
}

/** A complete worked example based on the curriculum's “Student Appointment Booking” project. */
export function exampleDoc(): RequirementsDoc {
  const d = emptyDoc("Student Appointment Booking");
  d.scope = {
    purpose: "Let students book, view and cancel appointments with university services online, and let staff manage time slots.",
    objectives: "Reduce queues at the counter\nShow free time slots in real time\nSend a confirmation for every booking",
    inScope: "Student and staff accounts\nBooking, cancelling and viewing appointments\nStaff time-slot management",
    outOfScope: "Online payments\nVideo consultations\nMobile app (responsive website only)",
    deliverables: "Requirements specification\nWireframes and ERD\nDeployed website and source code on GitHub\nTest report",
    constraints: "12-week semester\nFree hosting tiers (Vercel, Render, Supabase)\nTeam of 3",
    assumptions: "Students have a university email address\nStaff publish slots at least one week ahead",
    successCriteria: "A student can book in under 1 minute\nAll Must requirements pass their test cases",
  };
  d.tables.stakeholders = [
    { name: "Students", type: "Primary user", expectations: "Book quickly from a phone; get a confirmation", influence: "Medium", involvement: "Interviews, usability test" },
    { name: "Clinic staff", type: "Primary user", expectations: "Control their own time slots; see today's bookings", influence: "High", involvement: "Requirements workshop" },
    { name: "Lecturer (client)", type: "Key stakeholder", expectations: "Working, tested, documented system", influence: "High", involvement: "Milestone reviews" },
  ];
  d.tables.functional = [
    { id: "FR-1", requirement: "The system shall let a student sign in with a university email and password.", category: "Accounts", priority: "Must", source: "Lecturer" },
    { id: "FR-2", requirement: "The system shall show available time slots for a chosen service and date.", category: "Booking", priority: "Must", source: "Students" },
    { id: "FR-3", requirement: "The system shall let a student book one free slot and show a confirmation.", category: "Booking", priority: "Must", source: "Students" },
    { id: "FR-4", requirement: "The system shall let a student cancel their booking up to 2 hours before it starts.", category: "Booking", priority: "Should", source: "Clinic staff" },
    { id: "FR-5", requirement: "The system shall let staff create and remove time slots.", category: "Staff", priority: "Must", source: "Clinic staff" },
    { id: "FR-6", requirement: "The system shall email a reminder 24 hours before an appointment.", category: "Notifications", priority: "Could", source: "Students" },
  ];
  d.tables.nonFunctional = [
    { id: "NFR-1", category: "Performance", requirement: "The booking page shall load in under 2 seconds on 4G.", measure: "Lighthouse performance ≥ 90", priority: "Should" },
    { id: "NFR-2", category: "Security", requirement: "Students shall only see and change their own bookings.", measure: "RLS policy tests pass", priority: "Must" },
    { id: "NFR-3", category: "Accessibility", requirement: "All pages shall meet WCAG 2.2 AA.", measure: "No critical axe issues; keyboard-only booking works", priority: "Must" },
  ];
  d.tables.stories = [
    { id: "US-1", role: "student", goal: "to see free slots for a service", benefit: "I can choose a time that suits me", acceptance: "Given I choose a service and date, when the page loads, then only free slots are shown.", priority: "Must" },
    { id: "US-2", role: "student", goal: "to cancel my booking", benefit: "someone else can use the slot", acceptance: "Given a confirmed booking more than 2 hours away, when I cancel, then the slot becomes free again.", priority: "Should" },
  ];
  d.tables.useCases = [
    { id: "UC-1", name: "Book appointment", actors: "Student", preconditions: "Student is signed in; at least one free slot exists.", mainFlow: "1. Student chooses a service.\n2. System shows free slots.\n3. Student selects a slot and confirms.\n4. System saves the booking and shows a confirmation.", alternativeFlows: "3a. Slot taken meanwhile → system shows a message and refreshes the slots.", postconditions: "Booking is saved; the slot is no longer free." },
  ];
  d.tables.risks = [
    { id: "R-1", risk: "Team member unavailable during exam weeks", likelihood: "4", impact: "3", mitigation: "Plan buffer week; pair on critical features", owner: "Team lead" },
    { id: "R-2", risk: "Free hosting tier sleeps and the demo is slow", likelihood: "3", impact: "4", mitigation: "Warm up the API before demos; document cold start", owner: "DevOps" },
  ];
  d.tables.tests = [
    { id: "TC-1", requirement: "FR-3", title: "Book a free slot", steps: "1. Sign in as student1\n2. Choose Counselling, Monday\n3. Select 10:00 and confirm", expected: "Confirmation shown; 10:00 no longer listed as free", actual: "", status: "Not run" },
    { id: "TC-2", requirement: "NFR-2", title: "Cannot open another student's booking", steps: "1. Sign in as student2\n2. Open student1's booking URL", expected: "Not found / access denied", actual: "", status: "Not run" },
  ];
  d.trace = { "FR-3": { design: "Wireframe: Book page; ERD: bookings", implementation: "BookingForm.jsx, POST /api/bookings", tests: "TC-1", status: "In progress" } };
  return d;
}
