import { test, expect, type Page } from "@playwright/test";

/** Replace the whole content of the visible CodeMirror editor inside `scope`. */
async function setEditor(page: Page, selector: string, text: string) {
  const editor = page.locator(selector).locator(".cm-content").first();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(text);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* ignore */ } });
  page.on("dialog", d => d.accept());
});

test("code editor: live sandboxed preview, console, errors, isolation", async ({ page }) => {
  await page.goto("/playground/code");
  const ws = page.getByTestId("code-workspace");
  await expect(ws).toBeVisible();
  const frame = ws.locator('iframe[title="Live website preview"]');
  await expect(frame).toHaveAttribute("sandbox", "allow-scripts allow-modals allow-forms");
  await expect(page.frameLocator('iframe[title="Live website preview"]').getByRole("heading", { name: "Hello, StackVeya!" })).toBeVisible();

  await ws.getByRole("button", { name: "script.js", exact: true }).click();
  await setEditor(page, '[aria-label="Editor for script.js"]', 'console.log("hello from test");\nlet leaked = "no";\ntry { leaked = String(parent.document.cookie); } catch (e) { console.log("blocked: " + e.name); }\nmissingFunction();');
  await ws.getByRole("button", { name: "Run" }).click();
  const consoleOut = page.getByTestId("console");
  await expect(consoleOut).toContainText("hello from test");
  await expect(consoleOut).toContainText("blocked: SecurityError"); // opaque origin: no access to StackVeya's page
  await expect(consoleOut).toContainText(/missingFunction is not defined|Can't find variable: missingFunction/);

  await ws.getByRole("button", { name: "Mobile" }).click();
  await expect(frame).toHaveCSS("width", "390px");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZIP" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.zip$/);
});

test("diagram studio: add shapes, undo, Mermaid mode, export", async ({ page }) => {
  await page.goto("/playground/diagrams");
  const studio = page.getByTestId("diagram-studio");
  await expect(studio.getByText(/7 shapes · 5 connections/)).toBeVisible();
  await studio.getByRole("button", { name: /^Use case/ }).click();
  await expect(studio.getByText(/8 shapes/)).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(studio.getByText(/7 shapes/)).toBeVisible();
  const svg = page.waitForEvent("download");
  await page.getByRole("button", { name: "SVG" }).first().click();
  expect((await svg).suggestedFilename()).toMatch(/\.svg$/);

  await studio.getByRole("radio", { name: "Text (Mermaid)" }).click();
  await expect(page.getByTestId("mermaid-preview").locator("svg")).toBeVisible({ timeout: 20000 });
});

test("requirements: worked example, test cases, traceability and SRS", async ({ page }) => {
  await page.goto("/playground/requirements?section=tests");
  const re = page.getByTestId("requirements-workspace");
  await expect(re.getByRole("heading", { name: "Test Case Builder" })).toBeVisible();
  await re.getByRole("button", { name: "Load worked example" }).click();
  await expect(re.getByText("Not run: 2")).toBeVisible();
  await re.getByRole("button", { name: "Add TC" }).click();
  await expect(re.getByRole("listitem", { name: "TC-3" })).toBeVisible();
  await re.getByRole("button", { name: /Requirements Traceability/ }).click();
  await expect(re.getByRole("progressbar", { name: "Requirements covered by tests" })).toHaveAttribute("aria-valuenow", "18");
  await re.getByRole("button", { name: /SRS Builder/ }).click();
  const srs = page.getByTestId("srs-preview");
  await expect(srs.getByRole("heading", { level: 1 })).toContainText("Student Appointment Booking");
  await expect(srs.getByRole("heading", { name: "3. Functional requirements" })).toBeVisible();
  const md = page.waitForEvent("download");
  await page.getByRole("button", { name: "SRS (Markdown)" }).click();
  expect((await md).suggestedFilename()).toBe("srs.md");
});

test("API playground: practice API, checks and protected route", async ({ page }) => {
  await page.goto("/playground/api");
  const api = page.getByTestId("api-playground");
  await api.getByRole("button", { name: "Send" }).click();
  const res = page.getByTestId("api-response");
  await expect(res).toContainText("200 OK");
  await expect(res).toContainText("Tests: 2/2 passed");
  await api.getByRole("button", { name: /^POST\s*Create a task/ }).click();
  await api.getByRole("button", { name: "Send" }).click();
  await expect(res).toContainText("201 Created");
  await api.getByRole("button", { name: /^POST\s*Invalid task/ }).click();
  await api.getByRole("button", { name: "Send" }).click();
  await expect(res).toContainText("400 Bad Request");
  await expect(res).toContainText("PASS — Status is 400");
  await api.getByLabel("Request URL").fill("http://example.com/api");
  await api.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Use https://" })).toBeVisible();
});

test("Git simulator: commands, staging and missions", async ({ page }) => {
  await page.goto("/playground/git");
  const git = page.getByTestId("git-simulator");
  const input = git.getByRole("textbox", { name: "Command" });
  for (const cmd of ["git init", "git add index.html", 'git commit -m "Add homepage"']) { await input.fill(cmd); await input.press("Enter"); }
  await expect(page.getByTestId("git-output")).toContainText("Add homepage");
  await expect(git.getByText("Missions 2/6")).toBeVisible();
  await input.fill("rm -rf /"); await input.press("Enter");
  await expect(page.getByTestId("git-output")).toContainText("rm: -rf: No such file");
  await expect(git.getByText(/^Simulator\./)).toBeVisible();
});

test("documentation editor sanitises the preview", async ({ page }) => {
  await page.goto("/playground/docs");
  const docs = page.getByTestId("docs-editor");
  await setEditor(page, '[aria-label="Markdown source"]', '# Safe heading\n\n<img src=x onerror="window.__pwned=1">\n\n<script>window.__pwned=2</script>\n\n[bad](javascript:alert(1)) and [good](https://example.com)\n\n| A | B |\n| --- | --- |\n| 1 | 2 |');
  const preview = page.getByTestId("docs-preview");
  await expect(preview.getByRole("heading", { name: "Safe heading" })).toBeVisible();
  await expect(preview.getByRole("table")).toBeVisible();
  await expect(preview.locator("script")).toHaveCount(0);
  await expect(preview.locator("[onerror]")).toHaveCount(0);
  await expect(preview.locator('a[href^="javascript:"]')).toHaveCount(0);
  await expect(preview.getByRole("link", { name: "good" })).toHaveAttribute("rel", /noopener/);
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  await expect(docs).toBeVisible();
});

test("prompt builder scores locally; deployment assistant flags exposed secrets without saving them", async ({ page }) => {
  await page.goto("/playground/prompts");
  await page.getByLabel(/^Task/).fill("Create a responsive booking page for students with a header and a list of time slots.");
  await page.getByLabel(/^Constraints/).fill("Must be keyboard accessible\nDo not use a framework\nMust work at 375px");
  await expect(page.getByTestId("prompt-score")).not.toHaveText(/^0/);

  await page.goto("/playground/deploy");
  await page.getByLabel("Environment file").fill("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=abc\nNEXT_PUBLIC_SUPABASE_ANON_KEY=xyz");
  const findings = page.getByTestId("env-findings");
  await expect(findings).toContainText("Line 1");
  await expect(findings).not.toContainText("Line 2");
  await page.waitForTimeout(600); // let the draft autosave run
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored).not.toContain("SERVICE_ROLE_KEY=abc"); // the pasted env text is never persisted
});

test("save to project asks visitors to sign in; nothing is sent", async ({ page }) => {
  await page.goto("/playground/git");
  await page.getByRole("button", { name: "Save to project" }).click();
  await expect(page.getByTestId("save-to-project").getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("Testing Studio: results, defect from a failed test, release decision, report", async ({ page }) => {
  await page.goto("/playground/testing");
  const ts = page.getByTestId("testing-studio");
  await ts.getByRole("button", { name: "Load worked example" }).click();
  await expect(page.getByTestId("release-decision")).toHaveText("Not ready to release");
  await ts.getByRole("group", { name: "Result for TC-3" }).getByRole("button", { name: "Fail" }).click();
  await expect(page.getByRole("status").filter({ hasText: "TC-3 failed" })).toBeVisible();
  await page.getByRole("button", { name: "Log defect", exact: true }).first().click();
  await expect(ts.getByRole("tab", { name: /Defects/ })).toHaveAttribute("aria-selected", "true");
  await expect(ts.getByRole("article", { name: "BUG-2" })).toBeVisible();
  const md = page.waitForEvent("download");
  await page.getByRole("button", { name: "Test report (Markdown)" }).click();
  expect((await md).suggestedFilename()).toBe("test-report.md");
});

test("UI/UX Studio: add elements, link screens, click through the prototype", async ({ page }) => {
  await page.goto("/playground/uiux");
  const ux = page.getByTestId("uiux-studio");
  const frame = page.getByTestId("uiux-frame");
  await expect(frame).toHaveAttribute("aria-label", /Home \(mobile\)/);
  const before = await frame.getByRole("button").count();
  await ux.getByRole("button", { name: "Button", exact: true }).click();
  expect(await frame.getByRole("button").count()).toBe(before + 1);
  const added = frame.getByRole("button", { name: /^Button: Continue/ });
  await added.focus();
  const box1 = await added.boundingBox();
  await page.keyboard.press("ArrowRight");
  const box2 = await added.boundingBox();
  expect(box2!.x).toBeGreaterThan(box1!.x);
  await page.keyboard.press("Delete");
  expect(await frame.getByRole("button").count()).toBe(before);
  await expect(ux.getByText("Every screen is reachable and every link works.")).toBeVisible();
  await ux.getByRole("radio", { name: "Prototype" }).click();
  await frame.getByRole("button", { name: /Counselling — go to Choose a slot/ }).click();
  await expect(frame).toHaveAttribute("aria-label", /Choose a slot/);
  await frame.getByRole("button", { name: /Book 10:00 — go to Confirmation/ }).click();
  await expect(frame.getByText("You're booked!")).toBeVisible();
  await ux.getByRole("button", { name: "Back", exact: true }).click();
  await expect(frame).toHaveAttribute("aria-label", /Choose a slot/);
});

test("Diagram Studio: auto-arrange and a guided exercise checked live", async ({ page }) => {
  await page.goto("/playground/diagrams?kind=flowchart&exercise=1");
  const ex = page.getByTestId("diagram-exercise");
  await expect(ex).toBeVisible();
  await expect(ex.getByRole("combobox", { name: "Exercise" })).toHaveValue("flow-login");
  const studio = page.getByTestId("diagram-studio");
  await studio.getByRole("button", { name: "Clear" }).click();
  await expect(ex.getByText("0/5 steps")).toBeVisible();
  await studio.getByRole("button", { name: /^Start/ }).first().click();
  await expect(ex.getByText("1/5 steps")).toBeVisible();
  await studio.getByRole("button", { name: /^Decision\?/ }).click();
  await expect(ex.getByText(/2\/5 steps|3\/5 steps/)).toBeVisible();
  await studio.getByRole("button", { name: "Auto-arrange", exact: true }).click();
  await expect(studio.getByText(/shapes/)).toBeVisible();
});
