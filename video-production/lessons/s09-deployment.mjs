const preflight = `// scripts/preflight.mjs — run before every deployment
const required = ["DATABASE_URL", "SESSION_SECRET"];
const missing = required.filter(name => !process.env[name]);

if (missing.length) {
  console.error("Missing environment variables:", missing.join(", "));
  process.exit(1);
}
if (process.env.SESSION_SECRET.length < 32) {
  console.error("SESSION_SECRET must be at least 32 characters");
  process.exit(1);
}
console.log("Preflight passed: all required variables are set");`;

const lesson = {
  meta: {
    slug: "stage-09-deployment", stage: 9, title: "Deployment & Hosting",
    description: "Take your project from localhost to a public URL: build steps, hosting choices, environment variables, health checks and rollbacks.",
    tagline: "From localhost to a live, trustworthy URL.",
    objectives: ["Describe what happens during a deployment", "Choose hosting for a frontend, a backend and a database", "Configure environment variables safely", "Check a deployment and roll back if needed"],
    studio: { label: "Deployment Assistant", href: "/playground/deploy" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 9: deployment and hosting. Deployment turns the project on your laptop into a website anyone can open.",
      "In this lesson you will learn what happens during a deployment, and how to choose hosting for each part of your stack.",
      "You will also configure environment variables safely, check a deployment, and roll back when something goes wrong." ] },
    { kind: "steps", chapter: "The pipeline", heading: "What happens when you deploy", items: [
      { title: "Push", text: "Your commit reaches GitHub." },
      { title: "Install", text: "The host runs npm ci for exact versions." },
      { title: "Build", text: "npm run build creates optimised files." },
      { title: "Release", text: "The new version starts serving traffic." },
      { title: "Verify", text: "Health check and a quick smoke test." } ], narration: [
      "Most modern hosts deploy from Git. You push a commit to GitHub, and the host is notified.",
      "The host installs dependencies with npm ci, which uses the exact versions in your lock file.",
      "Then it runs your build command, which turns your source into optimised files.",
      "If the build succeeds, the new version is released and starts serving visitors.",
      "Finally, you verify it: a health check, and a quick manual test of the most important features." ] },
    { kind: "diagram", chapter: "Choosing hosting", heading: "Each part of the stack has a home", nodes: [
      { id: "f", label: "Frontend / Next.js\nVercel · Netlify", x: 0, y: 120, w: 260, h: 90, kind: "dark", step: 0 },
      { id: "b", label: "Backend / Express\nRender · Railway", x: 420, y: 120, w: 260, h: 90, kind: "accent", step: 1 },
      { id: "d", label: "Database\nSupabase · Neon", x: 840, y: 110, w: 250, h: 110, kind: "db", step: 2 } ],
      edges: [ { from: "f", to: "b", label: "HTTPS", step: 1 }, { from: "b", to: "d", label: "connection string", step: 2 } ], narration: [
      "Different parts of your stack often live on different services. Frontends and Next.js apps fit platforms like Vercel or Netlify.",
      "A separate Express backend needs a host that runs a long-lived Node.js server, such as Render or Railway.",
      "And your database lives on a managed service such as Supabase or Neon. Free plans have limits, such as projects that pause when idle, so check each provider's current pricing page before you choose." ] },
    { kind: "code", chapter: "Environment variables", heading: "Fail fast when configuration is missing", file: "scripts/preflight.mjs", lang: "js", code: preflight,
      run: { type: "bash", files: { "preflight.mjs": preflight }, commands: [
        { show: "node scripts/preflight.mjs", run: "env -u DATABASE_URL -u SESSION_SECRET node preflight.mjs" },
        { show: "DATABASE_URL=… SESSION_SECRET=short node scripts/preflight.mjs", run: "DATABASE_URL=postgres://example SESSION_SECRET=short node preflight.mjs" },
        { show: "DATABASE_URL=… SESSION_SECRET=<32+ random chars> node scripts/preflight.mjs", run: "DATABASE_URL=postgres://example SESSION_SECRET=$(printf 'x%.0s' $(seq 1 40)) node preflight.mjs" } ],
        expect: ["Missing environment variables: DATABASE_URL, SESSION_SECRET", "at least 32 characters", "Preflight passed"] },
      highlight: [[2, 3, 4, 5, 6, 7, 8], [9, 10, 11, 12], [13]], narration: [
      "A very common deployment failure is a missing environment variable. This small preflight script checks that the required variables exist, and stops the deployment if any are missing.",
      "It also checks that the session secret is long enough to be secure.",
      "We ran it three times. With nothing set, it lists both missing names. With a short secret, it refuses. With proper values, it passes. Add a script like this to your build step." ] },
    { kind: "compare", chapter: "Environment variables", heading: "Where secrets belong", left: { label: "Never", items: ["Hard-coded in source files", "Committed in .env", "Sent to the browser bundle", "Pasted into chat or screenshots"] },
      right: { label: "Always", items: ["Set in the host's environment settings", "Different values for preview and production", "Server-only unless truly public", "Rotated if they ever leak"] }, narration: [
      "Secrets need special care. Never hard-code them, never commit your .env file, never include them in code that runs in the browser, and never paste them into a chat or a screenshot.",
      "Instead, set them in your host's environment settings, use separate values for preview and production, keep them server-only, and rotate a secret immediately if it ever leaks." ] },
    { kind: "bullets", chapter: "After you deploy", heading: "Verify, monitor, roll back", items: [
      { icon: "♥", title: "Health check", text: "A /health route that returns 200 when the app and database are reachable." },
      { icon: "✓", title: "Smoke test", text: "Sign in, load the main page, complete one key action." },
      { icon: "!", title: "Logs and errors", text: "Read the host's logs after every release." },
      { icon: "↺", title: "Rollback", text: "Redeploy the last good version if the new one breaks." } ], narration: [
      "After deploying, verify. A health route lets the host and you check that the app and its database are reachable.",
      "Then do a smoke test: sign in, load the main page, and complete one key action, like making a booking.",
      "Read the logs after every release. Errors often appear there before users report them.",
      "And know how to roll back. Hosts that deploy from Git keep previous versions, so you can return to the last working one in minutes." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Deploy = push, install, build, release, verify", "Pick hosting per part: frontend, backend, database", "Secrets live in the host's settings, never in Git", "Health checks, smoke tests and rollbacks keep users safe"],
      exercise: { title: "Plan your deployment", studio: "Deployment Assistant", steps: ["Choose hosts for your frontend, backend and database", "List every environment variable in .env.example", "Add a preflight check to your build", "Deploy a preview and record your smoke-test results"] }, narration: [
      "To recap: a deployment is push, install, build, release and verify. Choose hosting for each part of your stack, keep secrets in your host's settings, and always be ready to roll back.",
      "Your exercise: use Deployment Assistant to plan your deployment. Choose your hosts, list your environment variables, add a preflight check, then deploy a preview and record your smoke-test results as evidence." ] },
  ],
};
export default lesson;
