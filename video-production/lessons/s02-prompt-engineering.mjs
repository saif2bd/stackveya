const builder = `function buildPrompt({ role, context, task, constraints, format }) {
  return [
    \`You are \${role}.\`,
    \`Context: \${context}\`,
    \`Task: \${task}\`,
    "Constraints:",
    ...constraints.map(c => \`- \${c}\`),
    \`Output format: \${format}\`,
  ].join("\\n");
}

const prompt = buildPrompt({
  role: "a senior web developer mentoring a 2nd-year student",
  context: "Our study-room booking site uses React and Supabase.",
  task: "Suggest five user stories for the librarian role.",
  constraints: ["Use the format: As a..., I want..., so that...", "No features that need payment"],
  format: "a numbered list",
});
console.log(prompt);
console.log(\`\\n(\${prompt.split(/\\s+/).length} words)\`);`;

const lesson = {
  meta: {
    slug: "stage-02-prompt-engineering", stage: 2, title: "Prompt Engineering for Developers",
    description: "Write clear prompts for AI assistants, give them context and constraints, and verify every answer before you use it.",
    tagline: "Clear prompts in, checked answers out.",
    objectives: ["Describe how an AI assistant uses your prompt", "Structure prompts with role, context, task, constraints and format", "Improve a weak prompt by iterating", "Verify and responsibly use AI-generated work"],
    studio: { label: "Prompt Studio", href: "/playground/prompts" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 2: prompt engineering. AI assistants can help you plan, write code and debug, but only if you ask clearly, and only if you check the result.",
      "In this lesson you will learn how an assistant uses your prompt, and a five-part structure for writing good prompts.",
      "You will also practise improving a weak prompt, and learn how to verify and responsibly use what the AI gives you." ] },
    { kind: "diagram", chapter: "How assistants respond", heading: "The assistant only knows what you send", nodes: [
      { id: "y", label: "You", x: 40, y: 120, w: 120, h: 70, kind: "actor", step: 0 },
      { id: "p", label: "Prompt\nrole · context · task", x: 260, y: 110, w: 230, h: 90, kind: "dark", step: 0 },
      { id: "m", label: "Language model\npredicts likely text", x: 600, y: 110, w: 240, h: 90, kind: "accent", step: 1 },
      { id: "a", label: "Answer\nneeds checking", x: 950, y: 110, w: 200, h: 90, kind: "soft", step: 2 } ],
      edges: [ { from: "y", to: "p", step: 0 }, { from: "p", to: "m", step: 1 }, { from: "m", to: "a", step: 2 } ], narration: [
      "When you chat with an AI assistant, everything it knows about your project comes from your prompt and the conversation so far.",
      "A language model generates text that is likely to fit your request. It is very capable, but it does not check facts the way a compiler checks code.",
      "That means its answer can sound confident and still be wrong, or out of date. The answer is a draft that you must review." ] },
    { kind: "bullets", chapter: "A prompt structure", heading: "Five parts of a strong prompt", items: [
      { icon: "R", title: "Role", text: "Who should the assistant act as?" },
      { icon: "C", title: "Context", text: "Project, stack, audience, what you already have." },
      { icon: "T", title: "Task", text: "One clear, specific request." },
      { icon: "L", title: "Limits (constraints)", text: "Rules: length, tools, things to avoid." },
      { icon: "F", title: "Format", text: "Table, list, code block, JSON…" } ], narration: [
      "A reliable structure has five parts. The role tells the assistant what kind of expert to act as.",
      "The context describes your project: the technologies you use, who the users are, and what already exists.",
      "The task is one clear, specific request. Asking for many unrelated things at once usually gives shallow answers.",
      "Constraints set the rules, such as a word limit, the libraries you are allowed to use, or things to avoid.",
      "And the format says how you want the answer laid out, for example a table or a code block." ] },
    { kind: "compare", chapter: "Iterating", heading: "Improving a weak prompt", left: { label: "Weak", items: ["Make me a login page"] },
      right: { label: "Improved", items: ["You are a React mentor.", "Our app uses React, Tailwind and Supabase Auth.", "Write a login form component with email and password.", "Show errors next to fields; no extra libraries.", "Return one code block, then three bullet points explaining it."] }, narration: [
      "Here is a weak prompt: make me a login page. The assistant must guess your framework, your styling and how authentication works.",
      "The improved version gives a role, the real stack, one clear task, constraints about errors and libraries, and the format of the answer. You will get something much closer to what you need, and much easier to check." ] },
    { kind: "code", chapter: "A reusable template", heading: "A prompt template you can reuse", file: "prompt.mjs", lang: "js", code: builder,
      run: { type: "node", expect: ["You are a senior web developer", "Output format: a numbered list"] }, highlight: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [12, 13, 14, 15, 16, 17, 18], [19, 20]], narration: [
      "Once a structure works, make it reusable. This small function takes the five parts and joins them into one prompt.",
      "Here we fill it in for our booking site: a mentor role, our real stack, a task about librarian user stories, two constraints and a list format.",
      "The output on the right is the exact prompt produced when this file was run. Notice that we are not showing an AI answer here: the point is that the prompt itself is now clear, complete and repeatable." ] },
    { kind: "steps", chapter: "Verify the answer", heading: "Never paste without checking", items: [
      { title: "Read it", text: "Do you understand every line?" },
      { title: "Run it", text: "Execute code and tests yourself." },
      { title: "Check sources", text: "Compare APIs with official docs." },
      { title: "Check safety", text: "No secrets, no unsafe shortcuts." } ], narration: [
      "Before you use any AI answer, read it. If you cannot explain a line, you are not ready to submit it.",
      "Run the code and your tests yourself. Do not trust a claim that something works until you have seen it work.",
      "Check library functions and settings against the official documentation, because models can invent options or use old versions.",
      "And check safety: never paste API keys or private data into a prompt, and never accept code that disables security checks." ] },
    { kind: "bullets", chapter: "Responsible use", heading: "Using AI responsibly in your PBL project", items: [
      { icon: "✓", title: "Follow your course rules", text: "Your lecturer decides what AI use is allowed." },
      { icon: "✓", title: "Disclose AI help", text: "Say which parts were AI-assisted." },
      { icon: "✓", title: "Keep a prompt log", text: "Save prompts and what you changed afterwards." },
      { icon: "✓", title: "Protect data", text: "No passwords, keys or personal data in prompts." } ], narration: [
      "In your project, always follow your course rules: your lecturer decides how AI may be used.",
      "Be open about it. Say which parts were AI-assisted, and keep a log of your prompts and what you changed. That log is also great evidence of your own thinking.",
      "And protect data. Passwords, API keys and other people's personal information never belong in a prompt." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["The assistant only knows what your prompt tells it", "Use role, context, task, constraints and format", "Iterate: refine the prompt instead of accepting a weak answer", "Read, run and verify everything before you use it"],
      exercise: { title: "Build a prompt for your project", studio: "Prompt Studio", steps: ["Write a weak one-line prompt for a feature you need", "Rewrite it with all five parts in Prompt Studio", "Compare the two answers and note the differences", "Verify the better answer and log what you changed"] }, narration: [
      "To recap: the assistant only knows what your prompt says, so give it a role, context, a clear task, constraints and a format. Iterate when the answer is weak, and verify everything before you use it.",
      "Your exercise: in Prompt Studio, write a one-line prompt for a feature you need, then rewrite it using all five parts. Compare the answers, verify the better one, and record what you changed in your prompt log." ] },
  ],
};
export default lesson;
