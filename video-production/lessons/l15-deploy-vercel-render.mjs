const health = `import { createServer } from "node:http";

const startedAt = new Date().toISOString();
createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ status: "ok", startedAt }));
  }
  res.writeHead(404).end();
}).listen(process.env.PORT ?? __PORT__); // hosts like Render set PORT`;
const render = `services:
  - type: web
    name: booking-api
    runtime: node
    buildCommand: npm ci
    startCommand: node server.mjs
    healthCheckPath: /health
    envVars:
      - key: DATABASE_URL
        sync: false   # set the value in the dashboard, never in Git`;

const lesson = {
  meta: {
    slug: "deploy-vercel-render", stage: 9, title: "Deploying with Vercel and Render",
    description: "Deploy a frontend to Vercel and a Node.js backend to Render: connecting GitHub, build and start commands, environment variables, health checks and preview deployments.",
    tagline: "Frontend on Vercel, API on Render, secrets in neither repo.",
    objectives: ["Decide what to deploy where", "Deploy a frontend from GitHub to Vercel", "Deploy a Node.js web service to Render with a health check", "Connect them with environment variables and test the result"],
    studio: { label: "Deployment Assistant", href: "/playground/deploy" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will deploy a two-part project: a frontend on Vercel and a Node.js backend on Render.",
      "You will connect each platform to GitHub, and set build and start commands.",
      "Then you will add a health check, connect the two parts with environment variables, and test the live result. Platform screens change often, so we focus on the concepts and point you to each platform's documentation for the exact buttons." ] },
    { kind: "diagram", chapter: "What goes where", heading: "A two-part deployment", nodes: [
      { id: "g", label: "GitHub\nmain + pull requests", x: 420, y: 0, w: 260, h: 80, kind: "dark", step: 0 },
      { id: "v", label: "Vercel\nfrontend · preview URLs", x: 60, y: 190, w: 280, h: 90, kind: "accent", step: 1 },
      { id: "r", label: "Render\nNode.js web service", x: 760, y: 190, w: 280, h: 90, kind: "accent", step: 2 },
      { id: "d", label: "Database\nSupabase / Postgres", x: 760, y: 340, w: 280, h: 90, kind: "db", step: 2 } ],
      edges: [ { from: "g", to: "v", label: "deploy", step: 1 }, { from: "g", to: "r", label: "deploy", step: 2 }, { from: "v", to: "r", label: "API_URL", step: 3 }, { from: "r", to: "d", label: "DATABASE_URL", step: 2 } ], narration: [
      "Both platforms deploy from your GitHub repository, so a push to main can update the live site.",
      "Vercel builds and hosts the frontend. It also creates a preview URL for pull requests, which is great for review.",
      "Render runs your Node.js backend as a web service, a server that keeps running and listens on a port. The backend connects to the database with a connection string.",
      "Finally, the frontend needs to know the backend's address. We give it an API URL variable, so nothing is hard-coded." ] },
    { kind: "steps", chapter: "Frontend on Vercel", heading: "Deploying the frontend to Vercel", items: [
      { title: "Import the repo", text: "Sign in with GitHub and import your repository." },
      { title: "Check settings", text: "Framework preset, root folder, build command." },
      { title: "Add variables", text: "For example API_URL for the backend address." },
      { title: "Deploy and test", text: "Open the URL; check pages and console errors." } ], narration: [
      "On Vercel, you import your GitHub repository. Vercel detects common frameworks like Next.js and suggests settings.",
      "Check the framework preset, the root folder if your frontend is in a subfolder, and the build command.",
      "Add environment variables such as the backend URL. Remember that variables exposed to the browser are public; keep secrets on the server.",
      "Deploy, then open the URL and test the main pages, watching the browser console for errors." ] },
    { kind: "code", chapter: "Backend on Render", heading: "A health route for the backend", file: "server.mjs", lang: "js", code: health.replace("__PORT__", "3000"),
      run: { type: "http", server: health, requests: [{ path: "/health" }], expect: ["200 OK", "\"status\":\"ok\""] }, highlight: [[5, 6, 7, 8], [10]], narration: [
      "Your backend should have a health route. It returns 200 and a small JSON body when the service is running. Render can call it to decide whether a new deployment is healthy before switching traffic to it.",
      "Also notice the last line: the server listens on the PORT environment variable, because the host decides the port. The output on the right is a real request to this server." ] },
    { kind: "code", chapter: "Backend on Render", heading: "Render settings as a blueprint file", file: "render.yaml", lang: "bash", code: render, notRunReason: "applied by Render; check field names in Render's Blueprint docs",
      highlight: [[2, 3, 4], [5, 6, 7], [8, 9, 10]], narration: [
      "You can enter settings in Render's dashboard, or describe them in a render dot yaml blueprint file, kept in your repository. This declares a Node.js web service.",
      "The build command installs dependencies, the start command runs the server, and the health check path points to our health route.",
      "The database URL is declared, but its value is set in the dashboard, never committed. This file is read by Render, so we could not run it here; always check field names against Render's current blueprint documentation." ] },
    { kind: "bullets", chapter: "Connect and verify", heading: "Connect the parts and verify", items: [
      { icon: "1", title: "CORS", text: "Allow only your frontend's origin to call the API from the browser." },
      { icon: "2", title: "Cold starts", text: "Free services may sleep when idle; the first request can be slow." },
      { icon: "3", title: "Smoke test", text: "Health route, sign-in, one key action, on the live URLs." },
      { icon: "4", title: "Roll back", text: "Both platforms can redeploy a previous version." } ], narration: [
      "When the frontend calls the backend from the browser, the backend must allow it with CORS. Allow only your frontend's address, not every website.",
      "On free plans, services may go to sleep when idle, so the first request after a pause can be slow. Check each platform's current plan details.",
      "Smoke test the live URLs: the health route, sign-in, and one key action.",
      "And if something breaks, both platforms let you redeploy a previous working version." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Frontend → Vercel; long-running API → Render", "Both deploy from GitHub; previews help review", "Health route + PORT from the environment", "Secrets in dashboards; CORS limited to your frontend"],
      exercise: { title: "Deploy your project", studio: "Deployment Assistant", steps: ["Plan which part goes where in Deployment Assistant", "Add a /health route and read PORT from the environment", "Deploy the backend, then the frontend with API_URL", "Smoke test both live URLs and record the results"] }, narration: [
      "To recap: deploy the frontend to Vercel and a long-running API to Render, both from GitHub. Add a health route, read the port from the environment, keep secrets in the dashboards, and limit CORS to your frontend.",
      "Your exercise: plan your deployment in Deployment Assistant, add a health route, deploy the backend and then the frontend, and record your smoke-test results." ] },
  ],
};
export default lesson;
