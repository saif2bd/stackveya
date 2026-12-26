const workflow = `name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test`;
const sum = `export const total = prices => prices.reduce((a, b) => a + b, 0);`;
const test = `import { test } from "node:test";
import assert from "node:assert/strict";
import { total } from "../src/total.mjs";

test("adds prices", () => assert.equal(total([5, 10]), 15));
test("empty cart is 0", () => assert.equal(total([]), 0));`;
const pkg = JSON.stringify({ name: "booking-site", version: "1.0.0", type: "module", scripts: { lint: "node --check src/total.mjs && echo lint ok", test: "node --test" } }, null, 2);

const lesson = {
  meta: {
    slug: "github-actions-intro", stage: 10, title: "Introduction to GitHub Actions",
    description: "Automate checks with GitHub Actions: workflows, triggers, jobs and steps, running your lint and tests on every pull request.",
    tagline: "Every push checked automatically.",
    objectives: ["Explain workflows, triggers, jobs and steps", "Write a CI workflow for a Node.js project", "Run the same steps locally before pushing", "Read a failing check and fix it"],
    studio: { label: "Git Workspace", href: "/playground/git" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn GitHub Actions, GitHub's built-in automation. You will use it for continuous integration: checking every change automatically.",
      "You will learn the parts of a workflow, and write one for a Node.js project.",
      "You will also run the same steps on your computer before pushing, and learn how to read and fix a failing check." ] },
    { kind: "diagram", chapter: "Concepts", heading: "Workflow → jobs → steps", nodes: [
      { id: "e", label: "Event\npush · pull_request", x: 0, y: 130, w: 230, h: 80, kind: "soft", step: 0 },
      { id: "w", label: "Workflow\n.github/workflows/ci.yml", x: 320, y: 130, w: 280, h: 80, kind: "dark", step: 0 },
      { id: "j", label: "Job: test\nruns-on: ubuntu-latest", x: 690, y: 130, w: 260, h: 80, kind: "accent", step: 1 },
      { id: "s", label: "Steps\ncheckout → setup → ci → lint → test", x: 600, y: 280, w: 440, h: 80, kind: "soft", step: 2 } ],
      edges: [ { from: "e", to: "w", label: "triggers", step: 0 }, { from: "w", to: "j", step: 1 }, { from: "j", to: "s", step: 2 } ], narration: [
      "A workflow is a YAML file in the dot github slash workflows folder. Events, such as a push or a pull request, trigger it.",
      "A workflow contains one or more jobs. Each job runs on a fresh virtual machine provided by GitHub, here the latest Ubuntu.",
      "A job is a list of steps that run in order. If any step fails, the job fails, and GitHub shows a red cross on the commit or pull request." ] },
    { kind: "code", chapter: "Write the workflow", heading: "A CI workflow for Node.js", file: ".github/workflows/ci.yml", lang: "bash", code: workflow, notRunReason: "runs on GitHub's servers; its steps are run locally in the next scene",
      highlight: [[3, 4, 5, 6], [8, 9, 10], [12, 13, 14, 15, 16], [17, 18, 19]], narration: [
      "The on section lists the triggers: every pull request, and every push to main.",
      "We define one job called test that runs on Ubuntu.",
      "The first steps use ready-made actions. Checkout downloads your code, and setup node installs Node.js version 22 and caches npm downloads to make runs faster.",
      "Then three commands: npm ci installs exact dependency versions, followed by lint and tests. Pin action versions, like v4, so updates do not surprise you." ] },
    { kind: "code", chapter: "Run it locally first", heading: "The same steps on your machine", file: "Terminal", lang: "bash", code: `$ npm ci
$ npm run lint
$ npm test`,
      run: { type: "bash", home: "~/booking-site", files: { "package.json": pkg, "src/total.mjs": sum, "tests/total.test.mjs": test }, commands: [{ show: "npm ci", run: "npm install --offline --no-audit --no-fund --package-lock-only >/dev/null 2>&1; npm ci --offline --no-audit --no-fund" }, { show: "npm run lint", run: "npm run lint --silent" }, { show: "npm test", run: "npm test --silent 2>&1 | grep -E '^(# (tests|pass|fail)|ok|not ok)'" }], expect: ["lint ok", "# pass 2", "# fail 0"] },
      outputLabel: "Output · actually executed", narration: [
      "Before you push, run the same steps yourself. That way, the CI check confirms what you already know instead of surprising you.",
      "Here we ran them on a tiny project with a total function and two tests. Dependencies installed, lint passed and both tests passed. The real output is on the right." ] },
    { kind: "code", chapter: "Reading failures", heading: "When a check fails", file: "Terminal (after a bug)", lang: "bash", code: `# src/total.mjs now starts from 1 by mistake:
export const total = prices => prices.reduce((a, b) => a + b, 1);
$ npm test`,
      run: { type: "bash", home: "~/booking-site", files: { "package.json": pkg, "src/total.mjs": sum.replace(", 0);", ", 1);"), "tests/total.test.mjs": test }, commands: [{ show: "npm test", run: "npm test --silent 2>&1 | grep -E '^(# (pass|fail)|not ok|ok)|expected|actual' | head -12" }], expect: ["not ok", "# fail 2"] },
      outputLabel: "Output · actually executed (failing)", narration: [
      "Now imagine someone changes the starting value of the total to one by mistake. We ran the tests again, and both fail. The output shows which tests failed, with the expected and actual values.",
      "On GitHub, you would see the same output in the failed step's log. Read the first failure, reproduce it locally, fix the code, and push again. Never merge with a red check." ] },
    { kind: "bullets", chapter: "Good habits", heading: "GitHub Actions habits", items: [
      { icon: "1", title: "Fast and focused", text: "Lint and unit tests on every pull request." },
      { icon: "2", title: "Secrets in repository settings", text: "Use ${{ secrets.NAME }}; never print them in logs." },
      { icon: "3", title: "Required checks", text: "Protect main so pull requests need a green check." },
      { icon: "4", title: "Least privilege", text: "Give workflows only the permissions they need." } ], narration: [
      "Keep CI fast and focused, so you get feedback in minutes.",
      "If a workflow needs a secret, store it in the repository's secret settings and reference it by name. Never echo it in a log.",
      "Protect your main branch so pull requests cannot be merged until the check is green.",
      "And give workflows only the permissions they need." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "Which event runs the workflow?", text: "Every pull request, and pushes to main." },
      { icon: "?", title: "Why npm ci instead of npm install?", text: "Exact versions from the lock file." },
      { icon: "?", title: "The check is red. Merge anyway?", text: "No — read the first failure and fix it." } ], narration: [
      "Let's check your understanding. When does our workflow run? On every pull request, and on every push to the main branch.",
      "Why does it use npm ci instead of npm install? Because npm ci installs the exact versions from the lock file, so the check tests the same code everyone else runs.",
      "And if the check is red, should you merge anyway? No. Open the log, read the first failure, reproduce it on your computer, fix it, and push again." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Events trigger workflows; workflows run jobs; jobs run steps", "npm ci → lint → test on every pull request", "Run the same steps locally before pushing", "Read the first failure, fix, push again"],
      exercise: { title: "Add CI to your project", studio: "Git Workspace", steps: ["Add lint and test scripts to package.json", "Create .github/workflows/ci.yml with checkout, setup-node, ci, lint, test", "Open a pull request and watch the check run", "Break a test on purpose, read the failure, then fix it"] }, narration: [
      "To recap: events trigger workflows, workflows run jobs, and jobs run steps. Run npm ci, lint and tests on every pull request, run them locally first, and fix failures before merging.",
      "Your exercise: add lint and test scripts to your project, create the CI workflow, open a pull request and watch it run. Then break a test on purpose, read the failure, and fix it." ] },
  ],
};
export default lesson;
