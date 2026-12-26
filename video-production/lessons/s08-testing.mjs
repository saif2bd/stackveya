const tests = `import { test } from "node:test";
import assert from "node:assert/strict";

// Function under test: can this slot be booked?
function canBook(slot, existing, now = "09:00") {
  if (!/^\\d{2}:\\d{2}$/.test(slot)) return { ok: false, reason: "invalid time" };
  if (slot < now) return { ok: false, reason: "slot is in the past" };
  if (existing.includes(slot)) return { ok: false, reason: "already booked" };
  return { ok: true };
}

test("a free future slot can be booked", () => {
  assert.deepEqual(canBook("10:00", ["14:00"]), { ok: true });
});
test("a taken slot is rejected", () => {
  assert.equal(canBook("14:00", ["14:00"]).reason, "already booked");
});
test("a past slot is rejected", () => {
  assert.equal(canBook("08:00", []).reason, "slot is in the past");
});
test("a badly formatted time is rejected", () => {
  assert.equal(canBook("10am", []).reason, "invalid time");
});`;
const failing = tests.replace('if (existing.includes(slot)) return { ok: false, reason: "already booked" };\n', "");

const lesson = {
  meta: {
    slug: "stage-08-testing", stage: 8, title: "Testing & Quality Assurance",
    description: "Plan test cases, write automated unit tests, read real test output and report defects so your project stays reliable.",
    tagline: "Prove it works — and catch it when it breaks.",
    objectives: ["Explain the testing pyramid", "Write test cases with expected results", "Write and run automated unit tests", "Report a defect clearly"],
    studio: { label: "Testing Studio", href: "/playground/testing" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 8: testing and quality assurance. Testing is how you prove your website works, and how you find out quickly when a change breaks it.",
      "In this lesson you will learn the testing pyramid, and how to write test cases with clear expected results.",
      "You will also write and run real automated tests, and learn how to report a defect so it can be fixed." ] },
    { kind: "diagram", chapter: "Kinds of tests", heading: "The testing pyramid", nodes: [
      { id: "e", label: "End-to-end\nfew · slow · whole app in a browser", x: 400, y: 0, w: 360, h: 80, kind: "accent", step: 2 },
      { id: "i", label: "Integration\nAPI + database together", x: 320, y: 110, w: 520, h: 80, kind: "dark", step: 1 },
      { id: "u", label: "Unit\nmany · fast · one function at a time", x: 220, y: 220, w: 720, h: 80, kind: "soft", step: 0 } ], narration: [
      "Tests come in layers. At the bottom are unit tests. They check one small piece, like a single function, and they run in milliseconds, so you can have many of them.",
      "In the middle are integration tests. They check that parts work together, for example that your API really saves a booking to the database.",
      "At the top are end-to-end tests, which drive the whole application in a real browser like a user would. They give the most confidence, but they are slower, so you keep fewer of them." ] },
    { kind: "bullets", chapter: "Test cases", heading: "A good test case", items: [
      { icon: "ID", title: "TC-03 · Reject a past time slot", text: "Linked to user story US-01." },
      { icon: "1", title: "Precondition", text: "The current time is 09:00." },
      { icon: "2", title: "Steps", text: "Try to book Room A at 08:00." },
      { icon: "✓", title: "Expected result", text: "Booking refused with: slot is in the past." } ], narration: [
      "Before writing test code, write test cases. Each one has an id, a clear title, and a link to the requirement it checks.",
      "It states the precondition, the starting situation.",
      "It lists exact steps to follow.",
      "And it states the expected result. Without an expected result, you cannot say whether the test passed." ] },
    { kind: "code", chapter: "Automated tests", heading: "Unit tests with Node's built-in runner", file: "booking.test.mjs", lang: "js", code: tests,
      run: { type: "node", expect: ["# pass 4", "# fail 0"] }, highlight: [[5, 6, 7, 8, 9, 10], [12, 13, 14], [15, 16, 17, 18, 19, 20, 21, 22, 23]], narration: [
      "Here is a function that decides whether a slot can be booked, with three rules: the time must be valid, it must not be in the past, and it must not already be taken.",
      "Each test calls the function with specific inputs and asserts the expected result. The first test checks the happy path.",
      "The other three each check one way the booking should fail. On the right is the real output from Node's built-in test runner: four tests, four passing." ] },
    { kind: "code", chapter: "Automated tests", heading: "When a change breaks something", file: "booking.test.mjs (rule removed)", lang: "js", code: failing.split("\n").slice(4, 10).join("\n"),
      run: { type: "node", code: failing, expect: ["# fail 1", "not ok"] }, outputLabel: "Output · actually executed (1 failing test)", narration: [
      "Now imagine a teammate accidentally deletes the already-booked rule while refactoring.",
      "We ran the same tests again. This time, one test fails, and the output names it: a taken slot is rejected. The test caught the bug in seconds, before any student could double-book a room." ] },
    { kind: "steps", chapter: "Defects", heading: "Reporting a defect", items: [
      { title: "Title", text: "Room can be double-booked" },
      { title: "Steps", text: "Book 14:00; book 14:00 again" },
      { title: "Expected vs actual", text: "Refused vs accepted" },
      { title: "Severity + evidence", text: "High; screenshot, test output" } ], narration: [
      "When you find a bug, report it so someone else can fix it without asking questions. Start with a short, specific title.",
      "List the exact steps to reproduce it.",
      "Write the expected result and the actual result side by side.",
      "Finally, rate its severity and attach evidence, such as a screenshot or the failing test output. Testing Studio helps you log defects in exactly this format." ] },
    { kind: "compare", chapter: "Good testing habits", heading: "Testing habits", left: { label: "Avoid", items: ["Only testing the happy path", "Tests that depend on each other", "Ignoring a failing test"] },
      right: { label: "Do instead", items: ["Test invalid input and edge cases", "Each test sets up its own data", "Fix the code or the test, then re-run"] }, narration: [
      "A few habits make tests trustworthy. Do not test only the happy path; most bugs hide in invalid input and edge cases.",
      "Keep tests independent, so each one sets up its own data and can run alone. And never ignore a failing test. Either the code is wrong or the test is, so fix one and run them again." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Many unit tests, fewer integration and end-to-end tests", "Every test case needs an expected result", "Automated tests catch regressions in seconds", "Good defect reports are reproducible and include evidence"],
      exercise: { title: "Test plan for one feature", studio: "Testing Studio", steps: ["Write five test cases for one user story, including two failure cases", "Execute them in Testing Studio and record results", "Write at least one automated unit test with node:test", "Log any defect with steps, expected vs actual and severity"] }, narration: [
      "To recap: build a pyramid with many fast unit tests, give every test case an expected result, let automated tests catch regressions, and report defects clearly with evidence.",
      "Your exercise: in Testing Studio, write five test cases for one feature, including two failure cases. Execute them, write at least one automated unit test, and log any defects you find." ] },
  ],
};
export default lesson;
