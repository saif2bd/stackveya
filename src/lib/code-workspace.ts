/**
 * Pure helpers for the native Code Workspace (HTML/CSS/JavaScript).
 * Student code runs ONLY in the learner's browser, inside an <iframe sandbox="allow-scripts ...">
 * WITHOUT allow-same-origin: it gets an opaque origin, so it cannot read StackVeya cookies,
 * storage or the page around it. Nothing is executed on the StackVeya server.
 */
export type WorkspaceFile = { name: string; content: string };
export type CodeTemplate = { id: string; title: string; summary: string; files: WorkspaceFile[] };

export const MAX_FILES = 8;
export const MAX_FILE_CHARS = 60_000;
export const PREVIEW_SANDBOX = "allow-scripts allow-modals allow-forms";

export function languageOf(name: string): "html" | "css" | "javascript" | null {
  if (/\.html?$/i.test(name)) return "html";
  if (/\.css$/i.test(name)) return "css";
  if (/\.m?js$/i.test(name)) return "javascript";
  return null;
}

export function validateFileName(name: string, existing: string[]): string | null {
  const n = name.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,40}\.(html|css|js)$/.test(n)) return "Use letters, numbers, - or _, ending in .html, .css or .js (for example about.html).";
  if (existing.some(e => e.toLowerCase() === n.toLowerCase())) return "A file with that name already exists.";
  if (existing.length >= MAX_FILES) return `A workspace can have up to ${MAX_FILES} files.`;
  return null;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Stops student JS/CSS from closing the inline tag early. */
const safeScript = (js: string) => js.replace(/<\/script/gi, "<\\/script");
const safeStyle = (css: string) => css.replace(/<\/style/gi, "<\\/style");

/** Safari reports only "Script error." for code inside a sandboxed frame. */
export const HIDDEN_ERROR = "An error stopped your script. This browser hides the details. Open this page in Chrome, Edge or Firefox to see them.";

export function consoleBridge(token: string) {
  return `<script>(function(){var t=${JSON.stringify(token)};function f(a){try{if(a instanceof Error)return a.name+': '+a.message;return typeof a==='object'?JSON.stringify(a):String(a)}catch(e){return String(a)}}
function send(l,args){try{parent.postMessage({__stackveya:t,level:l,args:Array.prototype.map.call(args,f)},'*')}catch(e){}}
['log','info','warn','error'].forEach(function(l){var o=console[l];console[l]=function(){send(l,arguments);o.apply(console,arguments)}});
window.addEventListener('error',function(e){send('error',[/^Script error\\.?$/.test(e.message)?${JSON.stringify(HIDDEN_ERROR)}:e.message+(e.lineno?' (line '+e.lineno+')':'')])});
window.addEventListener('unhandledrejection',function(e){var r=e.reason;send('error',['Unhandled promise rejection: '+(r&&r.message?r.message:String(r))])});})();<\/script>`;
}

/**
 * Builds one self-contained HTML document for the preview: CSS/JS files referenced by
 * <link href> / <script src> are inlined in place; unreferenced ones are added automatically.
 */
export function buildPreviewDocument(files: WorkspaceFile[], entry: string, token: string, includeBridge = true): string {
  const page = files.find(f => f.name === entry) ?? files.find(f => languageOf(f.name) === "html");
  let html = page?.content ?? "<!doctype html><html><head></head><body></body></html>";
  const cssFiles = files.filter(f => languageOf(f.name) === "css");
  const jsFiles = files.filter(f => languageOf(f.name) === "javascript");
  const extraCss: string[] = [];
  const extraJs: string[] = [];
  for (const f of cssFiles) {
    const re = new RegExp(`<link\\b[^>]*href=["']\\.?/?${escapeRegExp(f.name)}["'][^>]*>`, "i");
    if (re.test(html)) html = html.replace(re, () => `<style data-file="${f.name}">${safeStyle(f.content)}</style>`);
    else extraCss.push(`<style data-file="${f.name}">${safeStyle(f.content)}</style>`);
  }
  for (const f of jsFiles) {
    const re = new RegExp(`<script\\b[^>]*src=["']\\.?/?${escapeRegExp(f.name)}["'][^>]*>\\s*</script>`, "i");
    if (re.test(html)) html = html.replace(re, () => `<script data-file="${f.name}">${safeScript(f.content)}<\/script>`);
    else extraJs.push(`<script data-file="${f.name}">${safeScript(f.content)}<\/script>`);
  }
  const bridge = includeBridge ? consoleBridge(token) : "";
  const headInject = `${bridge}${extraCss.join("")}`;
  if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, m => `${m}${headInject}`);
  else html = `${headInject}${html}`;
  if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, () => `${extraJs.join("")}</body>`);
  else html = `${html}${extraJs.join("")}`;
  return html;
}

const page = (title: string, body: string) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
${body}
  <script src="script.js"></script>
</body>
</html>
`;

export const codeTemplates: CodeTemplate[] = [
  {
    id: "first-page", title: "My first web page", summary: "HTML structure, a button and one line of JavaScript.",
    files: [
      { name: "index.html", content: page("My first website", `  <main class="hero">
    <h1>Hello, StackVeya!</h1>
    <p>Build your first website.</p>
    <button id="start">Get Started</button>
    <p id="message" aria-live="polite"></p>
  </main>`) },
      { name: "style.css", content: `body { margin: 0; font-family: system-ui, sans-serif; background: #F4EEE7; color: #1D2D40; }
.hero { max-width: 40rem; margin: 4rem auto; padding: 0 1.5rem; }
h1 { font-size: 2.5rem; margin-bottom: .5rem; }
button { padding: .7rem 1.2rem; border: 0; border-radius: .6rem; background: #A15F49; color: white; font-weight: 700; cursor: pointer; }
button:focus-visible { outline: 3px solid #1D2D40; outline-offset: 2px; }
` },
      { name: "script.js", content: `const button = document.querySelector("#start");
const message = document.querySelector("#message");

button.addEventListener("click", () => {
  message.textContent = "You clicked the button. Nice work!";
  console.log("Button clicked at", new Date().toLocaleTimeString());
});
` },
    ],
  },
  {
    id: "responsive-cards", title: "Responsive card grid", summary: "CSS Grid that changes from 1 to 3 columns.",
    files: [
      { name: "index.html", content: page("Projects", `  <header><h1>Student projects</h1></header>
  <main class="grid">
    <article class="card"><h2>Clinic booking</h2><p>Book and cancel appointments.</p></article>
    <article class="card"><h2>Food ordering</h2><p>Menu, cart and order status.</p></article>
    <article class="card"><h2>Event registration</h2><p>Sign up with a capacity limit.</p></article>
  </main>`) },
      { name: "style.css", content: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #F4EEE7; color: #1D2D40; padding: 1.5rem; }
.grid { display: grid; gap: 1rem; grid-template-columns: 1fr; }
@media (min-width: 640px) { .grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 960px) { .grid { grid-template-columns: repeat(3, 1fr); } }
.card { background: white; border-radius: 1rem; padding: 1.25rem; box-shadow: 0 8px 24px -16px rgb(0 0 0 / .3); }
` },
      { name: "script.js", content: `// Try it: switch the preview between Desktop, Tablet and Mobile.
console.log("Cards on the page:", document.querySelectorAll(".card").length);
` },
    ],
  },
  {
    id: "todo", title: "JavaScript to-do list", summary: "Events, arrays and safe DOM updates.",
    files: [
      { name: "index.html", content: page("To-do", `  <main>
    <h1>My tasks</h1>
    <form id="form"><label for="task">New task</label> <input id="task" required maxlength="80" /> <button>Add</button></form>
    <ul id="list"></ul>
  </main>`) },
      { name: "style.css", content: `body { font-family: system-ui, sans-serif; background: #F4EEE7; color: #1D2D40; padding: 2rem; }
li { margin: .4rem 0; }
li.done span { text-decoration: line-through; color: #6C6A67; }
button { margin-left: .4rem; }
` },
      { name: "script.js", content: `const form = document.querySelector("#form");
const input = document.querySelector("#task");
const list = document.querySelector("#list");
const tasks = [];

function render() {
  list.replaceChildren(...tasks.map((task, i) => {
    const li = document.createElement("li");
    li.className = task.done ? "done" : "";
    const text = document.createElement("span");
    text.textContent = task.text; // textContent: user input is never parsed as HTML
    const toggle = document.createElement("button");
    toggle.textContent = task.done ? "Undo" : "Done";
    toggle.onclick = () => { task.done = !task.done; render(); };
    li.append(text, toggle);
    return li;
  }));
}

form.addEventListener("submit", event => {
  event.preventDefault();
  tasks.push({ text: input.value.trim(), done: false });
  input.value = "";
  render();
  console.log("Tasks:", tasks.length);
});
` },
    ],
  },
  {
    id: "form-validation", title: "Form validation", summary: "Client-side checks with accessible error messages.",
    files: [
      { name: "index.html", content: page("Register", `  <main>
    <h1>Event registration</h1>
    <form id="form" novalidate>
      <p><label for="name">Full name</label><br /><input id="name" aria-describedby="name-error" /> <span id="name-error" class="error"></span></p>
      <p><label for="email">Email</label><br /><input id="email" type="email" aria-describedby="email-error" /> <span id="email-error" class="error"></span></p>
      <button>Register</button>
    </form>
    <p id="status" role="status"></p>
  </main>`) },
      { name: "style.css", content: `body { font-family: system-ui, sans-serif; background: #F4EEE7; color: #1D2D40; padding: 2rem; }
input { padding: .5rem; border: 1px solid #828A82; border-radius: .4rem; }
input[aria-invalid="true"] { border-color: #9b1c1c; }
.error { color: #9b1c1c; font-size: .9rem; }
` },
      { name: "script.js", content: `const rules = {
  name: v => v.trim().length >= 2 || "Name must be at least 2 characters.",
  email: v => /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v) || "Enter a valid email address.",
};

document.querySelector("#form").addEventListener("submit", event => {
  event.preventDefault();
  let valid = true;
  for (const [id, rule] of Object.entries(rules)) {
    const input = document.getElementById(id);
    const result = rule(input.value);
    const ok = result === true;
    input.setAttribute("aria-invalid", String(!ok));
    document.getElementById(id + "-error").textContent = ok ? "" : result;
    if (!ok) valid = false;
  }
  document.querySelector("#status").textContent = valid ? "Thanks! (Nothing was sent — front-end practice.)" : "";
  console.log("Form valid:", valid);
});
` },
    ],
  },
  {
    id: "fetch-api", title: "Fetch data (mock API)", summary: "async/await with a fake API — no network needed.",
    files: [
      { name: "index.html", content: page("Fetch", `  <main>
    <h1>Courses</h1>
    <button id="load">Load courses</button>
    <ul id="list"></ul>
  </main>`) },
      { name: "style.css", content: `body { font-family: system-ui, sans-serif; background: #F4EEE7; color: #1D2D40; padding: 2rem; }
` },
      { name: "script.js", content: `// A fake API so the example works offline. In your project this would be fetch("/api/courses").
function fakeFetch() {
  return new Promise(resolve => setTimeout(() => resolve([
    { code: "WEB201", title: "Web Development" },
    { code: "DB202", title: "Database Systems" },
  ]), 400));
}

document.querySelector("#load").addEventListener("click", async () => {
  console.log("Loading…");
  try {
    const courses = await fakeFetch();
    document.querySelector("#list").replaceChildren(...courses.map(c => {
      const li = document.createElement("li");
      li.textContent = c.code + " — " + c.title;
      return li;
    }));
    console.log("Loaded", courses.length, "courses");
  } catch (error) {
    console.error("Could not load courses:", error);
  }
});
` },
    ],
  },
];

export function getTemplate(id: string) { return codeTemplates.find(t => t.id === id) ?? codeTemplates[0]; }
