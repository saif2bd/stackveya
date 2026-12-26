/**
 * The Developer Workspace catalogue used by the Tool Playground hub, stage pages, the PBL workspace
 * and global search. `kind` states honestly how each tool works:
 *  - built-in      Built-in editor: StackVeya's own editor running in your browser
 *  - embedded      Embedded workspace: a provider's editor loaded inside StackVeya after you press a button
 *  - preview       Embedded preview: view-only content from a provider
 *  - external      External platform: opens the provider's own website
 */
export type WorkspaceKind = "built-in" | "embedded" | "preview" | "external";
export type WorkspaceGroup = "design" | "develop" | "professional" | "quality";
export type Workspace = {
  id: string; title: string; href: string; kind: WorkspaceKind; group: WorkspaceGroup; icon: string;
  summary: string; capabilities: string[]; stages: number[]; milestones: string[]; privacy: string; keywords: string;
  /** Stage-specific starting point, e.g. Stage 5 opens Diagram Studio on an ERD. */
  stageHref?: Record<number, string>;
};

export const workspaceKindLabel: Record<WorkspaceKind, string> = {
  "built-in": "Built-in editor", embedded: "Embedded workspace", preview: "Embedded preview", external: "External platform",
};
export const workspaceKindHelp: Record<WorkspaceKind, string> = {
  "built-in": "Runs inside StackVeya in your browser. Nothing is sent to a third party.",
  embedded: "Loads the provider's editor inside StackVeya only when you press a button.",
  preview: "Shows view-only content from the provider. Editing happens on their website.",
  external: "Opens on the provider's own website with your own account.",
};
export const workspaceGroups: { id: WorkspaceGroup; title: string; text: string }[] = [
  { id: "design", title: "Design & Planning", text: "Requirements, diagrams and screen designs" },
  { id: "develop", title: "Development", text: "Code, databases and APIs" },
  { id: "professional", title: "Professional Tools", text: "Version control, prompts and documentation" },
  { id: "quality", title: "Quality & Delivery", text: "Testing and deployment" },
];

export const workspaces: Workspace[] = [
  { id: "requirements", title: "Requirements Studio", href: "/playground/requirements", kind: "built-in", group: "design", icon: "ClipboardList",
    summary: "Scope, stakeholders, requirements, user stories, MoSCoW, use cases, traceability, risks, test cases and an SRS builder.",
    capabilities: ["11 linked builders", "Auto IDs (FR-1, US-1, TC-1…)", "MoSCoW board", "Traceability & test coverage", "Risk scoring", "SRS export (Markdown/HTML), CSV"],
    stages: [1, 8], milestones: ["objectives", "users", "requirements", "stories", "testing"], privacy: "Saved in this browser until you save it to a project.", keywords: "srs stakeholder functional non-functional user story moscow use case traceability risk test case scope" },
  { id: "prompts", title: "Prompt Studio", href: "/playground/prompts", kind: "built-in", group: "professional", icon: "Sparkles",
    summary: "Build a structured AI prompt from role, context, task, constraints and acceptance checks; compare versions.",
    capabilities: ["Guided prompt parts", "Transparent 20-point checklist", "Keep and compare versions", "Copy to any AI tool"],
    stages: [2], milestones: ["idea", "documentation"], privacy: "No AI is called from this page; you paste the prompt into the tool you choose.", keywords: "ai prompt engineering chatgpt gemini claude" },
  { id: "diagrams", title: "Diagram Studio", href: "/playground/diagrams", kind: "built-in", group: "design", icon: "Workflow",
    summary: "Drag-and-drop diagrams with connectable shapes, plus a Mermaid text mode. 15 diagram types and ready templates.",
    capabilities: ["Use case, ERD, class, sequence, activity, DFD, state…", "Drag, connect, resize, label", "Undo/redo, grid & snap, zoom/pan", "Auto-arrange", "Guided exercises", "Mermaid text-to-diagram", "Export PNG / SVG / JSON"],
    stages: [1, 5, 6, 7], milestones: ["users", "flows", "wireframes", "database"], privacy: "Runs in your browser.", stageHref: { 1: "/playground/diagrams?kind=use-case", 5: "/playground/diagrams?kind=erd", 6: "/playground/diagrams?kind=sequence", 7: "/playground/diagrams?kind=architecture" }, keywords: "uml erd use case sequence class activity flowchart dfd state architecture sitemap user journey wireframe mermaid" },
  { id: "uiux", title: "UI/UX Studio", href: "/playground/uiux", kind: "built-in", group: "design", icon: "LayoutTemplate",
    summary: "Design multi-screen wireframes on mobile or desktop frames, link buttons to screens and click through them as a prototype.",
    capabilities: ["12 wireframe elements", "Drag, resize, 8px grid", "Multiple screens", "Clickable prototype mode", "Reachability check", "Export PNG / JSON"],
    stages: [1, 4], milestones: ["wireframes"], privacy: "Runs in your browser.", keywords: "wireframe mockup low fidelity ui ux layout" },
  { id: "figma", title: "Figma preview", href: "/playground/figma", kind: "preview", group: "design", icon: "Figma",
    summary: "Preview a shared Figma design, prototype or FigJam board with Figma's official view-only embed.",
    capabilities: ["Official embed only", "Link validation", "Save the link as PBL evidence"],
    stages: [1, 4], milestones: ["flows", "wireframes"], privacy: "Loads from embed.figma.com only after you press Preview.", keywords: "figma figjam prototype design" },
  { id: "code", title: "Code Studio", href: "/playground/code", kind: "built-in", group: "develop", icon: "Code2",
    summary: "Write HTML, CSS and JavaScript in multiple files with live preview, console, device sizes and templates.",
    capabilities: ["CodeMirror editor with syntax highlighting", "Multiple files", "Live sandboxed preview", "Console & errors", "Desktop / tablet / mobile", "Download ZIP or single HTML"],
    stages: [3, 4, 7], milestones: ["frontend", "integration"], privacy: "Your code runs only in a sandboxed frame in your browser — never on the StackVeya server.", keywords: "html css javascript editor live preview console responsive" },
  { id: "stackblitz", title: "StackBlitz starters", href: "/playground/stackblitz", kind: "embedded", group: "develop", icon: "Zap",
    summary: "React, Vite, Node.js and Express starters that open in StackBlitz's browser-based editor.",
    capabilities: ["Curated starters", "Loads only when you press a button", "Open in a new tab"],
    stages: [3, 4, 6], milestones: ["environment", "frontend", "backend"], privacy: "Starter files are sent to StackBlitz when you open them.", keywords: "react vite node express stackblitz webcontainer" },
  { id: "sql", title: "Database Studio", href: "/playground/sql", kind: "built-in", group: "develop", icon: "Database",
    summary: "Real PostgreSQL (PGlite) in your browser with sample tables, exercises and saved queries.",
    capabilities: ["PostgreSQL in WebAssembly", "Sample data & 4 exercises", "Constraint errors explained", "Save queries to your project", "Export results as CSV"],
    stages: [5], milestones: ["database"], privacy: "A private, temporary database in your tab. Never connected to Supabase.", keywords: "sql postgresql database query join select insert" },
  { id: "api", title: "API Studio", href: "/playground/api", kind: "built-in", group: "develop", icon: "Send",
    summary: "Send GET/POST/PUT/PATCH/DELETE requests, add headers and checks, practise on a built-in API, export to Postman.",
    capabilities: ["Practice REST API in the browser", "Headers, JSON body, status & timing", "Response checks (tests)", "Postman collection export"],
    stages: [6, 7, 8], milestones: ["backend", "api", "api_testing", "integration"], privacy: "Requests go from your browser straight to the URL you enter; StackVeya never proxies them.", keywords: "rest api http request postman endpoint json fetch" },
  { id: "git", title: "Git Workspace", href: "/playground/git", kind: "built-in", group: "professional", icon: "GitBranch",
    summary: "A Git simulator with missions: init, add, commit, branch, switch, merge and resolving conflicts.",
    capabilities: ["Simulated terminal", "Working folder / staging / commits", "Commit graph", "6 guided missions"],
    stages: [3, 10], milestones: ["environment", "repository"], privacy: "A simulator — nothing runs on any computer.", keywords: "git github version control commit branch merge conflict" },
  { id: "testing", title: "Testing Studio", href: "/playground/testing", kind: "built-in", group: "quality", icon: "FlaskConical",
    summary: "Write test cases linked to requirements, record Pass/Fail/Blocked results, log and track defects, and produce a test report.",
    capabilities: ["Test cases with steps & data", "One-click results", "Defect tracker (severity, status)", "Release readiness", "Report (MD/HTML) and CSV"],
    stages: [8], milestones: ["testing", "api_testing"], privacy: "Runs in your browser.", keywords: "test case qa debugging bug pass fail coverage" },
  { id: "docs", title: "Documentation Studio", href: "/playground/docs", kind: "built-in", group: "professional", icon: "FileText",
    summary: "Markdown editor with live preview and templates for README, API docs, user guide, test report and reflection.",
    capabilities: ["Split view editor", "6 templates", "Tables and code blocks", "Export .md or printable HTML"],
    stages: [8, 9, 10], milestones: ["documentation", "api", "repository"], privacy: "Saved in this browser until you save it to a project.", keywords: "markdown readme documentation user guide report" },
  { id: "deploy", title: "Deployment Assistant", href: "/playground/deploy", kind: "built-in", group: "quality", icon: "Rocket",
    summary: "Plan deployment for your stack, check your environment file for leaked secrets, and track the checklist.",
    capabilities: ["Checklist per host (Vercel, Netlify, Render, Supabase…)", "Secret & NEXT_PUBLIC_ checker", ".env.example generator", "Live URL evidence"],
    stages: [9], milestones: ["deployment"], privacy: "The environment check runs in your tab and is never saved.", keywords: "deploy vercel netlify render railway supabase env environment variables hosting" },
];

export const workspaceById = (id: string) => workspaces.find(w => w.id === id);
export const workspacesForStage = (n: number) => workspaces.filter(w => w.stages.includes(n)).map(w => ({ ...w, href: w.stageHref?.[n] ?? w.href }));
export const workspacesForMilestone = (key: string) => workspaces.filter(w => w.milestones.includes(key));
