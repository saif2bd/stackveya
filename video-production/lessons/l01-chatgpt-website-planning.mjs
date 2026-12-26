const prompt = `const project = {
  idea: "A website where students book library study rooms",
  users: ["students", "librarians"],
  constraints: ["University login only", "Must work on phones", "8-week PBL deadline"],
};

const prompt = \`Act as a requirements analyst.
Project: \${project.idea}.
Users: \${project.users.join(", ")}.
Constraints: \${project.constraints.join("; ")}.

1. Ask me 5 clarifying questions before suggesting anything.
2. Then propose user stories as: As a..., I want..., so that...
3. Mark each story Must, Should, Could or Won't.
4. List any assumptions you made.\`;

console.log(prompt);`;
const check = `// Our own review checklist for AI-suggested user stories
const story = "As a student, I want to book a room for a time slot, so that I have a quiet place to study";

const checks = {
  "names a real user":  /^As an? (student|librarian)/.test(story),
  "states a goal":      /I want to .+/.test(story),
  "gives a reason":     /so that .+/.test(story),
  "no technology words": !/(React|database|API|button)/i.test(story),
};
for (const [name, ok] of Object.entries(checks)) console.log(ok ? "✓" : "✗", name);`;

const lesson = {
  meta: {
    slug: "chatgpt-website-planning", stage: 1, title: "Using ChatGPT for Website Planning",
    description: "Use an AI chat assistant as a planning partner — to ask better questions, draft user stories and find gaps — while you stay responsible for the decisions.",
    tagline: "An AI planning partner — with you in charge.",
    objectives: ["Know where an AI assistant helps in planning, and where it does not", "Give the assistant your real project context", "Ask it to question you before it suggests features", "Review AI-drafted user stories against a checklist"],
    studio: { label: "Prompt Studio", href: "/playground/prompts" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will use an AI chat assistant, such as ChatGPT, as a partner for planning a website.",
      "You will learn where it helps and where it does not, and how to give it the context of your real project.",
      "You will also make it ask you questions first, and review its suggestions before anything goes into your requirements." ] },
    { kind: "compare", chapter: "Where AI helps", heading: "A planning partner, not the decision-maker", left: { label: "Not its job", items: ["Deciding what your stakeholders want", "Inventing facts about your university", "Final scope and priorities"] },
      right: { label: "Good uses", items: ["Brainstorming questions to ask stakeholders", "Drafting user stories for you to edit", "Spotting missing cases and conflicts", "Rewriting unclear requirements"] }, narration: [
      "An assistant cannot know what your stakeholders really want, and it cannot know the rules of your university or your client. If you ask, it may simply make something up.",
      "It is very useful for brainstorming the questions you should ask, drafting user stories that you then edit, spotting missing cases, and rewriting unclear sentences. You stay the analyst; the AI is a fast assistant." ] },
    { kind: "code", chapter: "Give it context", heading: "A planning prompt with real context", file: "planning-prompt.mjs", lang: "js", code: prompt,
      run: { type: "node", expect: ["Ask me 5 clarifying questions", "University login only"] }, highlight: [[1, 2, 3, 4, 5], [12], [13, 14, 15]], narration: [
      "Start by writing down your real project context: the idea, the users and the constraints. Here we keep it as data, so it is easy to reuse.",
      "The most important line: ask me five clarifying questions before suggesting anything. This stops the assistant from guessing, and the questions often reveal requirements you had not thought about.",
      "Then we ask for user stories in a fixed format, with MoSCoW priorities and a list of assumptions. The output on the right is the exact prompt this file produced when it was run." ] },
    { kind: "steps", chapter: "Work in rounds", heading: "A planning conversation in rounds", items: [
      { title: "Context", text: "Paste the prompt with your idea, users and constraints." },
      { title: "Answer", text: "Answer its questions — check unknowns with stakeholders." },
      { title: "Draft", text: "Ask for stories, edge cases and assumptions." },
      { title: "Edit", text: "Rewrite, merge or delete; keep only what is true." } ], narration: [
      "Work in rounds. First, paste your prompt with the project context.",
      "Answer the assistant's questions. When you do not know an answer, that is a question for your real stakeholders, not for the AI.",
      "Then ask for draft user stories, edge cases and the assumptions it made.",
      "Finally, edit. Rewrite unclear stories, merge duplicates and delete anything that is not true for your project." ] },
    { kind: "code", chapter: "Review the output", heading: "Check every story before you keep it", file: "story-check.mjs", lang: "js", code: check,
      run: { type: "node", expect: ["✓ names a real user", "✓ gives a reason"] }, highlight: [[2], [4, 5, 6, 7, 8, 9], [10]], narration: [
      "Here is a quick checklist for any user story, whether a person or an AI wrote it. We test one story that we wrote as an example.",
      "A good story names a real user, states a goal, gives a reason, and avoids technology words. A story about clicking a React button describes a solution, not a need.",
      "The real output shows this story passes all four checks. In practice, you apply the same checklist by eye in Requirements Studio." ] },
    { kind: "bullets", chapter: "Responsible use", heading: "Rules for using AI in planning", items: [
      { icon: "1", title: "Validate with people", text: "Only stakeholders can confirm a requirement." },
      { icon: "2", title: "No private data", text: "Do not paste names, emails or confidential documents." },
      { icon: "3", title: "Keep a record", text: "Save prompts and note what you changed." },
      { icon: "4", title: "Follow course rules", text: "Your lecturer decides how AI may be used." } ], narration: [
      "Four rules keep you safe. First, only real stakeholders can confirm a requirement, so validate with people.",
      "Second, never paste private data, such as names, emails or confidential documents, into a chat.",
      "Third, keep a record of your prompts and what you changed. It shows your own thinking.",
      "And fourth, follow your course rules on AI use, and disclose where you used it." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Use AI for questions, drafts and gap-finding", "Give real context; ask it to question you first", "Answers to unknowns come from stakeholders", "Review and edit every story before keeping it"],
      exercise: { title: "AI-assisted planning session", studio: "Prompt Studio", steps: ["Write your project context: idea, users, constraints", "Run the clarifying-questions prompt and answer honestly", "Ask for draft user stories with MoSCoW and assumptions", "Check each story, then copy only the good ones into Requirements Studio"] }, narration: [
      "To recap: an AI assistant is great for questions, drafts and finding gaps, but you make the decisions. Give it real context, let it question you first, and review everything.",
      "Your exercise: build your planning prompt in Prompt Studio, answer the assistant's questions, ask for draft user stories, then check each one and keep only the good ones in Requirements Studio." ] },
  ],
};
export default lesson;
