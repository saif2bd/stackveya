#!/usr/bin/env node
/**
 * StackVeya Original video renderer (programmatic, no paid AI video service).
 *
 *   node video-production/render.mjs [slug ...] [--tts=none|say|piper] [--voice=Samantha] [--fps=30]
 *
 * For each lesson script in video-production/lessons/*.mjs:
 *  1. runs every code example for real (Node.js, PGlite SQL, HTML in Chromium, an HTTP server) and captures the output;
 *  2. renders each scene step as a 1280×720 frame from HTML in headless Chromium (Playwright);
 *  3. narration: --tts=command (e.g. Kokoro, Apache-2.0, offline), --tts=say (macOS voices), --tts=piper, or none
 *     (captions only; timing from reading speed). Narration is synthetic and labelled as such on the site;
 *  4. builds MP4 (H.264/AAC, soft English subtitles), WebVTT captions, transcript, chapters, thumbnail,
 *     storyboard (Markdown + contact sheet) and manifest.json in video-production/out/<slug>/.
 */
import { chromium } from "playwright";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "node:net";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const args = process.argv.slice(2);
const opt = k => args.find(a => a.startsWith(`--${k}=`))?.split("=")[1];
const TTS = opt("tts") ?? "none";
const VOICE = opt("voice") ?? (TTS === "say" ? "Samantha" : "");
const PIPER_MODEL = opt("piper-model") ?? process.env.PIPER_MODEL ?? "";
const W = 1280, H = 720;
const SCALE = Number(opt("scale") ?? 1.5); // 1.5 → 1920×1080 output
const WPS = 2.45; // reading / speaking speed used when there is no narration audio
const only = args.filter(a => !a.startsWith("--"));
const outRoot = resolve(opt("out") ?? join(root, "media", "lessons")); // served by the app at /media/lessons/<slug>/…
const fontUrl = `data:font/woff2;base64,${readFileSync(join(root, "src/app/fonts/plus-jakarta-sans-latin-wght-normal.woff2")).toString("base64")}`;

const C = { cream: "#F4EEE7", navy: "#1D2D40", terra: "#A15F49", terraDark: "#8A4F3C", sage: "#C5CBC0", sageWash: "#E7EAE3", ink: "#2B2A28", muted: "#5E5B57", sand: "#E4DCD4", white: "#FFFFFF", code: "#101B29" };

/* ---------------- executors: real output, never invented ---------------- */
const cacheDir = join(here, ".cache");
const scratch = name => { const d = join(cacheDir, `${name}-${process.pid}-${Math.random().toString(36).slice(2, 8)}`); mkdirSync(d, { recursive: true }); return d; };
function runNode(code) {
  const dir = scratch("node");
  const f = join(dir, "main.mjs"); writeFileSync(f, code);
  try { return execFileSync(process.execPath, [f], { cwd: dir, timeout: 20000, encoding: "utf8" }).trimEnd(); }
  catch (e) { return `${e.stdout ?? ""}${e.stderr ?? ""}`.trimEnd(); }
  finally { rmSync(dir, { recursive: true, force: true }); }
}
async function runSql(setup, query) {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  try {
    if (setup) await db.exec(setup);
    const results = await db.exec(query);
    const last = results[results.length - 1];
    if (!last?.fields?.length) return `${last?.affectedRows ?? 0} row(s) affected`;
    const cols = last.fields.map(f => f.name);
    const rows = last.rows.map(r => cols.map(c => (r[c] === null ? "NULL" : String(r[c]))));
    const w = cols.map((c, i) => Math.max(c.length, ...rows.map(r => r[i].length)));
    const line = cells => cells.map((c, i) => ` ${c.padEnd(w[i])} `).join("│");
    return [line(cols), w.map(n => "─".repeat(n + 2)).join("┼"), ...rows.map(line), `(${rows.length} row${rows.length === 1 ? "" : "s"})`].join("\n");
  } catch (e) { return `ERROR: ${e.message}`; }
  finally { await db.close(); }
}
const freePort = () => new Promise(res => { const s = createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
async function startServer(serverCode) {
  const port = await freePort();
  const dir = scratch("srv"); const f = join(dir, "server.mjs"); writeFileSync(f, serverCode.replaceAll("__PORT__", String(port)));
  const child = spawn(process.execPath, [f], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PORT: String(port) } });
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  return { url: `http://127.0.0.1:${port}`, stop: () => { child.kill(); rmSync(dir, { recursive: true, force: true }); } };
}
async function runHttp(serverCode, requests) {
  const port = await freePort();
  const dir = scratch("http");
  const f = join(dir, "server.mjs"); writeFileSync(f, serverCode.replaceAll("__PORT__", String(port)));
  const child = spawn(process.execPath, [f], { stdio: ["ignore", "pipe", "pipe"] });
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const lines = [];
    for (const r of requests) {
      const res = await fetch(`http://127.0.0.1:${port}${r.path}`, { method: r.method ?? "GET", headers: r.body ? { "Content-Type": "application/json" } : undefined, body: r.body ? JSON.stringify(r.body) : undefined });
      const text = await res.text();
      let body = text; try { body = JSON.stringify(JSON.parse(text)); } catch { /* plain text */ }
      lines.push(`$ ${r.method ?? "GET"} ${r.path}${r.body ? ` ${JSON.stringify(r.body)}` : ""}`, `${res.status} ${res.statusText}`, body, "");
    }
    return lines.join("\n").trimEnd();
  } finally { child.kill(); rmSync(dir, { recursive: true, force: true }); }
}

/** Shell commands in a throw-away folder (git, node, npm --offline). Shows each command and its real output. */
function runBash(commands, files = {}, home = "~/project") {
  const dir = scratch("bash");
  for (const [f, body] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), body); }
  const env = { ...process.env, GIT_AUTHOR_NAME: "StackVeya Student", GIT_AUTHOR_EMAIL: "student@example.com", GIT_COMMITTER_NAME: "StackVeya Student", GIT_COMMITTER_EMAIL: "student@example.com", GIT_AUTHOR_DATE: "2027-01-10T09:00:00", GIT_COMMITTER_DATE: "2027-01-10T09:00:00", NO_COLOR: "1" }; delete env.FORCE_COLOR;
  const out = [];
  try {
    for (const c of commands) {
      const shown = typeof c === "string" ? c : c.show; const cmd = typeof c === "string" ? c : c.run;
      let r; try { r = execFileSync("bash", ["-c", `{ ${cmd}
} 2>&1`], { cwd: dir, env, timeout: 120000, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { r = `${e.stdout ?? ""}${e.stderr ?? ""}`; }
      r = r.replaceAll(dir, home); // only the throw-away folder path is replaced, so output stays readable
      if (shown !== null) out.push(`$ ${shown}`, ...(r.trimEnd() ? [r.trimEnd()] : []));
    }
    return out.join("\n");
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** JSX → JavaScript with the TypeScript compiler, then rendered to HTML with react-dom/server. */
async function runJsx(code, render = "App") {
  const ts = (await import("typescript")).default;
  const js = ts.transpileModule(`${code}\nimport { renderToStaticMarkup as __r } from "react-dom/server";\nconsole.log(__r(<${render} />));`, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return runNode(js);
}
/** Tailwind CSS v4 compiled with @tailwindcss/postcss for the classes used in the HTML. */
async function runTailwind(html) {
  const dir = scratch("tw");
  try {
    writeFileSync(join(dir, "index.html"), html);
    const postcss = (await import("postcss")).default; const tw = (await import("@tailwindcss/postcss")).default;
    const r = await postcss([tw({ base: dir })]).process(`@import "tailwindcss";`, { from: join(dir, "input.css") });
    return r.css;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/* ---------------- HTML scene templates ---------------- */
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function highlight(code, lang) {
  const kw = { js: /\b(const|let|var|function|return|if|else|for|of|await|async|import|from|export|new|true|false|null|try|catch)\b/g, sql: /\b(SELECT|FROM|WHERE|JOIN|ON|INSERT|INTO|VALUES|CREATE|TABLE|PRIMARY|KEY|REFERENCES|INTEGER|TEXT|SERIAL|NOT|NULL|UNIQUE|ORDER|BY|GROUP|COUNT|AS|UPDATE|SET|DELETE|INNER|LEFT|VARCHAR|DATE|DEFAULT|CHECK|AND|DESC)\b/g };
  return code.split("\n").map(line => {
    let s = esc(line);
    if (lang === "html") s = s.replace(/(&lt;\/?)([a-z0-9-]+)/g, `$1<b style="color:#E9B9A5;font-weight:400">$2</b>`).replace(/([a-z-]+)=(&quot;[^&]*&quot;)/g, `<i style="color:#C5CBC0;font-style:normal">$1</i>=<i style="color:#F1D49A;font-style:normal">$2</i>`);
    else if (lang === "css") s = s.replace(/([a-z-]+)(\s*:)/g, `<i style="color:#9FC7B6;font-style:normal">$1</i>$2`).replace(/([.#][a-z][\w-]*)/g, `<b style="color:#E9B9A5;font-weight:400">$1</b>`);
    else if (lang === "bash") s = s.replace(/^(\$)/, `<b style="color:#E9B9A5">$1</b>`);
    else {
      s = s.replace(/(&quot;[^&]*?&quot;|'[^']*?'|`[^`]*?`)/g, `<i style="color:#F1D49A;font-style:normal">$1</i>`);
      if (kw[lang]) s = s.replace(kw[lang], `<b style="color:#9FC7B6;font-weight:400">$1</b>`);
      s = s.replace(/(\/\/.*$|--.*$)/, `<span style="color:#9AA3AD">$1</span>`);
    }
    return s || " ";
  });
}

const base = (meta, scene, idx, total, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Jakarta;src:url(${fontUrl}) format("woff2");font-weight:200 800}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${W}px;height:${H}px;overflow:hidden;background:${C.cream};font-family:Jakarta,sans-serif;color:${C.navy}}
.top{position:absolute;left:56px;right:56px;top:30px;display:flex;align-items:center;gap:12px;font-size:15px;font-weight:700;color:${C.muted}}
.pill{background:${C.navy};color:#fff;border-radius:999px;padding:5px 12px;font-size:13px}
.chap{margin-left:auto;color:${C.terraDark}}
.foot{position:absolute;left:56px;right:56px;bottom:22px;display:flex;align-items:center;gap:12px;font-size:12px;color:${C.muted}}
.bar{flex:1;height:5px;background:${C.sand};border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:${C.terra};width:${Math.round(((idx + 1) / total) * 100)}%}
.stage{position:absolute;left:56px;right:56px;top:84px;bottom:66px}
.center{height:100%;display:flex;flex-direction:column;justify-content:center}
h1{font-size:44px;font-weight:800;letter-spacing:-.02em;line-height:1.08}
h2{font-size:34px;font-weight:800;letter-spacing:-.015em;line-height:1.1;margin-bottom:22px}
.card{background:#FEFCFB;border:1.5px solid ${C.sand};border-radius:22px}
.hidden{opacity:.13}
.mono{font-family:"DejaVu Sans Mono",monospace}
</style></head><body>
<div class="top"><span class="pill">Stage ${meta.stage}</span><span>${esc(meta.title)}</span><span class="chap">${esc(scene.chapter ?? "")}</span></div>
<div class="stage">${body}</div>
<div class="foot"><span style="font-weight:800;color:${C.navy}">StackVeya Original</span><span>· AI-assisted, human-checked</span><span class="bar"><i></i></span><span>${idx + 1}/${total}</span></div>
</body></html>`;

function sceneBody(scene, step, meta) {
  const shown = i => i <= step;
  switch (scene.kind) {
    case "title": return `<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:48px;height:100%;align-items:center">
      <div><p style="font-size:16px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${C.terraDark}">StackVeya Original Lesson</p>
      <h1 style="font-size:58px;margin-top:16px">${esc(scene.heading ?? meta.title)}</h1><p style="font-size:22px;color:${C.muted};margin-top:18px;line-height:1.5">${esc(scene.subtitle ?? meta.description)}</p></div>
      <div class="card" style="padding:30px"><p style="font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C.muted}">You will be able to</p>
      <ul style="list-style:none;margin-top:16px">${meta.objectives.map((o, i) => `<li class="${shown(Math.min(i, scene.narration.length - 1)) ? "" : "hidden"}" style="display:flex;gap:12px;font-size:19px;line-height:1.45;margin-top:12px"><span style="flex:none;width:26px;height:26px;border-radius:99px;background:${C.terra};color:#fff;font-size:14px;font-weight:800;display:grid;place-items:center">${i + 1}</span>${esc(o)}</li>`).join("")}</ul></div></div>`;
    case "bullets": return `<div class="center"><h2>${esc(scene.heading)}</h2><div style="display:grid;grid-template-columns:${scene.items.length > 4 ? "1fr 1fr" : "1fr"};gap:16px">${scene.items.map((it, i) => `<div class="card ${shown(scene.revealAll ? 0 : i) ? "" : "hidden"}" style="padding:20px 24px;display:flex;gap:18px;align-items:flex-start"><span style="flex:none;width:44px;height:44px;border-radius:14px;background:${i % 2 ? C.navy : C.terra};color:#fff;display:grid;place-items:center;font-size:20px;font-weight:800">${esc(it.icon ?? i + 1)}</span><div><p style="font-size:23px;font-weight:800">${esc(it.title)}</p>${it.text ? `<p style="font-size:18px;color:${C.muted};margin-top:4px;line-height:1.45">${esc(it.text)}</p>` : ""}</div></div>`).join("")}</div></div>`;
    case "steps": return `<div class="center"><h2>${esc(scene.heading)}</h2><div style="display:flex;gap:14px;align-items:stretch">${scene.items.map((it, i) => `<div class="card ${shown(i) ? "" : "hidden"}" style="flex:1;padding:22px;position:relative"><span style="display:inline-grid;place-items:center;width:40px;height:40px;border-radius:99px;background:${C.navy};color:#fff;font-weight:800;font-size:18px">${i + 1}</span><p style="font-size:25px;font-weight:800;margin-top:16px;line-height:1.2">${esc(it.title)}</p><p style="font-size:19px;color:${C.muted};margin-top:10px;line-height:1.45">${esc(it.text ?? "")}</p>${i < scene.items.length - 1 ? `<span style="position:absolute;right:-13px;top:40px;color:${C.terra};font-size:22px;font-weight:800">›</span>` : ""}</div>`).join("")}</div>${scene.note ? `<p style="margin-top:26px;font-size:20px;color:${C.muted}">${esc(scene.note)}</p>` : ""}</div>`;
    case "compare": return `<div class="center"><h2>${esc(scene.heading)}</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:22px">${[scene.left, scene.right].map((col, ci) => `<div class="card ${shown(ci) ? "" : "hidden"}" style="padding:26px;border-color:${ci ? C.terra : C.sand}"><p style="font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${ci ? C.terraDark : C.muted}">${esc(col.label)}</p><ul style="list-style:none;margin-top:14px">${col.items.map(x => `<li style="font-size:20px;line-height:1.4;margin-top:12px;display:flex;gap:10px"><span style="color:${ci ? C.terra : C.muted};font-weight:800">${ci ? "✓" : "✗"}</span>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div></div>`;
    case "diagram": {
      const nodes = scene.nodes.map(n => ({ w: 200, h: 70, ...n }));
      const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
      const fill = { box: ["#FEFCFB", C.navy, C.navy], dark: [C.navy, C.navy, "#fff"], accent: [C.terra, C.terra, "#fff"], soft: [C.sageWash, "#9AA39A", C.navy], db: ["#FEFCFB", C.terra, C.navy], actor: ["transparent", "transparent", C.navy], oval: ["#FEFCFB", C.navy, C.navy] };
      const edge = e => {
        const a = byId[e.from], b = byId[e.to]; const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
        const dx = bx - ax, dy = by - ay; const horiz = Math.abs(dx) * a.h > Math.abs(dy) * a.w;
        const x1 = horiz ? ax + Math.sign(dx) * a.w / 2 : ax, y1 = horiz ? ay : ay + Math.sign(dy) * a.h / 2;
        const x2 = horiz ? bx - Math.sign(dx) * b.w / 2 : bx, y2 = horiz ? by : by - Math.sign(dy) * b.h / 2;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        return `<g opacity="${shown(e.step ?? 0) ? 1 : 0.1}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${e.color ?? C.navy}" stroke-width="2.5" ${e.dashed ? 'stroke-dasharray="8 6"' : ""} marker-end="url(#ar)"/>${e.label ? `<rect x="${mx - e.label.length * 4.6 - 8}" y="${my - 14}" width="${e.label.length * 9.2 + 16}" height="26" rx="13" fill="${C.cream}"/><text x="${mx}" y="${my + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.terraDark}">${esc(e.label)}</text>` : ""}</g>`;
      };
      const node = n => { const [bg, stroke, fg] = fill[n.kind ?? "box"]; const op = shown(n.step ?? 0) ? 1 : 0.1;
        if (n.kind === "actor") return `<g opacity="${op}"><circle cx="${n.x + n.w / 2}" cy="${n.y + 12}" r="11" fill="none" stroke="${C.navy}" stroke-width="2.5"/><path d="M${n.x + n.w / 2} ${n.y + 23} v26 m-18 -16 h36 m-18 16 l-14 20 m14 -20 l14 20" stroke="${C.navy}" stroke-width="2.5" fill="none"/><text x="${n.x + n.w / 2}" y="${n.y + n.h + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="${fg}">${esc(n.label)}</text></g>`;
        const lines = String(n.label).split("\n"); const rx = n.kind === "oval" ? n.h / 2 : 16;
        const shape = n.kind === "db" ? `<path d="M${n.x} ${n.y + 12} a${n.w / 2} 12 0 0 1 ${n.w} 0 v${n.h - 24} a${n.w / 2} 12 0 0 1 ${-n.w} 0 z" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/><path d="M${n.x} ${n.y + 12} a${n.w / 2} 12 0 0 0 ${n.w} 0" fill="none" stroke="${stroke}" stroke-width="2.5"/>`
          : `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${bg}" stroke="${stroke}" stroke-width="2.5"/>`;
        return `<g opacity="${op}">${shape}${lines.map((l, i) => `<text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 6 + (i - (lines.length - 1) / 2) * 22}" text-anchor="middle" font-size="${i ? 15 : 18}" font-weight="${i ? 500 : 800}" fill="${fg}">${esc(l)}</text>`).join("")}</g>`; };
      const groups = (scene.groups ?? []).map(g => `<g opacity="${shown(g.step ?? 0) ? 1 : 0.1}"><rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="22" fill="${g.fill ?? "rgba(197,203,192,.28)"}" stroke="${C.sand}" stroke-width="2" ${g.dashed ? 'stroke-dasharray="10 8"' : ""}/><text x="${g.x + 18}" y="${g.y + 30}" font-size="15" font-weight="800" letter-spacing="1.5" fill="${C.muted}">${esc(g.label.toUpperCase())}</text></g>`).join("");
      const all = [...nodes.map(n => ({ x: n.x, y: n.y, w: n.w, h: n.h + (n.kind === "actor" ? 20 : 0) })), ...(scene.groups ?? [])];
      const x0 = Math.min(...all.map(b => b.x)) - 30, y0 = Math.min(...all.map(b => b.y)) - 30, x1 = Math.max(...all.map(b => b.x + b.w)) + 30, y1 = Math.max(...all.map(b => b.y + b.h)) + 30;
      const svgH = H - 84 - 66 - 78 - (scene.caption ? 40 : 0);
      return `<h2>${esc(scene.heading)}</h2><svg width="${W - 112}" height="${svgH}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="xMidYMid meet" font-family="Jakarta, sans-serif"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${C.navy}"/></marker></defs>${groups}${(scene.edges ?? []).map(edge).join("")}${nodes.map(node).join("")}</svg>${scene.caption ? `<p style="position:absolute;bottom:0;left:0;font-size:17px;color:${C.muted}">${esc(scene.caption)}</p>` : ""}`;
    }
    case "code": {
      const lines = highlight(scene.code, scene.lang);
      const hl = new Set((scene.highlight?.[Math.min(step, (scene.highlight?.length ?? 1) - 1)] ?? []));
      const showOut = scene.output !== undefined && step >= (scene.outputStep ?? scene.narration.length - 1);
      const raw = scene.code.split("\n"); const maxLen = Math.max(...raw.map(l => l.length));
      const wide = scene.output !== undefined && maxLen > 58; const cols = scene.output === undefined ? "1fr" : wide ? "1.45fr 1fr" : "1.15fr 1fr";
      const codeW = scene.output === undefined ? W - 112 : (W - 112 - 18) * (wide ? 1.45 / 2.45 : 1.15 / 2.15);
      const fs = Math.max(11.5, Math.min(19, Math.floor((440 / lines.length / 1.5) * 10) / 10, Math.floor(((codeW - 36 - 34) / (0.61 * maxLen)) * 10) / 10));
      const code = `<div style="background:${C.code};border-radius:20px;overflow:hidden;height:100%;display:flex;flex-direction:column"><div style="display:flex;gap:8px;align-items:center;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.1)"><i style="width:11px;height:11px;border-radius:9px;background:#E9B9A5"></i><i style="width:11px;height:11px;border-radius:9px;background:#F1D49A"></i><i style="width:11px;height:11px;border-radius:9px;background:${C.sage}"></i><span class="mono" style="margin-left:10px;color:rgba(255,255,255,.85);font-size:14px">${esc(scene.file)}</span></div><pre class="mono" style="padding:14px 0;font-size:${fs}px;line-height:1.5;color:#fff">${lines.map((l, i) => `<div style="display:flex;padding:0 18px;background:${hl.has(i + 1) ? "rgba(161,95,73,.38)" : "transparent"};border-left:4px solid ${hl.has(i + 1) ? C.terra : "transparent"}"><span style="width:34px;color:rgba(255,255,255,.35);flex:none">${i + 1}</span><span style="white-space:pre-wrap;word-break:break-all">${l}</span></div>`).join("")}</pre></div>`;
      const out = scene.output === undefined ? "" : scene.outputKind === "image"
        ? `<div class="card" style="height:100%;overflow:hidden;display:flex;flex-direction:column;opacity:${showOut ? 1 : 0.12}"><p style="padding:12px 18px;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C.muted};border-bottom:1.5px solid ${C.sand}">Result · rendered in Chromium</p><img src="${scene.output}" style="width:100%;flex:1;object-fit:contain;object-position:top;background:#fff"/></div>`
        : `<div style="background:#0B131E;border-radius:20px;height:100%;display:flex;flex-direction:column;opacity:${showOut ? 1 : 0.12}"><p style="padding:12px 18px;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9FC7B6;border-bottom:1px solid rgba(255,255,255,.1)">${esc(scene.outputLabel ?? "Output · actually executed")}</p><pre class="mono" style="padding:16px 18px;font-size:${scene.output.split("\n").length > 14 ? 13 : 15}px;line-height:1.5;color:#E8ECEF;white-space:pre-wrap">${esc(scene.output)}</pre></div>`;
      return `<h2 style="margin-bottom:16px">${esc(scene.heading)}</h2><div style="display:grid;grid-template-columns:${cols};gap:18px;height:calc(100% - 58px)">${code}${out}</div>`;
    }
    case "summary": return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px;height:100%">
      <div class="card" style="padding:30px"><p style="font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C.muted}">Summary</p><ul style="list-style:none;margin-top:12px">${scene.points.map(p => `<li style="font-size:20px;line-height:1.4;margin-top:14px;display:flex;gap:12px"><span style="color:${C.terra};font-weight:800">✓</span>${esc(p)}</li>`).join("")}</ul></div>
      <div style="background:${C.navy};color:#fff;border-radius:22px;padding:30px;opacity:${step >= 1 ? 1 : 0.15}"><p style="font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#E9B9A5">Practical exercise</p><p style="font-size:26px;font-weight:800;margin-top:12px;line-height:1.25">${esc(scene.exercise.title)}</p><ol style="margin-top:16px;padding-left:22px">${scene.exercise.steps.map(s => `<li style="font-size:18px;line-height:1.45;margin-top:8px;color:rgba(255,255,255,.88)">${esc(s)}</li>`).join("")}</ol><p style="margin-top:22px;font-size:16px;color:#E9B9A5;font-weight:700">Practise in: ${esc(scene.exercise.studio)}</p></div></div>`;
    default: throw new Error(`Unknown scene kind ${scene.kind}`);
  }
}

function thumbnailHtml(meta) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>@font-face{font-family:Jakarta;src:url(${fontUrl}) format("woff2");font-weight:200 800}*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${C.navy};font-family:Jakarta;color:#fff;position:relative;overflow:hidden}</style></head><body>
  <div style="position:absolute;inset:0;background:radial-gradient(45% 60% at 0% 0%,rgba(161,95,73,.55),transparent 70%),radial-gradient(40% 60% at 100% 100%,rgba(197,203,192,.25),transparent 70%)"></div>
  <div style="position:absolute;left:72px;top:70px;display:flex;gap:12px"><span style="background:${C.terra};border-radius:99px;padding:8px 18px;font-weight:800;font-size:22px">Stage ${meta.stage}</span><span style="border:2px solid rgba(255,255,255,.35);border-radius:99px;padding:6px 16px;font-weight:700;font-size:20px">StackVeya Original</span></div>
  <h1 style="position:absolute;left:72px;right:420px;top:170px;font-size:${meta.title.length > 34 ? 64 : 76}px;line-height:1.04;font-weight:800;letter-spacing:-.02em">${esc(meta.title)}</h1>
  <p style="position:absolute;left:72px;bottom:70px;font-size:24px;color:rgba(255,255,255,.75);max-width:700px">${esc(meta.tagline ?? meta.description)}</p>
  <div style="position:absolute;right:72px;top:150px;width:300px;height:420px;border-radius:32px;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.15);display:grid;place-items:center;font-size:150px;font-weight:800;color:${C.sage}">${meta.stage}</div>
  </body></html>`;
}

/* ---------------- narration ---------------- */
function tts(text, outFile) {
  if (TTS === "say") { execFileSync("say", ["-v", VOICE, "-r", "175", "-o", `${outFile}.aiff`, text]); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${outFile}.aiff`, "-ar", "48000", "-ac", "1", outFile]); rmSync(`${outFile}.aiff`); return; }
  if (TTS === "piper") { if (!PIPER_MODEL) throw new Error("--tts=piper needs --piper-model=/path/voice.onnx"); execFileSync("piper", ["--model", PIPER_MODEL, "--output_file", `${outFile}.raw.wav`], { input: text }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${outFile}.raw.wav`, "-ar", "48000", "-ac", "1", outFile]); rmSync(`${outFile}.raw.wav`); return; }
  if (TTS === "windows") {
    // Built-in Windows voices (System.Speech). No install needed; less natural than Kokoro.
    const txt = `${outFile}.txt`; writeFileSync(txt, text, "utf8");
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ${VOICE ? `$s.SelectVoice('${VOICE.replace(/'/g, "")}'); ` : ""}$s.Rate = -1; $s.SetOutputToWaveFile('${outFile}.raw.wav'); $s.Speak([IO.File]::ReadAllText('${txt}')); $s.Dispose()`;
    execFileSync("powershell", ["-NoProfile", "-Command", ps]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${outFile}.raw.wav`, "-ar", "48000", "-ac", "1", outFile]); rmSync(`${outFile}.raw.wav`); rmSync(txt); return;
  }
  if (TTS === "command") {
    // e.g. --tts-command="python3 video-production/tts/kokoro_say.py {text} {out}"  ({text} = UTF-8 text file, {out} = WAV to write)
    const tmpl = opt("tts-command"); if (!tmpl) throw new Error("--tts=command needs --tts-command=\"… {text} {out}\"");
    const txt = `${outFile}.txt`; writeFileSync(txt, text);
    const [cmd, ...rest] = tmpl.split(" ").map(p => p.replace("{text}", txt).replace("{out}", `${outFile}.raw.wav`));
    execFileSync(cmd, rest, { stdio: "inherit" });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${outFile}.raw.wav`, "-ar", "48000", "-ac", "1", outFile]); rmSync(`${outFile}.raw.wav`); rmSync(txt); return;
  }
  throw new Error(`Unknown TTS ${TTS}`);
}
/** Pronunciation help for the voice only — captions and transcripts keep the original words. */
const SAY = [
  [/\bNode\.js\b/g, "Node J S"], [/\bNext\.js\b/g, "Next J S"], [/\bnpm\b/g, "N P M"], [/\bnpx\b/g, "N P X"], [/\bAPIs\b/g, "A P Is"], [/\bAPI\b/g, "A P I"],
  [/\bJSON\b/g, "Jason"], [/\bJSX\b/g, "J S X"], [/\bSQL\b/g, "S Q L"], [/\bPostgreSQL\b/g, "Postgres Q L"], [/\bHTML\b/g, "H T M L"], [/\bCSS\b/g, "C S S"],
  [/\bHTTP\b/g, "H T T P"], [/\bHTTPS\b/g, "H T T P S"], [/\bURLs\b/g, "U R Ls"], [/\bURL\b/g, "U R L"], [/\bUI\b/g, "U I"], [/\bUX\b/g, "U X"], [/\bVS Code\b/g, "V S Code"],
  [/\bERD\b/g, "E R D"], [/\bMVP\b/g, "M V P"], [/\bMoSCoW\b/g, "Moscow"], [/\bCRUD\b/g, "crud"], [/\bCORS\b/g, "cors"], [/\bYAML\b/g, "yammel"], [/\bCI\b/g, "C I"],
  [/\bPBL\b/g, "P B L"], [/\bAI\b/g, "A I"], [/\bREADME\b/g, "read me"], [/\.gitignore\b/g, "dot git ignore"], [/\.env\.example\b/g, "dot env dot example"], [/\.env\b/g, "dot env"],
  [/\.vscode\b/g, "dot V S code"], [/\bSupabase\b/g, "Soopa-base"], [/\bVercel\b/g, "Ver-sell"], [/\bStackVeya\b/g, "Stack Veya"], [/\bPGlite\b/g, "P G lite"],
  [/\buseState\b/g, "use state"], [/\bsetSeats\b/g, "set seats"], [/\bres\.json\b/g, "res dot json"], [/\bpackage\.json\b/g, "package dot json"], [/\be\.g\.\s/g, "for example, "],
  [/\bGET\b/g, "get"], [/\bPOST\b/g, "post"], [/\bPATCH\b/g, "patch"], [/\bDELETE\b/g, "delete"], [/\bLTS\b/g, "L T S"], [/\bH\.264\b/g, "H 264"], [/\bGitHub\b/g, "Git Hub"],
];
export const sayable = text => SAY.reduce((t, [re, to]) => t.replace(re, to), text);
const sentencesOf = text => text.split(/(?<=[.!?])\s+/).filter(Boolean);
const KOKORO_DIR = resolve(process.env.KOKORO_DIR ?? join(here, ".voice"));
const KOKORO_VOICE = VOICE || process.env.KOKORO_VOICE || "af_heart";
const KOKORO_SPEED = Number(opt("speed") ?? 0.94);
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

/** Synthesises every step of a lesson in one Kokoro run; returns per-step audio files and per-sentence timings. */
function kokoroBatch(jobs, workDir) {
  const jobFile = join(workDir, "tts-jobs.json"); writeFileSync(jobFile, JSON.stringify(jobs));
  execFileSync(PYTHON, [join(here, "tts", "kokoro_batch.py"), jobFile, workDir, KOKORO_DIR, KOKORO_VOICE, String(KOKORO_SPEED)], { stdio: ["ignore", "inherit", "inherit"] });
  return JSON.parse(readFileSync(join(workDir, "tts-result.json"), "utf8"));
}

const audioLen = f => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }));
const ts = s => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = (s % 60).toFixed(3); return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${sec.padStart(6, "0")}`; };
function cues(text, start, dur) {
  // split narration into short caption lines (~12 words) weighted by length
  const sentences = text.split(/(?<=[.!?])\s+/); // "Node.js" and "e.g." stay intact
  const parts = sentences.flatMap(s => { const w = s.trim().split(/\s+/); const out = []; for (let i = 0; i < w.length; i += 13) out.push(w.slice(i, i + 13).join(" ")); return out; }).filter(Boolean);
  const total = parts.reduce((n, p) => n + p.length, 0); let t = start;
  return parts.map(p => { const d = (p.length / total) * dur; const c = { start: t, end: t + d, text: p }; t += d; return c; });
}

/* ---------------- build one lesson ---------------- */
async function build(browser, lessonFile) {
  const { default: lesson } = await import(pathToFileURL(lessonFile).href);
  const meta = lesson.meta;
  const dir = join(outRoot, meta.slug), frames = join(dir, ".frames");
  rmSync(dir, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  const verification = [];

  // 1. execute code examples
  for (const [i, s] of lesson.scenes.entries()) {
    if (s.kind !== "code" || !s.run) continue;
    const missing = (s.run.requires ?? []).filter(m => { try { createRequire(join(here, "package.json")).resolve(m); return false; } catch { return true; } });
    if (missing.length) {
      s.output = `Not executed in this build.\n\nThis example needs: ${missing.join(", ")}\nInstall it (npm install --prefix video-production) and render again.\nThe lesson stays unpublishable until this check passes.`;
      s.outputLabel = "Not yet verified"; verification.push({ scene: i + 1, check: `requires ${missing.join(", ")}`, pass: false }); continue;
    }
    if (s.run.type === "node") s.output = runNode(s.run.code ?? s.code);
    if (s.run.type === "sql") s.output = await runSql(s.run.setup, s.run.query ?? s.code);
    if (s.run.type === "http") s.output = await runHttp(s.run.server ?? s.code, s.run.requests);
    if (s.run.type === "bash") s.output = runBash(s.run.commands, s.run.files, s.run.home);
    if (s.run.type === "jsx") { const html = await runJsx(s.run.code ?? s.code, s.run.render); s.renderedHtml = html; if (s.run.show === "html") s.output = html; else { s.run.type = "html"; s.run.html = `<!doctype html><html><head><style>${s.run.css ?? "body{font-family:sans-serif;padding:24px}"}</style></head><body>${html}</body></html>`; s.htmlOutput = html; } }
    if (s.run.type === "tailwind") { const css = await runTailwind(s.run.html ?? s.code); s.cssBytes = css.length; s.run.type = "html"; s.run.html = `<!doctype html><html><head><style>${css}</style></head><body>${s.run.html ?? s.code}</body></html>`; }
    if (s.run.type === "httpPage") {
      const srv = await startServer(s.run.server); const p = await browser.newPage({ viewport: { width: 640, height: 480 } });
      try { await p.goto(srv.url + (s.run.path ?? "/")); if (s.run.waitFor) await p.getByText(s.run.waitFor).first().waitFor({ timeout: 5000 }); s.htmlOutput = await p.content(); const png = join(frames, `exec-${i}.png`); await p.screenshot({ path: png }); s.output = `data:image/png;base64,${readFileSync(png).toString("base64")}`; s.outputKind = "image"; }
      finally { await p.close(); srv.stop(); }
    }
    if (s.run.type === "html") { const p = await browser.newPage({ viewport: { width: 640, height: 480 } }); await p.setContent(s.run.html ?? s.code, { waitUntil: "load" }); const png = join(frames, `exec-${i}.png`); await p.screenshot({ path: png }); await p.close(); s.output = `data:image/png;base64,${readFileSync(png).toString("base64")}`; s.outputKind = "image"; }
    if (s.run.expect) for (const e of [].concat(s.run.expect)) { const ok = s.outputKind === "image" ? (s.htmlOutput ?? s.run.html ?? s.code).includes(e) : s.output.includes(e); verification.push({ scene: i + 1, check: `output contains ${JSON.stringify(e)}`, pass: ok }); if (!ok) throw new Error(`${meta.slug} scene ${i + 1}: expected output to contain ${e}\n--- got ---\n${s.output}`); }
    else verification.push({ scene: i + 1, check: `${s.run.type} example executed`, pass: !/^ERROR|Error:/m.test(s.output ?? "") });
  }

  for (const [i, s] of lesson.scenes.entries()) if (s.kind === "code" && !s.run) verification.push({ scene: i + 1, check: s.notRunReason ? `not executed: ${s.notRunReason}` : "illustrative snippet (not a runnable program)", pass: null });

  // 2. frames + narration per step
  const total = lesson.scenes.length; let t = 0; const segments = []; const allCues = []; const chapters = [];
  let voiced = null;
  if (TTS === "kokoro") {
    const jobs = lesson.scenes.flatMap((s, i) => s.narration.map((text, k) => ({ id: `s${String(i).padStart(2, "0")}-${k}`, sentences: sentencesOf(text).map(sayable) })));
    voiced = kokoroBatch(jobs, frames);
  }
  for (const [i, s] of lesson.scenes.entries()) {
    if (s.chapter && (!chapters.length || chapters[chapters.length - 1].title !== s.chapter)) chapters.push({ title: s.chapter, start: Math.round(t * 10) / 10 });
    for (const [k, text] of s.narration.entries()) {
      const png = join(frames, `s${String(i).padStart(2, "0")}-${k}.png`);
      await page.setContent(base(meta, s, i, total, sceneBody(s, k, meta)), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: png });
      let dur, wav = null;
      if (voiced) {
        const v = voiced[`s${String(i).padStart(2, "0")}-${k}`]; wav = v.file; dur = v.duration + 1.0; // a short beat after each step to look at the visual
        // captions follow the real audio: each sentence gets its own measured start and end
        sentencesOf(text).forEach((sentence, n) => allCues.push(...cues(sentence, t + v.sentences[n][0], v.sentences[n][1] - v.sentences[n][0])));
      } else if (TTS !== "none") { wav = png.replace(/\.png$/, ".wav"); tts(text, wav); dur = audioLen(wav) + 0.6; allCues.push(...cues(text, t, dur - 0.5)); }
      else { dur = Math.max(3.2, text.split(/\s+/).length / WPS + 0.8); allCues.push(...cues(text, t, dur - 0.3)); }
      segments.push({ png, wav, dur, scene: i }); t += dur;
    }
  }
  await page.close();

  // 3. encode
  // short cross-dissolve between consecutive frames (3 blended frames, 0.1 s each, taken from the end of the earlier slot)
  const shown = [];
  segments.forEach((sg, i) => {
    const next = segments[i + 1];
    if (!next) { shown.push({ png: sg.png, dur: sg.dur }); return; }
    shown.push({ png: sg.png, dur: sg.dur - 0.3 });
    const blends = [25, 50, 75].map(pct => ({ pct, png: sg.png.replace(/\.png$/, `-x${pct}.png`) }));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", sg.png, "-i", next.png, "-filter_complex",
      "[0:v]format=gbrp,split=3[a0][a1][a2];[1:v]format=gbrp,split=3[b0][b1][b2];" + blends.map((b, n) => `[a${n}][b${n}]blend=all_expr='A*${(100 - b.pct) / 100}+B*${b.pct / 100}'[o${n}]`).join(";"),
      ...blends.flatMap((b, n) => ["-map", `[o${n}]`, "-frames:v", "1", b.png])]);
    for (const b of blends) shown.push({ png: b.png, dur: 0.1 });
  });
  const ff = p => p.replaceAll("\\", "/"); // ffmpeg concat lists want forward slashes (Windows too)
  const list = shown.map(s => `file '${ff(s.png)}'\nduration ${s.dur.toFixed(3)}`).join("\n") + `\nfile '${ff(shown[shown.length - 1].png)}'\n`;
  writeFileSync(join(frames, "frames.txt"), list);
  const vtt = "WEBVTT\n\n" + allCues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join("\n");
  writeFileSync(join(dir, "captions.en.vtt"), vtt);
  let audioArgs = ["-f", "lavfi", "-t", t.toFixed(3), "-i", "anullsrc=r=48000:cl=mono"];
  if (TTS !== "none") {
    const alist = segments.map(s => `file '${s.wav}'\n`).join(""); // pad each clip to its slot
    segments.forEach(s => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", s.wav, "-af", `apad=whole_dur=${s.dur.toFixed(3)}`, "-ar", "48000", "-ac", "1", `${s.wav}.pad.wav`]));
    writeFileSync(join(frames, "audio.txt"), segments.map(s => `file '${ff(s.wav)}.pad.wav'\n`).join("")); void alist;
    audioArgs = ["-f", "concat", "-safe", "0", "-i", join(frames, "audio.txt")];
  }
  const mp4 = join(dir, "video.mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(frames, "frames.txt"), ...audioArgs, "-i", join(dir, "captions.en.vtt"),
    "-map", "0:v", "-map", "1:a", "-map", "2:s", "-vf", `fps=${opt("fps") ?? 30},format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-crf", "24",
    "-c:a", "aac", "-b:a", TTS === "none" ? "32k" : "96k", "-c:s", "mov_text", "-metadata:s:s:0", "language=eng", "-metadata", `title=${meta.title}`, "-metadata", `comment=StackVeya Original. AI-assisted script and visuals; code examples executed; ${TTS === "none" ? "captions only" : `synthetic narration (${TTS === "kokoro" ? `Kokoro-82M, ${KOKORO_VOICE}` : TTS})`}.`, "-movflags", "+faststart", "-shortest", mp4]);

  // 4. thumbnail, contact sheet, storyboard, transcript, manifest
  const tp = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await tp.setContent(thumbnailHtml(meta), { waitUntil: "load" }); await tp.evaluate(() => document.fonts.ready);
  await tp.screenshot({ path: join(dir, "thumbnail.jpg"), type: "jpeg", quality: 86 }); await tp.close();
  const lastFrames = lesson.scenes.map((s, i) => join(frames, `s${String(i).padStart(2, "0")}-${s.narration.length - 1}.png`));
  writeFileSync(join(frames, "sheet.txt"), lastFrames.map(f => `file '${ff(f)}'\nduration 1`).join("\n") + `\nfile '${ff(lastFrames[lastFrames.length - 1])}'\n`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(frames, "sheet.txt"), "-vf",
    `fps=1,scale=480:270,pad=492:282:6:6:color=0xF4EEE7,tile=4x${Math.ceil(lastFrames.length / 4)}:color=0xF4EEE7`, "-frames:v", "1", "-q:v", "4", join(dir, "contact-sheet.jpg")]);
  const duration = Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4], { encoding: "utf8" })));
  let tt = 0;
  const board = [`# Storyboard — ${meta.title}`, "", `Stage ${meta.stage} · ${Math.floor(duration / 60)} min ${duration % 60} s · ${lesson.scenes.length} scenes · narration: ${TTS === "none" ? "captions only (silent build)" : TTS === "kokoro" ? `synthetic voice (Kokoro-82M, ${KOKORO_VOICE})` : `${TTS}${VOICE ? ` (${VOICE})` : ""}`}`, "", "## Learning objectives", ...meta.objectives.map(o => `- ${o}`), "", "![Contact sheet](contact-sheet.jpg)", "",
    ...lesson.scenes.flatMap((s, i) => { const d = segments.filter(sg => sg.scene === i).reduce((a, b) => a + b.dur, 0); const line = [`## ${i + 1}. ${s.heading ?? s.kind} (${ts(tt).slice(3, 8)}, ${d.toFixed(0)} s)`, "", `**Chapter:** ${s.chapter ?? "—"} · **Visual:** ${s.kind}${s.kind === "code" ? ` — \`${s.file}\`${s.run ? ` (executed: ${s.run.type})` : ""}` : ""}${s.visual ? ` — ${s.visual}` : ""}`, "", ...s.narration.map((n, k) => `${k + 1}. ${n}`), ""]; tt += d; return line; })].join("\n");
  writeFileSync(join(dir, "storyboard.md"), board);
  const transcript = lesson.scenes.flatMap(s => s.narration).join("\n\n");
  writeFileSync(join(dir, "transcript.txt"), transcript);
  const codeExamples = lesson.scenes.filter(s => s.kind === "code").map(s => ({ title: s.heading, file: s.file, lang: s.lang, code: s.code, output: s.outputKind === "image" ? null : s.output ?? null, executed: !!s.run }));
  const manifest = { renderer_version: 1, slug: meta.slug, stage: meta.stage, title: meta.title, description: meta.description, objectives: meta.objectives, duration_seconds: duration, chapters, studio: meta.studio, exercise: lesson.scenes.find(s => s.kind === "summary")?.exercise ?? null,
    summary: lesson.scenes.find(s => s.kind === "summary")?.points ?? [], code_examples: codeExamples, transcript, narration: TTS === "none" ? "none" : "tts", voice: TTS === "none" ? null : TTS === "kokoro" ? `Kokoro-82M ${KOKORO_VOICE}` : (VOICE || opt("tts-command") || TTS), ai_generated: true,
    production: { renderer: "StackVeya render.mjs (Playwright + FFmpeg)", script: "AI-assisted, human-reviewed", visuals: "original, generated from code", generated_at: new Date().toISOString() }, verification,
    verified: verification.every(v => v.pass !== false), files: { video: "video.mp4", captions: "captions.en.vtt", thumbnail: "thumbnail.jpg", storyboard: "storyboard.md" } };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  rmSync(frames, { recursive: true, force: true });
  const size = (readFileSync(mp4).length / 1048576).toFixed(1);
  console.log(`✓ ${meta.slug}: ${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")} · ${size} MB · ${lesson.scenes.length} scenes · ${verification.length} code checks`);
}

const files = readdirSync(join(here, "lessons")).filter(f => f.endsWith(".mjs")).sort().map(f => join(here, "lessons", f)).filter(f => !only.length || only.some(s => f.includes(s)));
if (!files.length) { console.error("No lessons matched."); process.exit(1); }
mkdirSync(outRoot, { recursive: true });
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
try { for (const f of files) await build(browser, f); } finally { await browser.close(); rmSync(cacheDir, { recursive: true, force: true }); }
if (existsSync(outRoot)) console.log(`Output: ${outRoot}`);
