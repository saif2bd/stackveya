/**
 * Deployment Assistant (pure, unit-tested). Generates a deployment checklist for the learner's
 * chosen stack and checks pasted environment files for common secret-handling mistakes.
 * Nothing is deployed and nothing is sent anywhere: the scan runs on the text in the browser.
 */
export type Platform = { id: string; label: string; layer: "frontend" | "backend" | "database"; docs: string; steps: string[] };

export const platforms: Platform[] = [
  { id: "vercel", label: "Vercel", layer: "frontend", docs: "https://vercel.com/docs/getting-started-with-vercel", steps: ["Push the frontend to GitHub", "Import the repository in Vercel and pick the framework preset", "Add environment variables in Project → Settings → Environment Variables", "Deploy, then open the *.vercel.app URL"] },
  { id: "netlify", label: "Netlify", layer: "frontend", docs: "https://docs.netlify.com/start/quickstarts/", steps: ["Push to GitHub (or drag a static folder into Netlify Drop)", "Set the build command and publish folder", "Add environment variables in Site configuration", "Deploy and open the *.netlify.app URL"] },
  { id: "github-pages", label: "GitHub Pages", layer: "frontend", docs: "https://docs.github.com/en/pages/getting-started-with-github-pages", steps: ["Put index.html at the repository root (or /docs)", "Settings → Pages → choose the branch", "Wait for the Pages build, then open the github.io URL", "Remember: static files only — no server code or secrets"] },
  { id: "render", label: "Render", layer: "backend", docs: "https://render.com/docs/your-first-deploy", steps: ["Create a Web Service from your GitHub repository", "Set build (npm install) and start (npm start) commands", "Add environment variables (DATABASE_URL, JWT_SECRET…)", "Listen on process.env.PORT", "Note: free instances sleep — the first request can be slow"] },
  { id: "railway", label: "Railway", layer: "backend", docs: "https://docs.railway.com/quick-start", steps: ["Create a project from your GitHub repository", "Add variables in the service's Variables tab", "Generate a public domain", "Check the deploy logs for errors"] },
  { id: "supabase", label: "Supabase", layer: "database", docs: "https://supabase.com/docs/guides/getting-started", steps: ["Create a project and save the database password in a password manager", "Run your migrations (SQL editor or Supabase CLI)", "Turn on Row Level Security for every table with user data", "Use the anon/publishable key in the browser and the service-role key only on the server"] },
  { id: "neon", label: "Neon", layer: "database", docs: "https://neon.com/docs/get-started/signing-up", steps: ["Create a project and database", "Copy the pooled connection string into DATABASE_URL on your backend host", "Run your migrations", "Never put the connection string in frontend code"] },
  { id: "mongodb-atlas", label: "MongoDB Atlas", layer: "database", docs: "https://www.mongodb.com/docs/atlas/getting-started/", steps: ["Create a free cluster and a database user", "Allow network access only from where you need it", "Put the connection string in MONGODB_URI on your backend host", "Never put the connection string in frontend code"] },
];

export const commonChecks = [
  { id: "build", title: "Production build passes locally", detail: "Run npm run build (or your framework's build) with no errors before deploying." },
  { id: "env-example", title: ".env.example lists variable NAMES only", detail: "Commit .env.example without values. Add .env to .gitignore." },
  { id: "secrets", title: "No secrets in the repository or frontend", detail: "Search your code for keys and passwords. Secrets belong in the host's environment settings." },
  { id: "cors", title: "CORS allows only your frontend URL", detail: "On the backend, allow your deployed frontend origin instead of *." },
  { id: "api-url", title: "Frontend uses the deployed API URL", detail: "Replace http://localhost URLs with an environment variable for the API base URL." },
  { id: "https", title: "Site opens over HTTPS on another device", detail: "Open the live URL on your phone, not just your laptop." },
  { id: "smoke", title: "Main user flow works on the live site", detail: "Sign up, sign in and complete the main task on the deployed version." },
  { id: "errors", title: "Logs checked after the first deploy", detail: "Read the host's build and runtime logs; fix warnings before the demo." },
  { id: "readme", title: "README has the live URL and setup steps", detail: "Your lecturer should be able to open and run the project from the README." },
] as const;

export type Finding = { line: number; name: string; severity: "danger" | "warning" | "info"; message: string };

const SECRET_NAME = /(SECRET|PASSWORD|PASSWD|PRIVATE|SERVICE_ROLE|TOKEN|API_KEY|ACCESS_KEY|CLIENT_SECRET|DATABASE_URL|MONGODB_URI|CONNECTION_STRING|JWT)/i;
const PUBLIC_PREFIX = /^(NEXT_PUBLIC_|VITE_|REACT_APP_|PUBLIC_|EXPO_PUBLIC_|NUXT_PUBLIC_)/;
const SAFE_PUBLIC = /(ANON_KEY|PUBLISHABLE_KEY|_URL$|SITE_URL|API_URL|APP_URL|BASE_URL)$/;
const VALUE_PATTERNS: { re: RegExp; what: string }[] = [
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, what: "a private key" },
  { re: /\bsk-[A-Za-z0-9_-]{16,}/, what: "what looks like an OpenAI-style secret key" },
  { re: /\bsk_live_[A-Za-z0-9]{10,}/, what: "a live Stripe secret key" },
  { re: /\bAKIA[0-9A-Z]{16}\b/, what: "an AWS access key" },
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}/, what: "a GitHub token" },
  { re: /\bAIza[0-9A-Za-z_-]{30,}/, what: "a Google API key" },
  { re: /\b(postgres(ql)?|mysql|mongodb(\+srv)?):\/\/[^:\s]+:[^@\s]+@/, what: "a database URL with a password" },
];

/** Reads KEY=value lines (like .env). Values are inspected only to recognise patterns; they are never stored. */
export function scanEnv(text: string): Finding[] {
  const findings: Finding[] = [];
  const seen = new Map<string, number>();
  text.split(/\r?\n/).slice(0, 500).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) { findings.push({ line: i + 1, name: "", severity: "info", message: "Not a KEY=value line." }); return; }
    const [, name, valueRaw] = m;
    const value = valueRaw.replace(/^["']|["']$/g, "");
    if (seen.has(name)) findings.push({ line: i + 1, name, severity: "warning", message: `Defined twice (also line ${seen.get(name)}). The last one wins.` });
    seen.set(name, i + 1);
    const isPublic = PUBLIC_PREFIX.test(name);
    if (isPublic && SECRET_NAME.test(name) && !SAFE_PUBLIC.test(name)) findings.push({ line: i + 1, name, severity: "danger", message: `${name.match(PUBLIC_PREFIX)![1]} variables are copied into the browser bundle, so anyone can read this secret. Remove the prefix and use it only on the server.` });
    if (/SERVICE_ROLE/i.test(name) && isPublic) { /* covered above */ }
    for (const p of VALUE_PATTERNS) if (p.re.test(value)) {
      findings.push({ line: i + 1, name, severity: isPublic ? "danger" : "warning", message: isPublic ? `Contains ${p.what} in a browser-visible variable. Rotate (replace) this secret now.` : `Contains ${p.what}. Fine in your host's environment settings, but this file must never be committed — use .env.example with names only.` });
      break;
    }
    if (!value) findings.push({ line: i + 1, name, severity: "info", message: "Empty value — fine in .env.example, but the deployed app needs a real value in the host's settings." });
    if (/localhost|127\.0\.0\.1/.test(value)) findings.push({ line: i + 1, name, severity: "warning", message: "Points to localhost — your deployed app cannot reach your laptop. Use the deployed URL in production." });
  });
  return findings;
}

/** .env.example text with names only (values removed). */
export function toEnvExample(text: string): string {
  return text.split(/\r?\n/).map(raw => {
    const m = /^(\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=).*$/.exec(raw);
    return m ? m[1] : raw;
  }).join("\n");
}
