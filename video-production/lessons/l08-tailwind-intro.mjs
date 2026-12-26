const html = `<article class="max-w-sm rounded-2xl bg-white p-6 shadow-md">
  <p class="text-sm font-semibold uppercase tracking-wide text-orange-800">
    Library · Level 2
  </p>
  <h2 class="mt-2 text-2xl font-bold text-slate-900">Room A</h2>
  <p class="mt-1 text-slate-600">4 seats · Whiteboard · Quiet zone</p>
  <button class="mt-4 w-full rounded-lg bg-orange-800 px-4 py-2
                 font-semibold text-white hover:bg-orange-900
                 focus-visible:outline-2 focus-visible:outline-offset-2">
    Book this room
  </button>
</article>`;
const compile = `// compile.mjs — what Tailwind generates for the classes you use
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = mkdtempSync(join(process.cwd(), "tw-"));
writeFileSync(join(dir, "index.html"), '<button class="rounded-lg bg-orange-800 px-4 py-2">Book</button>');

const input = '@import "tailwindcss";';
const { css } = await postcss([tailwind({ base: dir })]).process(input, { from: join(dir, "app.css") });

for (const cls of ["rounded-lg", "bg-orange-800", "px-4", "py-2"]) {
  const rule = css.match(new RegExp("\\." + cls + " \\{[^}]*\\}"))[0];
  console.log(rule.replace(/\\s+/g, " "));
}`;
const grid = `<section class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
  <div class="rounded-xl bg-white p-4">Room A</div>
  <div class="rounded-xl bg-white p-4">Room B</div>
  <div class="rounded-xl bg-white p-4">Room C</div>
  <div class="rounded-xl bg-white p-4">Room D</div>
</section>`;

const lesson = {
  meta: {
    slug: "tailwind-intro", stage: 4, title: "Introduction to Tailwind CSS",
    description: "Style interfaces with utility classes: spacing, colour, typography, states and responsive variants — compiled by the real Tailwind CSS v4.",
    tagline: "Utility classes that compile to the CSS you need.",
    objectives: ["Explain the utility-first approach", "Style a component with spacing, colour and typography utilities", "Add hover and focus states", "Make layouts responsive with breakpoint prefixes"],
    studio: { label: "Code Studio", href: "/playground/code" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn Tailwind CSS, a framework that lets you style elements with small utility classes directly in your markup.",
      "You will style a component with spacing, colour and typography utilities, and add hover and focus states.",
      "Then you will make a layout responsive using breakpoint prefixes." ] },
    { kind: "compare", chapter: "Utility-first", heading: "Two ways to style the same button", left: { label: "Traditional CSS", items: [".book-btn { padding: 8px 16px;", "  background: #9a3412; color: white;", "  border-radius: 8px; }", "Name a class, switch files, write rules"] },
      right: { label: "Tailwind utilities", items: ["class=\"px-4 py-2 bg-orange-800", "text-white rounded-lg\"", "Each class does one small thing", "Tailwind generates only the CSS you use"] }, narration: [
      "With traditional CSS, you invent a class name, switch to a stylesheet, and write the rules there.",
      "With Tailwind, you compose small utility classes in the markup. Each class does one thing, like padding or background colour. Tailwind scans your files and generates only the CSS for the classes you actually use." ] },
    { kind: "code", chapter: "Styling a card", heading: "A room card with utilities", file: "room-card.html", lang: "html", code: html,
      run: { type: "tailwind", expect: ["bg-orange-800"] }, outputLabel: "Result · compiled with Tailwind CSS v4", highlight: [[1], [2, 5, 6], [7, 8, 9]], narration: [
      "Here is our room card. On the article, max w sm limits the width, rounded 2xl rounds the corners, bg white sets the background, p 6 adds padding and shadow md adds a soft shadow.",
      "Text utilities control size, weight and colour. Margin top utilities, like mt 2, space the elements using Tailwind's spacing scale.",
      "The button fills the width and has hover and focus visible variants, so it reacts to the mouse and shows a clear outline for keyboard users. The result on the right was compiled by the real Tailwind CSS version 4 and rendered in Chromium." ] },
    { kind: "code", chapter: "How it works", heading: "What Tailwind actually generates", file: "compile.mjs", lang: "js", code: compile,
      run: { type: "node", expect: [".bg-orange-800 {", "background-color: var(--color-orange-800)"] }, outputLabel: "Output · real Tailwind CSS v4 build", highlight: [[7, 8], [10, 11], [13, 14, 15, 16]], narration: [
      "Let's see what happens behind the scenes. This script writes a small HTML file containing one button with four utility classes.",
      "Then it runs the real Tailwind CSS version 4 through PostCSS, starting from a single line: import tailwindcss. That is all the CSS you write to set it up.",
      "Finally, it prints the rule generated for each class. Notice that colours and spacing use CSS variables from Tailwind's theme, which is how your own brand tokens plug in. This is the real output from the build." ] },
    { kind: "code", chapter: "Responsive design", heading: "Responsive grid with breakpoint prefixes", file: "rooms.html", lang: "html", code: grid,
      run: { type: "tailwind", html: `<div class="min-h-screen bg-stone-100">${grid}</div>`, expect: ["sm:grid-cols-2"] }, outputLabel: "Result · 640 px wide, so sm: applies", highlight: [[1], [1]], narration: [
      "Tailwind is mobile-first. Classes without a prefix apply to every screen size, so grid cols 1 gives one column on phones.",
      "A prefix like sm means: from the small breakpoint upwards. At 640 pixels and wider, sm grid cols 2 switches to two columns. The screenshot was taken at 640 pixels, so you can see two columns." ] },
    { kind: "bullets", chapter: "Good habits", heading: "Keeping Tailwind maintainable", items: [
      { icon: "1", title: "Extract components, not classes", text: "Repeated markup? Make a React component, such as <RoomCard>." },
      { icon: "2", title: "Use your design tokens", text: "Define brand colours in your theme instead of random values." },
      { icon: "3", title: "Keep accessibility utilities", text: "focus-visible styles and readable contrast are not optional." } ], narration: [
      "Long class lists can become repetitive. The usual solution is to extract a component, such as a RoomCard in React, so the classes live in one place.",
      "Define your brand colours as theme tokens, so the whole team uses the same values. StackVeya itself does this with its cream, navy and terracotta palette.",
      "And keep accessibility in mind: visible focus styles and readable contrast are part of a finished design." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "What does md:flex mean?", text: "Use flex from the md breakpoint and wider." },
      { icon: "?", title: "Why does Tailwind CSS stay small?", text: "It only generates classes found in your files." },
      { icon: "?", title: "Where do long class lists go?", text: "Into a reusable component." } ], narration: [
      "Let's check your understanding. What does md colon flex mean? It means: use flex layout from the medium breakpoint and wider. Below that width, the element keeps its default display.",
      "Why does the final Tailwind CSS file stay small? Because Tailwind scans your files and only generates the classes you actually use.",
      "And where should a long, repeated list of classes go? Into a reusable component, so you change it in one place." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Utilities style one thing each, right in the markup", "Tailwind generates only the classes you use", "hover: and focus-visible: add interaction states", "Mobile-first: sm:, md:, lg: apply from that width up"],
      exercise: { title: "Restyle a component with Tailwind", studio: "Code Studio", steps: ["Take one component from your project", "Style it only with Tailwind utilities", "Add hover and focus-visible states to every interactive element", "Make the layout change at the sm: or md: breakpoint"] }, narration: [
      "To recap: utilities do one thing each, Tailwind generates only what you use, variants add states, and breakpoint prefixes make layouts responsive from small screens up.",
      "Your exercise: restyle one component from your project using only Tailwind utilities. Add hover and focus states, and make its layout change at a breakpoint." ] },
  ],
};
export default lesson;
