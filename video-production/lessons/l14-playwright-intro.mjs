const page = `<!doctype html>
<html lang="en"><body>
  <h1>Book a study room</h1>
  <label for="slot">Time slot</label>
  <select id="slot">
    <option value="">Choose…</option>
    <option>10:00</option>
    <option>14:00</option>
  </select>
  <button id="book">Book</button>
  <p role="status" id="msg"></p>
  <script>
    book.onclick = () => {
      msg.textContent = slot.value
        ? "Booked for " + slot.value
        : "Please choose a time slot";
    };
  </script>
</body></html>`;
const spec = `import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/booking.html");
});

test("books a chosen slot", async ({ page }) => {
  await page.getByLabel("Time slot").selectOption("10:00");
  await page.getByRole("button", { name: "Book" }).click();
  await expect(page.getByRole("status")).toHaveText("Booked for 10:00");
});

test("asks for a slot when none is chosen", async ({ page }) => {
  await page.getByRole("button", { name: "Book" }).click();
  await expect(page.getByRole("status")).toHaveText("Please choose a time slot");
});`;
const config = `import { defineConfig } from "@playwright/test";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir: ".", reporter: "list",
  use: { baseURL: "http://127.0.0.1:4173", ...(executablePath ? { launchOptions: { executablePath } } : {}) },
  webServer: { command: "node serve.mjs", url: "http://127.0.0.1:4173/booking.html", reuseExistingServer: false },
});`;
const serve = `import { createServer } from "node:http"; import { readFileSync } from "node:fs";
createServer((q, s) => { s.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); s.end(readFileSync("booking.html")); }).listen(4173, "127.0.0.1");`;

const lesson = {
  meta: {
    slug: "playwright-intro", stage: 8, title: "Introduction to Playwright",
    description: "Write end-to-end tests that drive a real browser: locators by role and label, actions, web-first assertions and reading test results.",
    tagline: "Tests that use your site like a real person.",
    objectives: ["Explain what an end-to-end test checks", "Find elements with accessible locators", "Perform actions and assert results", "Run tests and read the report"],
    studio: { label: "Testing Studio", href: "/playground/testing" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn Playwright, a tool for end-to-end testing. Playwright opens a real browser and uses your website the way a person would.",
      "You will find elements with accessible locators, and perform actions like clicking and choosing options.",
      "Then you will write assertions, run the tests, and read the results." ] },
    { kind: "steps", chapter: "End-to-end tests", heading: "What an end-to-end test does", items: [
      { title: "Open", text: "Launch a browser and go to a page." },
      { title: "Find", text: "Locate elements the way users see them." },
      { title: "Act", text: "Click, type, select, upload." },
      { title: "Assert", text: "Expect what the user should see." } ], narration: [
      "An end-to-end test follows four steps. It opens a browser and goes to a page.",
      "It finds elements, ideally the way users see them: by their role, label or text.",
      "It acts: clicking buttons, typing into fields and choosing options.",
      "And it asserts: it checks that the page shows what a user should see next." ] },
    { kind: "code", chapter: "The page under test", heading: "A small booking page", file: "booking.html", lang: "html", code: page,
      run: { type: "html", html: page, expect: ["Please choose a time slot"] }, outputLabel: "Result", highlight: [[4, 5, 6, 7, 8, 9], [10, 11], [12, 13, 14, 15, 16, 17, 18]], narration: [
      "This is the page we will test. It has a labelled select for the time slot.",
      "A Book button, and a status paragraph that shows messages.",
      "The script shows a confirmation when a slot is chosen, or asks the user to choose one. Testing this by hand every time you change the code would be slow. Playwright can do it in seconds." ] },
    { kind: "code", chapter: "Writing tests", heading: "Two Playwright tests", file: "booking.spec.mjs", lang: "js", code: spec,
      highlight: [[3, 4, 5], [7, 8, 9, 10, 11], [13, 14, 15, 16]], notRunReason: "run in the next scene", narration: [
      "beforeEach opens the booking page before every test, so each test starts fresh.",
      "The first test finds the select by its label and chooses ten o'clock, finds the button by its role and name, clicks it, and expects the status to say booked for ten o'clock. These locators also check that your page is accessible: if the label were missing, the test could not find the field.",
      "The second test clicks Book without choosing a slot, and expects the helpful message. Playwright's expect automatically waits and retries, so you do not need manual delays." ] },
    { kind: "code", chapter: "Run and read results", heading: "Running the tests", file: "Terminal", lang: "bash", code: "$ npx playwright test",
      run: { type: "bash", files: { "booking.html": page, "booking.spec.mjs": spec, "playwright.config.mjs": config, "serve.mjs": serve }, commands: [{ show: "npx playwright test", run: `env -u NO_COLOR node ${new URL("../../node_modules/@playwright/test/cli.js", import.meta.url).pathname} test --config=playwright.config.mjs 2>&1 | sed -E 's/ \\([0-9.]+m?s\\)//; s/\\([0-9.]+m?s\\)//'` }], expect: ["2 passed"] }, outputLabel: "Output · real Playwright run (timings removed)", narration: [
      "We ran the tests with the real Playwright test runner, which started a small web server for the page and launched Chromium.",
      "Both tests passed. If one failed, Playwright would show which step failed, the expected and actual text, and it can save a trace you can replay step by step. We removed the timing numbers so the output stays readable." ] },
    { kind: "compare", chapter: "Good habits", heading: "Playwright habits", left: { label: "Avoid", items: ["CSS selectors like div > div:nth-child(3)", "Fixed waits: waitForTimeout(3000)", "Tests that depend on each other"] },
      right: { label: "Do instead", items: ["getByRole, getByLabel, getByText", "Web-first assertions that auto-wait", "Each test sets up its own state"] }, narration: [
      "Avoid fragile CSS selectors that break when the layout changes, avoid fixed waits that make tests slow and flaky, and avoid tests that depend on each other.",
      "Prefer role, label and text locators, use web-first assertions that wait automatically, and let each test set up its own state." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "Why getByLabel instead of a CSS selector?", text: "It survives layout changes and checks accessibility." },
      { icon: "?", title: "Why no waitForTimeout?", text: "expect() already waits and retries." },
      { icon: "?", title: "What is beforeEach for?", text: "A fresh starting point for every test." } ], narration: [
      "Let's check your understanding. Why find the select with get by label instead of a CSS selector? Because it keeps working when the layout changes, and it also proves the field has a label.",
      "Why avoid fixed waits like wait for timeout? Because Playwright's expect already waits and retries, so fixed waits only make tests slower and less reliable.",
      "And what is before each for? It gives every test the same fresh starting point, so tests never depend on each other." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["End-to-end tests open, find, act and assert", "Locate by role, label and text", "expect() waits and retries automatically", "Read failures, traces and fix the cause"],
      exercise: { title: "Automate your key flow", studio: "Testing Studio", steps: ["Pick your most important user flow", "Write it as a test case with an expected result in Testing Studio", "Automate it with one Playwright test using role and label locators", "Add one failure-path test and record both results"] }, narration: [
      "To recap: end-to-end tests open a page, find elements, act and assert. Use accessible locators and Playwright's auto-waiting assertions, and read failures carefully.",
      "Your exercise: write a test case for your most important flow in Testing Studio, then automate it with Playwright using role and label locators. Add one test for a failure path, and record both results as evidence." ] },
  ],
};
export default lesson;
