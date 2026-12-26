/**
 * A small, honest Git SIMULATOR for learning (pure TypeScript, runs in the browser).
 * It models the working tree, staging area, commits, branches and merges well enough to practise
 * the everyday workflow. It is NOT real Git: no remotes, rebase, stash or real hashes, and no
 * shell. Commands are parsed by this module only; nothing is executed on any computer.
 */
export type Files = Record<string, string>;
export type Commit = { id: string; message: string; parents: string[]; tree: Files; branch: string; seq: number };
export type Repo = {
  initialised: boolean;
  working: Files;
  index: Files;            // staged snapshot (full tree, like Git's index)
  commits: Record<string, Commit>;
  branches: Record<string, string | null>;
  head: string;            // current branch name
  seq: number;
  conflict: string[] | null;
  mergeHead: string | null;  // set while a conflicted merge is being resolved
  resolved: number;          // how many conflicted merges were completed
};

export const emptyRepo = (): Repo => ({ initialised: false, working: { "index.html": "<h1>Hello</h1>\n" }, index: {}, commits: {}, branches: {}, head: "main", seq: 0, conflict: null, mergeHead: null, resolved: 0 });

/** Deterministic 7-char id (not a real SHA-1). */
export function fakeHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

/** Splits a command line, honouring "double" and 'single' quotes. */
export function tokenize(line: string): string[] {
  const out: string[] = []; let cur = ""; let quote: string | null = null; let had = false;
  for (const ch of line.trim()) {
    if (quote) { if (ch === quote) quote = null; else cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; had = true; continue; }
    if (/\s/.test(ch)) { if (cur || had) { out.push(cur); cur = ""; had = false; } continue; }
    cur += ch;
  }
  if (cur || had) out.push(cur);
  return out;
}

const headCommit = (r: Repo) => r.branches[r.head] ?? null;
const treeOf = (r: Repo, id: string | null): Files => (id ? r.commits[id].tree : {});
const same = (a: Files, b: Files) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if (a[x] !== b[x]) return false; return true; };
const validName = (n: string) => /^[A-Za-z0-9][A-Za-z0-9._/-]{0,40}$/.test(n) && !n.includes("..");
const validFile = (n: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,40}$/.test(n);

export function status(r: Repo) {
  const head = treeOf(r, headCommit(r));
  const staged: string[] = [], unstaged: string[] = [], untracked: string[] = [];
  for (const f of new Set([...Object.keys(head), ...Object.keys(r.index)])) if (head[f] !== r.index[f]) staged.push(`${f in r.index ? (f in head ? "modified" : "new file") : "deleted"}:   ${f}`);
  for (const f of new Set([...Object.keys(r.index), ...Object.keys(r.working)])) {
    if (!(f in r.index) && f in r.working) untracked.push(f);
    else if (r.index[f] !== r.working[f]) unstaged.push(`${f in r.working ? "modified" : "deleted"}:   ${f}`);
  }
  return { staged: staged.sort(), unstaged: unstaged.sort(), untracked: untracked.sort() };
}

function ancestors(r: Repo, id: string | null): Set<string> {
  const seen = new Set<string>(); const stack = id ? [id] : [];
  while (stack.length) { const c = stack.pop()!; if (seen.has(c)) continue; seen.add(c); stack.push(...r.commits[c].parents); }
  return seen;
}
function mergeBase(r: Repo, a: string, b: string): string | null {
  const anc = ancestors(r, a);
  const order = [...ancestors(r, b)].filter(x => anc.has(x)).sort((x, y) => r.commits[y].seq - r.commits[x].seq);
  return order[0] ?? null;
}

function makeCommit(r: Repo, message: string, parents: string[], tree: Files): Repo {
  const seq = r.seq + 1;
  const id = fakeHash(`${seq}|${message}|${parents.join(",")}|${JSON.stringify(tree)}`);
  return { ...r, seq, commits: { ...r.commits, [id]: { id, message, parents, tree: { ...tree }, branch: r.head, seq } }, branches: { ...r.branches, [r.head]: id } };
}

export type Result = { repo: Repo; output: string; ok: boolean };
const fail = (repo: Repo, output: string): Result => ({ repo, output, ok: false });

export function run(repo: Repo, line: string): Result {
  const t = tokenize(line);
  if (!t.length) return { repo, output: "", ok: true };
  const [cmd, ...args] = t;

  // file helpers (simulated editor actions)
  if (cmd === "ls") return { repo, output: Object.keys(repo.working).sort().join("  ") || "(no files)", ok: true };
  if (cmd === "cat") { const f = args[0]; return f && f in repo.working ? { repo, output: repo.working[f], ok: true } : fail(repo, `cat: ${f ?? ""}: No such file`); }
  if (cmd === "touch" || cmd === "edit" || cmd === "write") {
    const [f, ...rest] = args;
    if (!f || !validFile(f)) return fail(repo, "Usage: edit <file> \"new content\"  (file names: letters, digits, . _ -)");
    if (Object.keys(repo.working).length >= 30 && !(f in repo.working)) return fail(repo, "The simulator allows up to 30 files.");
    const content = cmd === "touch" ? (repo.working[f] ?? "") : `${rest.join(" ").slice(0, 2000)}\n`;
    return { repo: { ...repo, working: { ...repo.working, [f]: content } }, output: cmd === "touch" ? `created ${f}` : `wrote ${f}`, ok: true };
  }
  if (cmd === "rm") { const f = args[0]; if (!f || !(f in repo.working)) return fail(repo, `rm: ${f ?? ""}: No such file`); const w = { ...repo.working }; delete w[f]; return { repo: { ...repo, working: w }, output: `removed ${f}`, ok: true }; }
  if (cmd === "clear" || cmd === "help") return { repo, output: cmd, ok: true };

  if (cmd !== "git") return fail(repo, `${cmd}: not available in this simulator. Try git, ls, cat, touch, edit, rm or help.`);
  const [sub, ...rest] = args;
  if (!sub) return fail(repo, "usage: git <command>. Try git status.");
  if (sub === "init") {
    if (repo.initialised) return { repo, output: "Reinitialized existing Git repository (simulated)", ok: true };
    return { repo: { ...repo, initialised: true, branches: { main: null }, head: "main" }, output: "Initialized empty Git repository (simulated) on branch main", ok: true };
  }
  if (!repo.initialised) return fail(repo, "fatal: not a git repository. Run git init first.");
  if (repo.conflict && !["status", "add", "commit", "log", "diff", "merge"].includes(sub)) return fail(repo, `You are in the middle of a merge. Fix ${repo.conflict.join(", ")} (edit the file), then git add and git commit.`);

  switch (sub) {
    case "status": {
      const s = status(repo);
      const lines = [`On branch ${repo.head}`];
      if (repo.conflict) lines.push(`You have unmerged paths: ${repo.conflict.join(", ")}`, '  (fix conflicts and run "git add" then "git commit")');
      if (!headCommit(repo)) lines.push("No commits yet");
      if (s.staged.length) lines.push("Changes to be committed:", ...s.staged.map(x => `\t${x}`));
      if (s.unstaged.length) lines.push("Changes not staged for commit:", ...s.unstaged.map(x => `\t${x}`));
      if (s.untracked.length) lines.push("Untracked files:", ...s.untracked.map(x => `\t${x}`));
      if (!s.staged.length && !s.unstaged.length && !s.untracked.length) lines.push("nothing to commit, working tree clean");
      return { repo, output: lines.join("\n"), ok: true };
    }
    case "add": {
      if (!rest.length) return fail(repo, "Nothing specified, nothing added. Try git add . or git add <file>");
      const index = { ...repo.index };
      const targets = rest.includes(".") || rest.includes("-A") ? [...new Set([...Object.keys(repo.working), ...Object.keys(index)])] : rest;
      for (const f of targets) {
        if (f in repo.working) index[f] = repo.working[f];
        else if (f in index) delete index[f];
        else return fail(repo, `fatal: pathspec '${f}' did not match any files`);
      }
      let conflict = repo.conflict;
      if (conflict) { conflict = conflict.filter(f => !(f in index) || /^<{7}|^={7}|^>{7}/m.test(index[f])); if (!conflict.length) conflict = null; }
      return { repo: { ...repo, index, conflict }, output: "", ok: true };
    }
    case "commit": {
      const mi = rest.indexOf("-m");
      const message = mi >= 0 ? rest[mi + 1] : undefined;
      if (!message?.trim()) return fail(repo, 'Aborting commit: write a message with git commit -m "Describe the change"');
      if (repo.conflict) return fail(repo, `Committing is not possible because you have unmerged files: ${repo.conflict.join(", ")}`);
      const parent = headCommit(repo);
      const merging = repo.mergeHead;
      if (!merging && same(repo.index, treeOf(repo, parent))) return fail(repo, "nothing to commit (use git add to stage changes)");
      const made = makeCommit(repo, message.slice(0, 120), [parent, merging].filter(Boolean) as string[], repo.index);
      const next = merging ? { ...made, mergeHead: null, resolved: repo.resolved + 1 } : made;
      const id = next.branches[next.head]!;
      return { repo: next, output: `[${repo.head} ${id}] ${message.slice(0, 120)}`, ok: true };
    }
    case "log": {
      const lines: string[] = []; let id = headCommit(repo);
      const oneline = rest.includes("--oneline");
      const seen = new Set<string>();
      const queue = id ? [id] : [];
      const all: Commit[] = [];
      while (queue.length) { id = queue.shift()!; if (seen.has(id)) continue; seen.add(id); all.push(repo.commits[id]); queue.push(...repo.commits[id].parents); }
      all.sort((a, b) => b.seq - a.seq);
      for (const c of all) {
        const refs = Object.entries(repo.branches).filter(([, v]) => v === c.id).map(([k]) => (k === repo.head ? `HEAD -> ${k}` : k));
        const deco = refs.length ? ` (${refs.join(", ")})` : "";
        lines.push(oneline ? `${c.id}${deco} ${c.message}` : `commit ${c.id}${deco}${c.parents.length > 1 ? `\nMerge: ${c.parents.join(" ")}` : ""}\n\n    ${c.message}\n`);
      }
      return { repo, output: lines.join("\n") || `fatal: your current branch '${repo.head}' does not have any commits yet`, ok: lines.length > 0 };
    }
    case "diff": {
      const staged = rest.includes("--staged") || rest.includes("--cached");
      const a = staged ? treeOf(repo, headCommit(repo)) : repo.index, b = staged ? repo.index : repo.working;
      const out: string[] = [];
      for (const f of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
        if (a[f] === b[f] || (!staged && !(f in repo.index))) continue;
        out.push(`--- a/${f}`, `+++ b/${f}`, ...(a[f] ?? "").split("\n").filter(Boolean).map(l => `-${l}`), ...(b[f] ?? "").split("\n").filter(Boolean).map(l => `+${l}`));
      }
      return { repo, output: out.join("\n"), ok: true };
    }
    case "branch": {
      if (!rest.length) return { repo, output: Object.keys(repo.branches).sort().map(b => `${b === repo.head ? "*" : " "} ${b}`).join("\n"), ok: true };
      if (rest[0] === "-d") {
        const b = rest[1]; if (!b || !(b in repo.branches)) return fail(repo, `error: branch '${b ?? ""}' not found`);
        if (b === repo.head) return fail(repo, `error: cannot delete the branch '${b}' you are on`);
        const tip = repo.branches[b]; if (tip && !ancestors(repo, headCommit(repo)).has(tip)) return fail(repo, `error: branch '${b}' is not fully merged`);
        const branches = { ...repo.branches }; delete branches[b]; return { repo: { ...repo, branches }, output: `Deleted branch ${b}`, ok: true };
      }
      const name = rest[0];
      if (!validName(name)) return fail(repo, `fatal: '${name}' is not a valid branch name`);
      if (name in repo.branches) return fail(repo, `fatal: a branch named '${name}' already exists`);
      if (!headCommit(repo)) return fail(repo, "fatal: make your first commit before creating branches");
      return { repo: { ...repo, branches: { ...repo.branches, [name]: headCommit(repo) } }, output: "", ok: true };
    }
    case "checkout": case "switch": {
      let name = rest[0]; let r = repo;
      if (name === "-b" || name === "-c") {
        name = rest[1];
        const made = run(repo, `git branch ${name ?? ""}`); if (!made.ok) return made; r = made.repo;
      }
      if (!name || !(name in r.branches)) return fail(repo, `error: pathspec '${name ?? ""}' did not match any branch. Create it with git ${sub} ${sub === "switch" ? "-c" : "-b"} ${name ?? "<name>"}`);
      const s = status(r);
      if (s.staged.length || s.unstaged.length) return fail(repo, "error: your local changes would be overwritten. Commit them first.");
      const tree = treeOf(r, r.branches[name]);
      const working: Files = { ...tree };
      for (const f of s.untracked) working[f] = r.working[f];
      return { repo: { ...r, head: name, index: { ...tree }, working }, output: `Switched to ${r === repo ? "" : "a new "}branch '${name}'`, ok: true };
    }
    case "merge": {
      if (rest[0] === "--abort") { if (!repo.mergeHead) return fail(repo, "fatal: There is no merge to abort"); const tree = treeOf(repo, headCommit(repo)); const r2: Repo = { ...repo, conflict: null, mergeHead: null, index: { ...tree }, working: { ...tree } }; return { repo: r2, output: "Merge aborted.", ok: true }; }
      const other = rest[0];
      if (!other || !(other in repo.branches)) return fail(repo, `merge: ${other ?? ""} - not something we can merge`);
      if (other === repo.head) return fail(repo, "Already up to date.");
      const s = status(repo); if (s.staged.length || s.unstaged.length) return fail(repo, "error: commit your changes before you merge.");
      const ours = headCommit(repo), theirs = repo.branches[other];
      if (!theirs || ancestors(repo, ours).has(theirs)) return { repo, output: "Already up to date.", ok: true };
      if (!ours || ancestors(repo, theirs).has(ours)) {
        const tree = treeOf(repo, theirs);
        return { repo: { ...repo, branches: { ...repo.branches, [repo.head]: theirs }, index: { ...tree }, working: { ...repo.working, ...tree } }, output: `Updating ${ours ?? "(none)"}..${theirs}\nFast-forward`, ok: true };
      }
      const base = treeOf(repo, mergeBase(repo, ours, theirs)), a = treeOf(repo, ours), b = treeOf(repo, theirs);
      const merged: Files = {}; const conflicts: string[] = [];
      for (const f of new Set([...Object.keys(base), ...Object.keys(a), ...Object.keys(b)])) {
        const vb = base[f], va = a[f], vt = b[f];
        if (va === vt) { if (va !== undefined) merged[f] = va; }
        else if (va === vb) { if (vt !== undefined) merged[f] = vt; }
        else if (vt === vb) { if (va !== undefined) merged[f] = va; }
        else { conflicts.push(f); merged[f] = `<<<<<<< ${repo.head}\n${va ?? ""}=======\n${vt ?? ""}>>>>>>> ${other}\n`; }
      }
      if (conflicts.length) {
        const r2: Repo = { ...repo, working: { ...repo.working, ...merged }, index: { ...a }, conflict: conflicts, mergeHead: theirs };
        return { repo: r2, output: `${conflicts.map(f => `CONFLICT (content): Merge conflict in ${f}`).join("\n")}\nAutomatic merge failed; fix conflicts and then commit the result.`, ok: false };
      }
      const next = makeCommit({ ...repo, index: merged }, `Merge branch '${other}' into ${repo.head}`, [ours, theirs], merged);
      return { repo: { ...next, index: { ...merged }, working: { ...repo.working, ...merged } }, output: `Merge made by the 'ort' strategy (simulated).`, ok: true };
    }
    case "push": case "pull": case "clone": case "fetch": case "remote":
      return fail(repo, `git ${sub} talks to a remote such as GitHub. The simulator has no network — practise it for real with GitHub Desktop or git in your own terminal.`);
    default:
      return fail(repo, `git: '${sub}' is not supported by the simulator. Supported: init, status, add, commit, log, diff, branch, checkout, switch, merge.`);
  }
}

export type Mission = { id: string; title: string; goal: string; hint: string; check: (r: Repo) => boolean };
export const missions: Mission[] = [
  { id: "init", title: "1. Start a repository", goal: "Turn the folder into a Git repository.", hint: "git init", check: r => r.initialised },
  { id: "first-commit", title: "2. First commit", goal: "Stage index.html and commit it.", hint: 'git add index.html, then git commit -m "Add homepage"', check: r => Object.keys(r.commits).length >= 1 },
  { id: "second-commit", title: "3. Change and commit again", goal: "Edit a file, look at the diff, then commit the change.", hint: 'edit index.html "<h1>My site</h1>" → git diff → git add . → git commit -m "Update heading"', check: r => Object.keys(r.commits).length >= 2 },
  { id: "branch", title: "4. Work on a feature branch", goal: "Create and switch to a branch called feature/contact and commit a new file there.", hint: 'git switch -c feature/contact → touch contact.html → git add . → git commit -m "Add contact page"', check: r => Object.values(r.commits).some(c => c.branch === "feature/contact" && "contact.html" in c.tree) },
  { id: "merge", title: "5. Merge the feature", goal: "Switch back to main and merge feature/contact.", hint: "git switch main → git merge feature/contact", check: r => { const m = r.branches.main; return !!m && "contact.html" in r.commits[m].tree && r.head === "main"; } },
  { id: "conflict", title: "6. Resolve a merge conflict", goal: "Make main and a branch change the same file differently, merge, fix the conflict and commit.", hint: "Edit the file to remove the <<<<<<< ======= >>>>>>> markers, then git add and git commit.", check: r => r.resolved > 0 },
];

/** Commit graph rows for drawing: newest first with lane index per branch. */
export function graph(r: Repo) {
  const lanes = Object.keys(r.branches).sort((a, b) => (a === "main" ? -1 : b === "main" ? 1 : a.localeCompare(b)));
  const commits = Object.values(r.commits).sort((a, b) => b.seq - a.seq);
  return { lanes, rows: commits.map(c => ({ ...c, lane: Math.max(0, lanes.indexOf(c.branch)), refs: Object.entries(r.branches).filter(([, v]) => v === c.id).map(([k]) => k) })) };
}

export function sanitizeRepo(input: unknown): Repo | null {
  if (!input || typeof input !== "object") return null;
  const x = input as Repo;
  try {
    if (typeof x.initialised !== "boolean" || typeof x.head !== "string" || typeof x.seq !== "number") return null;
    const files = (f: unknown): Files => Object.fromEntries(Object.entries((f ?? {}) as Record<string, unknown>).filter(([k, v]) => validFile(k) && typeof v === "string").slice(0, 30).map(([k, v]) => [k, (v as string).slice(0, 4000)]));
    const commits: Record<string, Commit> = {};
    for (const [id, c] of Object.entries(x.commits ?? {}).slice(0, 300)) {
      if (!/^[0-9a-f]{7}$/.test(id) || !c || typeof c.message !== "string") continue;
      commits[id] = { id, message: c.message.slice(0, 120), parents: (Array.isArray(c.parents) ? c.parents : []).filter(p => typeof p === "string").slice(0, 2), tree: files(c.tree), branch: String(c.branch ?? "main").slice(0, 41), seq: Number(c.seq) || 0 };
    }
    const branches: Record<string, string | null> = {};
    for (const [b, v] of Object.entries(x.branches ?? {}).slice(0, 30)) if (validName(b) && (v === null || (typeof v === "string" && v in commits))) branches[b] = v;
    for (const c of Object.values(commits)) c.parents = c.parents.filter(p => p in commits);
    const conflict = Array.isArray(x.conflict) ? x.conflict.filter(f => typeof f === "string").slice(0, 30) : null;
    const mergeHead = typeof x.mergeHead === "string" && x.mergeHead in commits ? x.mergeHead : null;
    return { initialised: x.initialised, working: files(x.working), index: files(x.index), commits, branches, head: x.head in branches || !x.initialised ? x.head.slice(0, 41) : "main", seq: x.seq, conflict: conflict?.length && mergeHead ? conflict : null, mergeHead, resolved: Math.max(0, Number(x.resolved) || 0) };
  } catch { return null; }
}
