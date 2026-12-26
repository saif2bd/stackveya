"use client";

import { marked } from "marked";
import DOMPurify from "dompurify";

/**
 * Markdown → sanitised HTML for previews of learner-written documents.
 * DOMPurify removes scripts, event handlers and javascript: URLs; links open safely.
 */
export function renderMarkdown(md: string): string {
  const html = marked.parse(md, { async: false, gfm: true, breaks: false }) as string;
  const clean = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ["style", "iframe", "form", "input", "button"], FORBID_ATTR: ["style"] });
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, "text/html");
  for (const a of Array.from(doc.querySelectorAll("a[href]"))) {
    const href = a.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer nofollow"); }
  }
  return doc.body.firstElementChild?.innerHTML ?? "";
}

/** A standalone, printable HTML file (no scripts) for download / print-to-PDF. */
export function markdownToHtmlDocument(title: string, md: string): string {
  const body = renderMarkdown(md);
  const safeTitle = title.replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]!));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${safeTitle}</title><style>
body{font-family:system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1.5rem;color:#151E2C;line-height:1.6}
h1,h2,h3{color:#1D2D40}table{border-collapse:collapse;width:100%;margin:1rem 0;font-size:.9rem}
th,td{border:1px solid #E4DCD4;padding:.4rem .5rem;text-align:left;vertical-align:top}th{background:#F3EDE7}
code{background:#F3EDE7;padding:0 .25rem;border-radius:.25rem}pre{background:#151E2C;color:#fff;padding:1rem;border-radius:.5rem;overflow:auto}
@media print{body{margin:0}}</style></head><body>${body}</body></html>`;
}
