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
      - run: npm ci
      - run: npm test`;

const lesson = {
  meta: {
    slug: "stage-10-professional", stage: 10, title: "Professional Software Development",
    description: "Work like a professional team: feature branches, pull requests, code review, continuous integration and documentation.",
    tagline: "Branches, reviews and CI — how real teams ship.",
    objectives: ["Use feature branches and meaningful commits", "Open and review a pull request", "Explain what continuous integration does", "Document your project for other developers"],
    studio: { label: "Git Workspace", href: "/playground/git" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 10: professional software development. Writing code is only part of the job. Professional teams also agree on how they work together.",
      "In this lesson you will use feature branches and meaningful commits, and open and review a pull request.",
      "You will also see what continuous integration does, and how good documentation helps your team and your future self." ] },
    { kind: "diagram", chapter: "Branching", heading: "Feature branch workflow", nodes: [
      { id: "m1", label: "main", x: 0, y: 40, w: 120, h: 56, kind: "dark", step: 0 },
      { id: "f1", label: "feature/\nbooking-form", x: 230, y: 170, w: 200, h: 70, kind: "accent", step: 1 },
      { id: "pr", label: "Pull request\nreview + CI", x: 540, y: 170, w: 210, h: 70, kind: "soft", step: 2 },
      { id: "m2", label: "main\n(merged)", x: 860, y: 30, w: 170, h: 76, kind: "dark", step: 3 } ],
      edges: [ { from: "m1", to: "f1", label: "branch", step: 1 }, { from: "f1", to: "pr", label: "push", step: 2 }, { from: "pr", to: "m2", label: "merge", step: 3 }, { from: "m1", to: "m2", dashed: true, step: 0 } ], narration: [
      "The main branch should always contain working code that could be deployed.",
      "When you start a feature, you create a branch from main, with a clear name like feature slash booking form, and commit your work there.",
      "When the feature is ready, you push the branch and open a pull request. Teammates review the change, and automated checks run.",
      "Only after review and passing checks is the branch merged into main. This keeps main stable while everyone works in parallel." ] },
    { kind: "code", chapter: "Branching", heading: "The workflow with real Git commands", file: "Terminal", lang: "bash", code: `$ git switch -c feature/booking-form
$ git commit -m "Add booking form markup"
$ git commit -m "Validate time slot before submit"
$ git switch main
$ git merge --no-ff feature/booking-form
$ git log --oneline --graph`,
      run: { type: "bash", home: "~/booking-site", commands: [
        { show: null, run: "git init -q -b main && echo '# Booking site' > README.md && git add . && git commit -q -m 'Initial commit'" },
        "git switch -c feature/booking-form",
        { show: null, run: "echo '<form></form>' > form.html && git add form.html" },
        'git commit -m "Add booking form markup"',
        { show: null, run: "echo '<script>/* validate */</script>' >> form.html && git add form.html" },
        'git commit -m "Validate time slot before submit"',
        "git switch main",
        { show: 'git merge --no-ff feature/booking-form -m "Merge feature/booking-form"', run: 'git merge --no-ff feature/booking-form -m "Merge feature/booking-form"' },
        { show: "git log --oneline --graph", run: "git log --graph --format='%h %s'" } ],
        expect: ["Switched to a new branch 'feature/booking-form'", "Merge feature/booking-form", "Validate time slot before submit"] },
      highlight: [[1], [2, 3], [4, 5, 6]], narration: [
      "Here are the real commands. git switch with the c flag creates the feature branch and moves onto it.",
      "We make two small commits. Each message says what changed, in the present tense, so the history reads like a list of steps.",
      "Then we switch back to main and merge. The graph on the right is the real history: the feature branch's two commits joined back into main by a merge commit. On GitHub, the merge happens through a pull request." ] },
    { kind: "bullets", chapter: "Code review", heading: "A helpful pull request and review", items: [
      { icon: "PR", title: "Small and focused", text: "One feature or fix; easy to review in 15 minutes." },
      { icon: "?", title: "Explain why", text: "What changed, why, and how to test it, with screenshots." },
      { icon: "✓", title: "Review the code, not the person", text: "Ask questions; suggest specific improvements." },
      { icon: "!", title: "Check the essentials", text: "Correctness, tests, security, accessibility, naming." } ], narration: [
      "A good pull request is small and focused, so a teammate can review it properly in about fifteen minutes.",
      "Its description explains what changed, why, and how to test it, with screenshots for visual changes.",
      "When you review, comment on the code, not the person. Ask questions and suggest specific improvements.",
      "And check the essentials: does it work, are there tests, is it secure and accessible, and are the names clear?" ] },
    { kind: "code", chapter: "Continuous integration", heading: "Continuous integration with GitHub Actions", file: ".github/workflows/ci.yml", lang: "bash", code: workflow, notRunReason: "runs on GitHub's servers; see the GitHub Actions lesson",
      highlight: [[2, 3, 4, 5], [11, 12, 13, 14], [15, 16]], narration: [
      "Continuous integration means every push is automatically checked. This GitHub Actions workflow runs on every pull request and on every push to main.",
      "It checks out the code and sets up Node.js.",
      "Then it installs dependencies and runs your tests. If any step fails, the pull request shows a red cross, and the team knows not to merge yet. This file runs on GitHub's servers; the GitHub Actions lesson shows the steps running for real." ] },
    { kind: "bullets", chapter: "Documentation", heading: "Documentation people actually use", items: [
      { icon: "R", title: "README", text: "What it is, how to install, run and test it." },
      { icon: "E", title: ".env.example", text: "Every variable name, with no secret values." },
      { icon: "D", title: "Decisions", text: "Short notes on why you chose a tool or design." },
      { icon: "C", title: "Changelog", text: "What changed in each release." } ], narration: [
      "Finally, document your project. A README explains what the project is, and how to install, run and test it. A new teammate should be running it in minutes.",
      "Commit a .env.example file listing every variable name, without secret values.",
      "Record important decisions, like why you chose Supabase, in a few sentences.",
      "And keep a changelog, so everyone knows what changed in each release. Documentation Studio has templates for all of these." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Keep main deployable; work in feature branches", "Small pull requests with clear descriptions", "CI runs your checks on every push", "README, .env.example, decisions and changelog"],
      exercise: { title: "Run a team pull request", studio: "Git Workspace", steps: ["Create a feature branch for one user story", "Make small commits with clear messages", "Open a pull request with a description and screenshots", "Review a teammate's pull request with at least two specific comments"] }, narration: [
      "To recap: keep main deployable, work in feature branches, open small pull requests, let continuous integration check every push, and document your project.",
      "Your exercise: practise the branch and merge commands in Git Workspace, then do it for real with your team. Create a branch for one user story, commit in small steps, open a pull request with a clear description, and review a teammate's pull request with at least two specific comments." ] },
  ],
};
export default lesson;
