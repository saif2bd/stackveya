const wire = `<!-- A low-fidelity wireframe: boxes, labels, no colour -->
<main class="phone">
  <header class="box">Logo · Menu</header>
  <h1 class="line">Find a study room</h1>
  <div class="box input">Search by date and time</div>
  <section class="list">
    <div class="box card">Room A · 4 seats · [Book]</div>
    <div class="box card">Room B · 8 seats · [Book]</div>
  </section>
  <nav class="box">Home · My bookings · Profile</nav>
</main>`;
const css = `body{font-family:system-ui;background:#fff;display:grid;place-items:center;height:100vh;margin:0}
.phone{width:240px;border:2px solid #333;border-radius:24px;padding:14px;display:grid;gap:10px;color:#333}
.box{border:2px dashed #888;border-radius:8px;padding:10px;font-size:13px;text-align:center}
.line{font-size:16px;margin:4px 0}.card{text-align:left;padding:16px 10px}.list{display:grid;gap:8px}`;

const lesson = {
  meta: {
    slug: "figma-wireframing", stage: 1, title: "Introduction to Wireframing in Figma",
    description: "Plan your screens before you code: wireframe fidelity, frames, layout, reusable components and simple prototypes in Figma.",
    tagline: "Sketch the screens before you build them.",
    objectives: ["Explain why and when to wireframe", "Choose the right fidelity", "Use frames, layout grids, auto layout and components in Figma", "Link screens into a clickable prototype for feedback"],
    studio: { label: "UI/UX Studio", href: "/playground/uiux" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will plan your website's screens before writing code, using wireframes in Figma.",
      "You will learn why wireframing saves time, and how to choose the right level of detail.",
      "Then you will meet Figma's key building blocks, and turn your screens into a clickable prototype for feedback." ] },
    { kind: "steps", chapter: "Fidelity", heading: "From sketch to high fidelity", items: [
      { title: "Sketch", text: "Pen and paper. Minutes. Explore many ideas." },
      { title: "Low-fi wireframe", text: "Grey boxes and labels. Agree on layout and flow." },
      { title: "High-fi mockup", text: "Real colours, fonts and content." },
      { title: "Prototype", text: "Linked screens people can click through." } ], narration: [
      "Design moves through levels of fidelity. Sketches on paper are fast and cheap, so explore many ideas there.",
      "A low-fidelity wireframe uses grey boxes and labels. The goal is to agree on layout and flow, not colours.",
      "A high-fidelity mockup adds real colours, fonts and content, using your design system.",
      "And a prototype links screens together so people can click through and give feedback before any code exists." ] },
    { kind: "code", chapter: "Low fidelity", heading: "What a low-fi wireframe contains", file: "wireframe.html", lang: "html", code: wire,
      run: { type: "html", html: `<!doctype html><html><head><style>${css}</style></head><body>${wire}</body></html>`, expect: ["Find a study room"] }, outputLabel: "Result", highlight: [[3, 4], [5, 6, 7, 8, 9], [10]], narration: [
      "Here is a low-fidelity wireframe for our booking site's search screen. We built it in HTML so you can see it rendered, but in Figma you would draw the same boxes. It starts with a header and a clear page title.",
      "Then a search box, and a list of room cards, each with the key information and a book action.",
      "And a bottom navigation bar. Notice there are no colours or images yet. That keeps feedback focused on structure: is anything missing, and is it in the right order?" ] },
    { kind: "bullets", chapter: "Figma building blocks", heading: "Figma building blocks", items: [
      { icon: "F", title: "Frames", text: "One frame per screen, sized for a device, such as 390 × 844 for a phone." },
      { icon: "G", title: "Layout grids", text: "Columns and spacing that keep elements aligned." },
      { icon: "A", title: "Auto layout", text: "Stacks that resize and space their contents automatically." },
      { icon: "C", title: "Components", text: "Reusable elements, such as a room card; edit once, update everywhere." } ], narration: [
      "In Figma, every screen is a frame, sized for a device, such as a 390 by 844 phone screen.",
      "Layout grids add columns and consistent spacing, so elements line up.",
      "Auto layout makes a group of elements behave like a stack that resizes and spaces itself, which is very close to how CSS flexbox works.",
      "Components are reusable elements, like the room card. Edit the main component once, and every copy updates." ] },
    { kind: "diagram", chapter: "Prototype", heading: "Linking screens into a flow", nodes: [
      { id: "a", label: "Search\nrooms", x: 0, y: 100, w: 190, h: 90, kind: "dark", step: 0 },
      { id: "b", label: "Room\ndetails", x: 300, y: 100, w: 190, h: 90, kind: "dark", step: 0 },
      { id: "c", label: "Confirm\nbooking", x: 600, y: 100, w: 190, h: 90, kind: "accent", step: 1 },
      { id: "d", label: "My\nbookings", x: 900, y: 100, w: 190, h: 90, kind: "soft", step: 1 } ],
      edges: [ { from: "a", to: "b", label: "tap card", step: 0 }, { from: "b", to: "c", label: "Book", step: 1 }, { from: "c", to: "d", label: "Done", step: 1 } ], narration: [
      "In prototype mode, you connect elements to screens. Tapping a room card on the search screen opens its details.",
      "Book leads to a confirmation screen, and Done leads to My bookings. Ask a classmate to complete a booking while you watch silently. Wherever they hesitate is something to improve." ] },
    { kind: "bullets", chapter: "Good habits", heading: "Wireframing habits", items: [
      { icon: "1", title: "Start from user stories", text: "Every screen should serve a story." },
      { icon: "2", title: "Mobile first", text: "Design the smallest screen, then expand." },
      { icon: "3", title: "Real content", text: "Use realistic names and text lengths, not lorem ipsum." },
      { icon: "4", title: "Name layers and frames", text: "Developers will read your file." } ], narration: [
      "Some good habits: start from your user stories, so every screen has a purpose.",
      "Design mobile first, then expand to tablet and desktop.",
      "Use realistic content, because long names and long text break layouts that look perfect with short placeholders.",
      "And name your frames and layers clearly. Your developers, maybe future you, will read the file." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "Why start in low fidelity?", text: "Feedback stays on structure, and changes are cheap." },
      { icon: "?", title: "What does a component save you?", text: "Edit once; every copy updates." },
      { icon: "?", title: "How do you test a prototype?", text: "Give a task, watch silently, note where people hesitate." } ], narration: [
      "Let's check your understanding. Why start with low fidelity? Because people comment on structure instead of colours, and changing grey boxes takes seconds.",
      "What does a component save you? Time and consistency: you edit the main component once, and every copy updates.",
      "And how do you test a prototype? Give someone a real task, watch without helping, and note every place where they hesitate. Those moments show you what to improve." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Wireframes are cheap to change; code is not", "Low fidelity first, high fidelity later", "Frames, grids, auto layout and components", "Prototype a flow and watch someone use it"],
      exercise: { title: "Wireframe your key flow", studio: "UI/UX Studio", steps: ["Pick the most important user story in your project", "Wireframe its 3–4 screens in low fidelity (Figma or UI/UX Studio)", "Link them into a clickable prototype", "Test with one classmate and note three improvements"] }, narration: [
      "To recap: wireframes are cheap to change, so start in low fidelity, use frames, grids, auto layout and components, and test a clickable prototype with real people.",
      "Your exercise: wireframe the three or four screens of your most important flow, in Figma or in StackVeya's UI/UX Studio. Link them into a prototype, test it with one classmate, and write down three improvements." ] },
  ],
};
export default lesson;
