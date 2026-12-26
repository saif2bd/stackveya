const stories = `const stories = [
  { id: "US-01", as: "student", want: "book a study room", priority: "Must" },
  { id: "US-02", as: "student", want: "cancel my booking", priority: "Must" },
  { id: "US-03", as: "librarian", want: "see today's bookings", priority: "Should" },
  { id: "US-04", as: "student", want: "get an email reminder", priority: "Could" },
  { id: "US-05", as: "student", want: "pay for printing", priority: "Won't" },
];

const count = {};
for (const s of stories) count[s.priority] = (count[s.priority] ?? 0) + 1;
console.log("MoSCoW summary:", count);

const mvp = stories.filter(s => s.priority === "Must");
for (const s of mvp) console.log(\`\${s.id}: As a \${s.as}, I want to \${s.want}.\`);
console.log(\`MVP size: \${mvp.length} of \${stories.length} stories\`);`;

const lesson = {
  meta: {
    slug: "stage-01-website-planning", stage: 1, title: "Website Planning & Requirements",
    description: "Turn a vague idea into clear requirements: stakeholders, user stories, acceptance criteria and MoSCoW priorities.",
    tagline: "From a vague idea to requirements your team can build.",
    objectives: ["Identify stakeholders and the problem a website solves", "Write user stories with acceptance criteria", "Separate functional and non-functional requirements", "Prioritise scope with MoSCoW"],
    studio: { label: "Requirements Studio", href: "/playground/requirements" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 1 of StackVeya: website planning and requirements engineering. Every successful project starts long before the first line of code.",
      "In this lesson you will identify stakeholders, write user stories with acceptance criteria, and separate functional from non-functional requirements.",
      "Finally, you will prioritise your scope with the MoSCoW method, so your team builds the most important features first." ] },
    { kind: "steps", chapter: "Why plan first?", heading: "The requirements engineering cycle", items: [
      { title: "Elicit", text: "Talk to stakeholders, observe, survey." },
      { title: "Analyse", text: "Find conflicts, gaps and priorities." },
      { title: "Specify", text: "Write stories, criteria and constraints." },
      { title: "Validate", text: "Check with stakeholders before building." } ],
      note: "Fixing a misunderstanding on paper costs minutes. Fixing it after deployment can cost weeks.", narration: [
      "Requirements engineering is a cycle. First you elicit requirements: you talk to the people who will use or pay for the website.",
      "Then you analyse what you heard, looking for conflicts, missing details and priorities.",
      "Next you specify the requirements in a clear, testable form, such as user stories.",
      "Finally you validate them with stakeholders before you build. A misunderstanding found on paper costs minutes; found after launch, it can cost weeks." ] },
    { kind: "diagram", chapter: "Stakeholders", heading: "Who cares about a study-room booking site?", nodes: [
      { id: "s", label: "Student", x: 40, y: 40, w: 120, h: 70, kind: "actor", step: 0 },
      { id: "l", label: "Librarian", x: 40, y: 230, w: 120, h: 70, kind: "actor", step: 1 },
      { id: "u1", label: "Book a room", x: 420, y: 20, w: 230, h: 60, kind: "oval", step: 0 },
      { id: "u2", label: "Cancel a booking", x: 420, y: 110, w: 230, h: 60, kind: "oval", step: 0 },
      { id: "u3", label: "View today's bookings", x: 420, y: 220, w: 230, h: 60, kind: "oval", step: 1 },
      { id: "it", label: "IT department", x: 860, y: 120, w: 140, h: 70, kind: "actor", step: 2 } ],
      groups: [{ label: "Booking system", x: 380, y: -20, w: 310, h: 330, step: 0 }],
      edges: [ { from: "s", to: "u1", step: 0 }, { from: "s", to: "u2", step: 0 }, { from: "l", to: "u3", step: 1 }, { from: "it", to: "u3", dashed: true, label: "hosting rules", step: 2 } ], narration: [
      "Let's use a running example: a website where students book library study rooms. The first stakeholder is obvious: the student who books a room.",
      "But the librarian is a stakeholder too. They need to see today's bookings and handle problems at the desk.",
      "And there are hidden stakeholders, like the IT department, who set rules about hosting and data. Missing a stakeholder usually means missing requirements." ] },
    { kind: "compare", chapter: "User stories", heading: "From a vague wish to a testable story", left: { label: "Vague", items: ["The site should be easy to use", "Students can book rooms", "It must be fast"] },
      right: { label: "Testable", items: ["As a student, I want to book a room for a time slot, so that I have a quiet place to study", "Given a free slot, when I book it, then it shows as mine", "Search results load in under 2 seconds"] }, narration: [
      "Stakeholders often describe wishes, like the site should be easy to use. That is a good start, but you cannot test it.",
      "A user story names the user, the goal and the reason: as a student, I want to book a room for a time slot, so that I have a quiet place to study. Acceptance criteria then describe exactly when the story is done, often in a given, when, then format." ] },
    { kind: "bullets", chapter: "Requirement types", heading: "Functional vs non-functional", items: [
      { icon: "F", title: "Functional: what the system does", text: "Book a room. Cancel a booking. Show today's schedule." },
      { icon: "N", title: "Non-functional: how well it does it", text: "Performance, security, accessibility, availability." },
      { icon: "C", title: "Constraints", text: "Fixed choices: deadline, budget, hosting, university login." } ], narration: [
      "Functional requirements describe what the system does: booking a room, cancelling a booking, showing the schedule.",
      "Non-functional requirements describe how well it must do it, such as speed, security and accessibility. They are easy to forget, and expensive to add later.",
      "Constraints are decisions already made for you, like your deadline, your budget, or a rule that students must sign in with their university account." ] },
    { kind: "steps", chapter: "Prioritising", heading: "MoSCoW prioritisation", items: [
      { title: "Must", text: "Without it, the release fails." },
      { title: "Should", text: "Important, but there is a workaround." },
      { title: "Could", text: "Nice to have if time allows." },
      { title: "Won't (this time)", text: "Agreed to leave out for now." } ], narration: [
      "You will always have more ideas than time. MoSCoW helps your team agree on scope. Must-have stories are the ones without which the release fails.",
      "Should-have stories are important, but users can work around them for a while.",
      "Could-have stories are nice extras if there is time left.",
      "And won't-have stories are agreed to be out of scope for this release. Writing them down prevents scope creep later." ] },
    { kind: "code", chapter: "Prioritising", heading: "Checking your MVP scope with a script", file: "scope.mjs", lang: "js", code: stories,
      run: { type: "node", expect: ["Must: 2", "MVP size: 2 of 5 stories"] }, highlight: [[1, 2, 3, 4, 5, 6, 7], [9, 10, 11], [13, 14, 15]], narration: [
      "Here is a small JavaScript file that stores our five user stories with their MoSCoW priority. You will keep requirements in a tool like Requirements Studio, but seeing them as data is useful.",
      "The first loop counts how many stories have each priority.",
      "Then we filter the Must stories, which form our minimum viable product, and print them. The output on the right was produced by actually running this file. Two of five stories are in the MVP." ] },
    { kind: "bullets", chapter: "Common mistakes", heading: "Planning mistakes to avoid", items: [
      { icon: "1", title: "Designing the solution too early", text: "Write the problem and the stories before choosing React or a database." },
      { icon: "2", title: "Everything is a Must", text: "If all stories are Must, nothing is prioritised." },
      { icon: "3", title: "No acceptance criteria", text: "Without them, nobody can agree that a story is done." },
      { icon: "4", title: "Skipping validation", text: "Show your stories to a real user before building." } ], narration: [
      "Watch out for four common mistakes. The first is designing the solution too early, before you understand the problem.",
      "The second is marking everything as Must. Then nothing is really prioritised.",
      "The third is stories without acceptance criteria, which leads to arguments about whether a feature is finished.",
      "And the fourth is skipping validation. Ten minutes with a real user can save days of building the wrong thing." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Plan with the cycle: elicit, analyse, specify, validate", "Name every stakeholder, including hidden ones", "Write user stories with given/when/then acceptance criteria", "Use MoSCoW to agree a realistic MVP"],
      exercise: { title: "Requirements for your PBL website", studio: "Requirements Studio", steps: ["List at least three stakeholders for your project idea", "Write five user stories with acceptance criteria", "Add two non-functional requirements and one constraint", "Prioritise with MoSCoW and export the document"] }, narration: [
      "To recap: plan with the requirements cycle, name every stakeholder, write testable user stories, and use MoSCoW to agree a realistic minimum viable product.",
      "Your exercise: open Requirements Studio and write the requirements for your own project. List three stakeholders, five user stories with acceptance criteria, two non-functional requirements and one constraint. Then prioritise them and export the document as your Stage 1 evidence." ] },
  ],
};
export default lesson;
