const generated = `<div class="card">
  <img src="room-a.jpg">
  <div class="title">Room A</div>
  <div onclick="book()">Book now</div>
  <input placeholder="Your email">
</div>`;
const fixed = `<article class="card">
  <img src="room-a.jpg" alt="Room A with four chairs and a whiteboard">
  <h2>Room A</h2>
  <label for="email">Your university email</label>
  <input id="email" type="email" autocomplete="email" required>
  <button type="button">Book now</button>
</article>`;
const audit = `// Automated check with the same rules we apply by eye
import { chromium } from "playwright";

const pages = {
  generated: \`${generated}\`,
  reviewed:  \`${fixed}\`,
};
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
const page = await browser.newPage();
for (const [name, html] of Object.entries(pages)) {
  await page.setContent(html);
  const r = await page.evaluate(() => ({
    imagesWithoutAlt: document.querySelectorAll("img:not([alt])").length,
    inputsWithoutLabel: [...document.querySelectorAll("input")].filter(i => !i.labels?.length).length,
    clickableDivs: document.querySelectorAll("div[onclick]").length,
    headings: document.querySelectorAll("h1,h2,h3").length,
  }));
  console.log(name.padEnd(9), JSON.stringify(r));
}
await browser.close();`;

const lesson = {
  meta: {
    slug: "google-ai-studio-frontend", stage: 4, title: "Building a Frontend with Google AI Studio",
    description: "Use AI to draft frontend code quickly, then review it like a professional: semantics, accessibility, responsiveness and security.",
    tagline: "Generate fast, review like a professional.",
    objectives: ["Write a frontend prompt with your stack and design rules", "Review generated HTML for semantics and accessibility", "Fix common problems in AI-generated UI code", "Check the result automatically and in the browser"],
    studio: { label: "Code Studio", href: "/playground/code" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will use an AI tool, such as Google AI Studio, to draft frontend code, and then review it like a professional developer.",
      "You will write a prompt that includes your stack and design rules, and review the generated HTML for meaning and accessibility.",
      "Then you will fix the common problems and check the result, both automatically and in the browser." ] },
    { kind: "bullets", chapter: "Prompt with rules", heading: "Put your design rules in the prompt", items: [
      { icon: "1", title: "Stack", text: "Plain HTML + CSS, or React + Tailwind — say which." },
      { icon: "2", title: "Design tokens", text: "Colours, fonts, spacing: cream #F4EEE7, navy #1D2D40, terracotta #A15F49." },
      { icon: "3", title: "Accessibility", text: "Semantic elements, labels, alt text, keyboard support." },
      { icon: "4", title: "Scope", text: "One component at a time, mobile-first." } ], narration: [
      "Generated code is only as good as your instructions. State your stack: plain HTML and CSS, or React with Tailwind.",
      "Give your design tokens, like your exact colours and fonts, so the result matches the rest of your site.",
      "Ask for accessibility explicitly: semantic elements, labels, alt text and keyboard support.",
      "And keep the scope small: one component at a time, designed mobile-first." ] },
    { kind: "code", chapter: "Review the draft", heading: "A typical first draft", file: "room-card.html (draft)", lang: "html", code: generated,
      highlight: [[2], [3], [4], [5]], narration: [
      "Here is the kind of first draft you will often get. We wrote this example to show the common problems. It looks fine on screen, but look closer. The image has no alt text, so screen reader users do not know what it shows.",
      "The room name is a div, not a heading, so the page has no structure.",
      "Book now is a div with a click handler. Keyboard users cannot reach it, and screen readers do not announce it as a button.",
      "And the input uses a placeholder instead of a label. The hint disappears as soon as you type." ] },
    { kind: "code", chapter: "Fix it", heading: "The reviewed version", file: "room-card.html (reviewed)", lang: "html", code: fixed,
      run: { type: "html", html: `<!doctype html><html><head><style>body{font-family:system-ui;background:#F4EEE7;padding:24px;color:#1D2D40}.card{background:#fff;border-radius:14px;padding:18px;max-width:340px}img{display:block;width:100%;height:120px;background:#C5CBC0;border-radius:10px;color:#1D2D40;font-size:13px}h2{margin:12px 0 8px}label{display:block;font-size:14px;margin-bottom:4px}input{width:100%;padding:8px;border:1px solid #888;border-radius:8px;box-sizing:border-box}button{margin-top:12px;background:#A15F49;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-size:15px}</style></head><body>${fixed}</body></html>`, expect: ["<button type=\"button\">"] }, outputLabel: "Result", highlight: [[1, 2, 3], [4, 5], [6]], narration: [
      "After review, the card is an article, the image has descriptive alt text, and the room name is a real heading.",
      "The input has a visible label connected by its id, the correct email type, and autocomplete, which helps on phones.",
      "And booking uses a real button element. The result on the right is this markup rendered in Chromium. The image file is not part of this example, so you see its alt text and placeholder background." ] },
    { kind: "code", chapter: "Check automatically", heading: "Automated checks in a real browser", file: "audit.mjs", lang: "js", code: audit.replace(/`<div class[\s\S]*?<\/div>`/, "`...draft...`").replace(/`<article[\s\S]*?<\/article>`/, "`...reviewed...`"),
      run: { type: "node", code: audit, expect: ["generated {\"imagesWithoutAlt\":1,\"inputsWithoutLabel\":1,\"clickableDivs\":1,\"headings\":0}", "reviewed  {\"imagesWithoutAlt\":0,\"inputsWithoutLabel\":0,\"clickableDivs\":0,\"headings\":1}"] },
      highlight: [[2, 8, 9], [10, 11, 12, 13, 14, 15, 16, 17, 18]], narration: [
      "You can also check these rules automatically. This script uses Playwright to load both versions in a real browser.",
      "For each version, it counts images without alt text, inputs without labels, clickable divs and headings. The real output shows the draft fails every rule and the reviewed version passes. For full audits, tools like axe and Lighthouse check many more rules." ] },
    { kind: "steps", chapter: "Review routine", heading: "A five-minute review routine", items: [
      { title: "Read", text: "Can you explain every element and class?" },
      { title: "Check meaning", text: "Headings, landmarks, labels, buttons." },
      { title: "Try it", text: "Keyboard only, then phone width." },
      { title: "Record", text: "Note what you changed and why." } ], narration: [
      "Use the same short routine every time you review generated code. First, read it. If you cannot explain an element or a class, find out before you keep it.",
      "Second, check the meaning of the markup: are there real headings, landmarks, labels and buttons?",
      "Third, try it. Use only the keyboard, then shrink the window to phone width and check that nothing overflows.",
      "Finally, record what you changed and why. That note shows your own understanding, and it is useful evidence for your project." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Include stack, design tokens and accessibility in your prompt", "Generated code that looks right can still be broken", "Check alt text, headings, labels and real buttons", "Verify in the browser and with automated checks"],
      exercise: { title: "Generate and review one component", studio: "Code Studio", steps: ["Prompt an AI tool for one component of your site with your design rules", "Paste the result into Code Studio and preview it", "Fix at least four issues: semantics, labels, alt text, keyboard", "Test with the keyboard and at 390px width; note what you changed"] }, narration: [
      "To recap: give the AI your stack, design tokens and accessibility rules, then review everything. Code that looks right can still fail many users.",
      "Your exercise: generate one component for your site, preview it in Code Studio, fix at least four issues, and test it with the keyboard and at phone width. Write down what you changed: that is your evidence of review." ] },
  ],
};
export default lesson;
