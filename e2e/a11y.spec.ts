import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Automated accessibility audit with axe-core (already in node_modules via eslint-plugin-jsx-a11y).
 * Fails on "serious" or "critical" WCAG 2.x A/AA violations. Automated checks find only part of
 * the problems; keyboard and screen-reader behaviour is covered by the other specs and manual review.
 */
const axeSource = readFileSync(join(process.cwd(), "node_modules/axe-core/axe.min.js"), "utf8");
type Violation = { id: string; impact: string | null; help: string; nodes: { target: string[] }[] };

async function audit(page: Page) {
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<{ violations: Violation[] }> } }).axe;
    return axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
  });
  return result.violations.filter(v => v.impact === "serious" || v.impact === "critical")
    .map(v => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map(n => n.target.join(" ")).join(" | ")}`);
}

const pages: [string, string | null][] = [
  ["/", null], ["/about", null], ["/learning-path", null], ["/learning-path/frontend-development", null], ["/tools/react", null],
  ["/playground", null], ["/playground/code", "code-workspace"], ["/playground/diagrams", "diagram-studio"], ["/playground/requirements", "requirements-workspace"],
  ["/playground/api", "api-playground"], ["/playground/git", "git-simulator"], ["/playground/docs", "docs-editor"], ["/playground/prompts", "prompt-builder"],
  ["/playground/deploy", "deploy-assistant"], ["/playground/sql", "sql-sandbox"], ["/sign-in", null],
];

for (const [path, ready] of pages) {
  test(`no serious accessibility violations: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (ready) await page.getByTestId(ready).waitFor();
    await page.waitForLoadState("networkidle");
    expect(await audit(page)).toEqual([]);
  });
}

test("no serious violations in open tabs, dialogs and panels", async ({ page }) => {
  await page.goto("/learning-path/database-development");
  for (const tab of ["Explore", "Practice", "Build", "Validate", "Submit"]) {
    await page.getByRole("tab", { name: tab }).click();
    expect(await audit(page), tab).toEqual([]);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Search StackVeya" }).click();
  await page.getByRole("combobox").fill("react");
  expect(await audit(page), "search dialog").toEqual([]);
});

test("no serious violations in the original lesson player and its tabs", async ({ page }) => {
  const { existsSync } = await import("node:fs");
  test.skip(!existsSync(join(process.cwd(), "media/lessons/stage-06-rest-apis/video.mp4")), "lesson not rendered");
  await page.goto("/videos/originals/stage-06-rest-apis");
  await page.getByTestId("original-lesson").waitFor();
  expect(await audit(page), "overview").toEqual([]);
  for (const tab of ["Transcript", "Code examples", "Practice"]) {
    await page.getByRole("tab", { name: tab }).click();
    expect(await audit(page), tab).toEqual([]);
  }
  await page.goto("/videos");
  expect(await audit(page), "video library with originals").toEqual([]);
  await page.goto("/videos/react-intro");
  expect(await audit(page), "topic lesson with original").toEqual([]);
});
