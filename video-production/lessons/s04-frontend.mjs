const page = `<!doctype html>
<html lang="en">
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header><h1>Study Rooms</h1></header>
  <main>
    <section class="rooms">
      <article class="room">
        <h2>Room A</h2><p>4 seats · Whiteboard</p>
        <button type="button">Book</button>
      </article>
      <article class="room">
        <h2>Room B</h2><p>8 seats · Screen</p>
        <button type="button">Book</button>
      </article>
    </section>
  </main>
</body>
</html>`;
const css = `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #F4EEE7;
  color: #1D2D40;
}
header { background: #1D2D40; color: white; padding: 16px 24px; }
main { padding: 24px; }
.rooms { display: grid; gap: 16px; grid-template-columns: 1fr; }
.room { background: white; border-radius: 12px; padding: 16px; }
button {
  background: #A15F49; color: white; border: 0;
  border-radius: 8px; padding: 8px 16px;
}
@media (min-width: 600px) {
  .rooms { grid-template-columns: 1fr 1fr; }
}`;
const js = `<!-- Same page, plus a small script -->
<p id="status" aria-live="polite">No booking yet</p>
<button type="button" id="book">Book Room A</button>
<script>
  const button = document.querySelector("#book");
  const status = document.querySelector("#status");
  button.addEventListener("click", () => {
    status.textContent = "Room A booked for 10:00";
    button.disabled = true;
  });
  button.click(); // simulate the user's click for this recording
</script>`;
const full = page.replace('<link rel="stylesheet" href="styles.css">', `<style>${css}</style>`);

const lesson = {
  meta: {
    slug: "stage-04-frontend", stage: 4, title: "Frontend Development Fundamentals",
    description: "Build the part of a website people see: semantic HTML for structure, CSS for layout and responsiveness, and JavaScript for interaction.",
    tagline: "HTML for structure, CSS for style, JavaScript for behaviour.",
    objectives: ["Explain the roles of HTML, CSS and JavaScript", "Write semantic, accessible HTML", "Lay out a responsive page with CSS Grid and a media query", "Respond to a user action with JavaScript"],
    studio: { label: "Code Studio", href: "/playground/code" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 4: frontend development. The frontend is everything users see and touch in the browser.",
      "In this lesson you will learn what HTML, CSS and JavaScript each do, and how to write semantic, accessible HTML.",
      "Then you will build a responsive layout with CSS Grid, and make a button respond to a click with JavaScript." ] },
    { kind: "bullets", chapter: "Three languages", heading: "Three languages, three jobs", items: [
      { icon: "H", title: "HTML — structure and meaning", text: "Headings, paragraphs, buttons, forms, sections." },
      { icon: "C", title: "CSS — presentation", text: "Colour, spacing, fonts and layout for every screen size." },
      { icon: "J", title: "JavaScript — behaviour", text: "Reacting to clicks, validating forms, fetching data." } ], narration: [
      "Every web page is built from three languages. HTML gives the page its structure and meaning: this is a heading, this is a button.",
      "CSS controls presentation: colours, spacing, fonts, and how the layout changes on different screens.",
      "And JavaScript adds behaviour, such as responding to clicks, checking forms, and loading data from an API. Keeping these jobs separate makes your code easier to maintain." ] },
    { kind: "code", chapter: "Semantic HTML", heading: "Semantic HTML for the booking page", file: "index.html", lang: "html", code: page,
      highlight: [[2, 4], [8, 9, 10], [11, 12, 13, 14]], narration: [
      "Here is the HTML for our study-room page. The lang attribute helps screen readers, and the viewport meta tag makes the page work on phones.",
      "Instead of using div for everything, we use semantic elements: header, main and section. They describe what each part of the page is.",
      "Each room is an article with a heading and a real button element. Real buttons work with the keyboard and with assistive technology automatically." ] },
    { kind: "code", chapter: "Responsive CSS", heading: "Responsive layout with Grid", file: "styles.css", lang: "css", code: css,
      run: { type: "html", html: full, expect: ["grid-template-columns: 1fr 1fr"] }, outputLabel: "Result", highlight: [[9], [15, 16, 17], [15, 16, 17]], narration: [
      "Now the CSS. The rooms section is a grid with a single column by default. We design for small screens first, because many students browse on their phones.",
      "The media query says: when the screen is at least 600 pixels wide, use two columns instead.",
      "On the right is the real page, rendered by Chromium at 640 pixels wide, so you can see the two-column layout and our StackVeya colours." ] },
    { kind: "code", chapter: "JavaScript", heading: "Responding to a click", file: "index.html", lang: "html", code: js,
      run: { type: "html", html: `<!doctype html><html><body style="font-family:system-ui;padding:24px;font-size:20px">${js}</body></html>`, expect: ["Room A booked for 10:00"] }, outputLabel: "Result", highlight: [[2, 3], [5, 6, 7, 8, 9, 10], [11]], narration: [
      "Next, some behaviour. We add a status paragraph and a button. The aria live attribute tells screen readers to announce the status when it changes.",
      "The script finds both elements, then listens for a click. When the button is clicked, it updates the status text and disables the button, so the room cannot be booked twice.",
      "For this recording, the last line simulates the click. The result on the right shows the page after the script really ran in the browser." ] },
    { kind: "steps", chapter: "Accessibility", heading: "Quick accessibility checks", items: [
      { title: "Keyboard", text: "Can you reach and use everything with Tab and Enter?" },
      { title: "Contrast", text: "Is text readable against its background?" },
      { title: "Labels", text: "Does every input and image have a label or alt text?" },
      { title: "Zoom", text: "Does the page still work at 200% zoom?" } ], narration: [
      "Accessible pages work for everyone. First, put your mouse away and try the page with only the keyboard.",
      "Second, check colour contrast so text is easy to read.",
      "Third, make sure every form field has a label and every meaningful image has alt text.",
      "And finally, zoom the browser to 200 percent. The content should still fit and work." ] },
    { kind: "diagram", chapter: "Frameworks", heading: "Where React and Tailwind fit", nodes: [
      { id: "h", label: "HTML · CSS · JS\nthe foundation", x: 380, y: 260, w: 340, h: 80, kind: "dark", step: 0 },
      { id: "r", label: "React\ncomponents + state", x: 180, y: 80, w: 260, h: 80, kind: "accent", step: 1 },
      { id: "t", label: "Tailwind CSS\nutility classes", x: 660, y: 80, w: 260, h: 80, kind: "soft", step: 1 } ],
      edges: [ { from: "r", to: "h", label: "builds on", step: 1 }, { from: "t", to: "h", label: "generates", step: 1 } ], narration: [
      "Everything you learned here is the foundation. Browsers only understand HTML, CSS and JavaScript.",
      "Tools like React and Tailwind CSS sit on top of that foundation. React helps you build reusable components, and Tailwind generates CSS from utility classes. You will meet both in their own lessons, and they will make much more sense now that you know the basics." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["HTML = structure, CSS = presentation, JavaScript = behaviour", "Use semantic elements and real buttons", "Design mobile-first, then add media queries", "Test with the keyboard, contrast and zoom"],
      exercise: { title: "Build your landing page", studio: "Code Studio", steps: ["Write the semantic HTML for your project's home page", "Add a mobile-first CSS layout with one media query", "Add one JavaScript interaction with visible feedback", "Run the four accessibility checks and fix what fails"] }, narration: [
      "To recap: HTML is structure, CSS is presentation and JavaScript is behaviour. Use semantic elements, design mobile-first, and test accessibility early.",
      "Your exercise: in Code Studio, build the home page for your project. Write semantic HTML, add a mobile-first layout with a media query, add one JavaScript interaction, then run the four accessibility checks and fix anything that fails." ] },
  ],
};
export default lesson;
