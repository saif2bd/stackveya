const server = `// server/gemini.mjs — runs on the server, never in the browser
export function buildGeminiRequest(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL; // copy a current model name from the docs
  if (!key || !model) {
    throw new Error("Set GEMINI_API_KEY and GEMINI_MODEL in the server environment");
  }
  return {
    url: \`https://generativelanguage.googleapis.com/v1beta/models/\${model}:generateContent\`,
    headers: { "Content-Type": "application/json", "x-goog-api-key": "(hidden)" },
    body: { contents: [{ parts: [{ text: prompt }] }] },
  };
}

try {
  buildGeminiRequest("Suggest three names for a study-room booking site");
} catch (e) {
  console.log("Without keys:", e.message);
}
process.env.GEMINI_API_KEY = "test-key-not-real";
process.env.GEMINI_MODEL = "example-model";
console.log(JSON.stringify(buildGeminiRequest("Suggest three names"), null, 2));`;

const lesson = {
  meta: {
    slug: "google-ai-studio-intro", stage: 2, title: "Introduction to Google AI Studio",
    description: "What Google AI Studio is, how to experiment with prompts and settings, and how to move from the browser to a safe server-side API call.",
    tagline: "Experiment in the browser, ship safely from the server.",
    objectives: ["Describe what Google AI Studio is for", "Experiment with prompts, system instructions and settings", "Keep API keys secret and server-side", "Prepare a server-side request to the Gemini API"],
    studio: { label: "Prompt Studio", href: "/playground/prompts" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will meet Google AI Studio, Google's browser-based tool for experimenting with its Gemini models.",
      "You will learn how to try prompts, system instructions and settings, and why API keys must stay secret.",
      "Finally, you will see how a server prepares a request to the Gemini API, so your website can use what you prototyped." ] },
    { kind: "diagram", chapter: "What it is", heading: "From experiment to application", nodes: [
      { id: "s", label: "AI Studio\nbrowser playground", x: 0, y: 110, w: 250, h: 90, kind: "soft", step: 0 },
      { id: "k", label: "API key\nstored as a secret", x: 380, y: 110, w: 230, h: 90, kind: "accent", step: 1 },
      { id: "b", label: "Your server\nbuilds the request", x: 740, y: 30, w: 240, h: 90, kind: "dark", step: 2 },
      { id: "g", label: "Gemini API", x: 740, y: 200, w: 240, h: 80, kind: "db", step: 2 } ],
      edges: [ { from: "s", to: "k", label: "create", step: 1 }, { from: "k", to: "b", label: "env var", step: 2 }, { from: "b", to: "g", label: "HTTPS", step: 2 } ], narration: [
      "AI Studio is a place to experiment. You can try prompts, compare answers and adjust settings before writing any application code.",
      "When you are ready to use a model in your own project, you create an API key. That key identifies your project and may be linked to usage limits or billing, so treat it like a password.",
      "Your application then calls the Gemini API from your server, which reads the key from an environment variable. The browser never sees the key." ] },
    { kind: "bullets", chapter: "Experimenting", heading: "What to experiment with", items: [
      { icon: "P", title: "The prompt", text: "Try the techniques from Stage 2: context, task, format." },
      { icon: "S", title: "System instructions", text: "Standing rules, such as: always answer for beginners." },
      { icon: "T", title: "Temperature", text: "Lower for consistent answers; higher for more variety." },
      { icon: "M", title: "Model choice", text: "Models differ in speed, cost and capability — check the docs." } ], narration: [
      "In the playground, start with the prompt itself, using the techniques you already know.",
      "System instructions are standing rules that apply to the whole conversation, for example, always explain for beginners.",
      "Temperature controls variety. Lower values give more consistent answers, which is usually what you want inside an application.",
      "And models differ in speed, cost and capability. Model names change over time, so always copy current names from Google's official documentation." ] },
    { kind: "compare", chapter: "Keys and safety", heading: "API keys: where they belong", left: { label: "Never", items: ["In React or any browser code", "In a public GitHub repository", "In a variable starting with NEXT_PUBLIC_", "In screenshots or chat messages"] },
      right: { label: "Always", items: ["In the server's environment variables", "Listed by name only in .env.example", "Restricted and rotated if exposed", "Used behind your own API route"] }, narration: [
      "Anything in browser code can be read by anyone who opens developer tools. So an API key must never be in React code, in a public repository, or in a variable that your framework sends to the browser, such as one starting with NEXT_PUBLIC in Next.js.",
      "Keep it in the server environment, list only its name in .env.example, and call the model through your own API route. If a key is ever exposed, delete it and create a new one." ] },
    { kind: "code", chapter: "Server-side request", heading: "Preparing a Gemini request on the server", file: "server/gemini.mjs", lang: "js", code: server,
      run: { type: "node", expect: ["Without keys: Set GEMINI_API_KEY and GEMINI_MODEL", "generateContent", "\"(hidden)\""] }, highlight: [[2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12], [15, 16, 17, 18, 19, 20, 21, 22]], narration: [
      "This server-side function reads the key and the model name from environment variables, and refuses to continue if either is missing.",
      "It builds the request: the generateContent endpoint for the chosen model, the key in a request header, and the prompt in the body. Check the endpoint against the current Gemini API documentation before you use it.",
      "We ran it twice. Without variables, it fails with a clear message. With test values, it prints the request it would send. We did not send it, because this recording has no real key and no network, so you are not seeing an invented AI answer." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "Where should a Gemini API key be stored?", text: "In the server's environment variables — never in React code." },
      { icon: "?", title: "Why copy model names from the docs?", text: "Model names change; an old name stops working." },
      { icon: "?", title: "Which temperature suits an app feature?", text: "Usually a lower one, for consistent answers." } ], narration: [
      "Let's check your understanding. First question: where should a Gemini API key be stored? Answer: only in the server's environment variables. Anything in browser code can be read by anyone.",
      "Second: why should you copy model names from the official documentation? Because model names change over time, and an old name can simply stop working.",
      "Third: which temperature suits a feature inside your app? Usually a lower one, because users expect consistent answers to the same question." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["AI Studio is for experimenting with prompts and settings", "Copy current model names from the official docs", "API keys live only in server environment variables", "Your server calls the API; the browser calls your server"],
      exercise: { title: "Prototype, then plan the integration", studio: "Prompt Studio", steps: ["Prototype one feature prompt in AI Studio with a system instruction", "Record the settings that gave the best results", "Draw the request flow: browser → your API → Gemini", "Add GEMINI_API_KEY and GEMINI_MODEL to .env.example (names only)"] }, narration: [
      "To recap: use AI Studio to experiment, keep model names current from the official docs, store keys only on the server, and let your own API route call the model.",
      "Your exercise: prototype one feature prompt in AI Studio, record the best settings, draw the request flow for your app, and add the variable names to your .env.example file." ] },
  ],
};
export default lesson;
