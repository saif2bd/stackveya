const lint = `// A tiny prompt "linter" we wrote for this lesson
function reviewPrompt(p) {
  const tips = [];
  if (p.split(/\\s+/).length < 15) tips.push("Too short: add context about your project");
  if (!/you are|act as/i.test(p)) tips.push("Add a role");
  if (!/(format|table|list|json|code block)/i.test(p)) tips.push("Say what format you want");
  if (!/(don't|do not|avoid|only|must)/i.test(p)) tips.push("Add at least one constraint");
  return tips.length ? tips : ["Looks complete — now verify the answer"];
}

console.log("Weak prompt:");
reviewPrompt("Fix my CSS").forEach(t => console.log("  -", t));

console.log("Improved prompt:");
reviewPrompt(\`You are a CSS mentor. My booking page uses CSS Grid.
On phones the room cards overflow the screen. Here is my CSS: ...
Explain the cause, then give the fixed CSS in one code block.
Do not add any libraries.\`).forEach(t => console.log("  -", t));`;

const lesson = {
  meta: {
    slug: "better-prompts", stage: 2, title: "How to Write Better Prompts",
    description: "Practical techniques for clearer prompts: specific tasks, examples, constraints, step-by-step requests and iteration.",
    tagline: "Small changes that make AI answers far more useful.",
    objectives: ["Make a vague request specific", "Use examples and constraints", "Break big tasks into steps", "Iterate on a prompt instead of starting over"],
    studio: { label: "Prompt Studio", href: "/playground/prompts" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn practical techniques that make AI answers far more useful, especially for coding tasks.",
      "You will turn vague requests into specific ones, and use examples and constraints.",
      "Then you will break big tasks into steps, and improve a prompt through iteration instead of starting over." ] },
    { kind: "compare", chapter: "Be specific", heading: "Vague vs specific", left: { label: "Vague", items: ["Fix my CSS", "Make it better", "Write a backend"] },
      right: { label: "Specific", items: ["On phones my room cards overflow; here is my CSS", "Make the error messages friendlier for first-year students", "Write an Express route POST /api/bookings that validates the slot"] }, narration: [
      "The most common problem is a vague prompt. Fix my CSS gives the assistant almost nothing to work with: which CSS, what is wrong, on which screen?",
      "A specific prompt describes the actual problem, shares the relevant code, and says what better means. Specific questions get specific, checkable answers." ] },
    { kind: "bullets", chapter: "Techniques", heading: "Five techniques that work", items: [
      { icon: "1", title: "Share the real code or error", text: "Paste the smallest piece that shows the problem." },
      { icon: "2", title: "Give an example", text: "Show one input and the output you expect." },
      { icon: "3", title: "Set constraints", text: "Language version, libraries allowed, length." },
      { icon: "4", title: "Ask for steps", text: "Plan first, then code one step at a time." },
      { icon: "5", title: "Ask it to explain", text: "Why does this fix work? What could go wrong?" } ], narration: [
      "Here are five techniques. Share the real code or error message, but only the smallest part that shows the problem, and never anything secret.",
      "Give an example of the input and the output you expect. Examples remove a lot of ambiguity.",
      "Set constraints, like the libraries you may use or the version of a framework.",
      "For bigger tasks, ask for a plan first, then build one step at a time, checking each step.",
      "And ask it to explain the answer. If the explanation does not make sense, the code probably needs a closer look." ] },
    { kind: "code", chapter: "Check your prompt", heading: "A quick prompt checklist, as code", file: "prompt-review.mjs", lang: "js", code: lint,
      run: { type: "node", expect: ["Add a role", "Looks complete"] }, highlight: [[2, 3, 4, 5, 6, 7, 8, 9], [11, 12], [14, 15, 16, 17, 18, 19]], narration: [
      "To make the checklist concrete, we wrote a tiny prompt reviewer. It checks four things: enough context, a role, an output format, and at least one constraint.",
      "The weak prompt, fix my CSS, fails all four checks.",
      "The improved prompt adds a role, describes the real problem, asks for an explanation and one code block, and forbids extra libraries. The real output on the right shows it passes. Of course, passing the checklist does not make the answer correct; you still verify it." ] },
    { kind: "steps", chapter: "Iterate", heading: "Iterate instead of restarting", items: [
      { title: "Read the answer", text: "What is useful, what is wrong?" },
      { title: "Point at the gap", text: "\u201cThe fix breaks desktop layout — keep two columns above 600px.\u201d" },
      { title: "Narrow the request", text: "\u201cOnly change the .rooms rule.\u201d" },
      { title: "Verify", text: "Run it, test it, then commit." } ], narration: [
      "First answers are rarely perfect. Read the answer and decide what is useful and what is wrong.",
      "Then point at the exact gap. For example: the fix breaks the desktop layout; keep two columns above 600 pixels.",
      "Narrow the request so the assistant changes only what needs changing.",
      "And verify: run it, test it, and only then commit. Prompt Studio keeps your prompt versions so you can compare them." ] },
    { kind: "bullets", chapter: "Avoid", heading: "Prompt mistakes to avoid", items: [
      { icon: "✗", title: "Pasting secrets", text: "API keys, passwords and .env files never go in a prompt." },
      { icon: "✗", title: "Accepting invented APIs", text: "Check functions and options in the official docs." },
      { icon: "✗", title: "Huge all-in-one requests", text: "\u201cBuild my whole app\u201d gives shallow, untestable code." } ], narration: [
      "Avoid three mistakes. Never paste secrets: API keys, passwords and .env files do not belong in a prompt.",
      "Do not accept functions or settings you cannot find in the official documentation. Assistants sometimes invent them.",
      "And avoid huge requests like build my whole app. You get shallow code that is hard to test and that you do not understand." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Specific problem + real code beats a vague wish", "Examples and constraints remove guesswork", "Plan first, then build in small steps", "Iterate on the gap; verify before you commit"],
      exercise: { title: "Improve three prompts", studio: "Prompt Studio", steps: ["Write three one-line prompts you would normally use", "Improve each with context, an example, constraints and format", "Run both versions and compare the answers", "Save the best version and note what made the difference"] }, narration: [
      "To recap: be specific, share the real problem, give examples and constraints, work in steps, and iterate on the gap instead of starting over.",
      "Your exercise: in Prompt Studio, take three short prompts you would normally write, improve each one, run both versions, and note what made the better answer better." ] },
  ],
};
export default lesson;
