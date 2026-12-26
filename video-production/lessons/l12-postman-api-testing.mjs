const server = `import { createServer } from "node:http";
const bookings = [];
createServer((req, res) => {
  const send = (s, b) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(b)); };
  if (req.method === "POST" && req.url === "/api/bookings") {
    let raw = ""; req.on("data", c => (raw += c));
    req.on("end", () => {
      const { room, slot } = JSON.parse(raw || "{}");
      if (!room || !/^\\d{2}:\\d{2}$/.test(slot ?? "")) return send(400, { error: "room and slot (HH:MM) are required" });
      if (bookings.some(b => b.room === room && b.slot === slot)) return send(409, { error: "slot already booked" });
      const booking = { id: bookings.length + 1, room, slot }; bookings.push(booking); send(201, booking);
    });
    return;
  }
  send(404, { error: "Not found" });
}).listen(__PORT__);`;
const tests = `// The same checks as a Node.js script, run against the real server
import assert from "node:assert/strict";
const base = process.env.BASE_URL;
const post = body => fetch(base + "/api/bookings", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

let res = await post({ room: "A", slot: "10:00" });
assert.equal(res.status, 201);
assert.equal((await res.json()).slot, "10:00");
console.log("✓ creates a booking (201)");

res = await post({ room: "A", slot: "10:00" });
assert.equal(res.status, 409);
console.log("✓ rejects a double booking (409)");

res = await post({ room: "A", slot: "ten" });
assert.equal(res.status, 400);
console.log("✓ rejects an invalid slot (400)");`;
const pm = `pm.test("Status is 201", () => {
  pm.response.to.have.status(201);
});
pm.test("Returns the booked slot", () => {
  const body = pm.response.json();
  pm.expect(body.slot).to.eql("10:00");
});`;

const lesson = {
  meta: {
    slug: "postman-api-testing", stage: 6, title: "Testing APIs Using Postman",
    description: "Test APIs like a professional: requests, environments, collections and automated assertions in Postman, with the same checks proved against a real server.",
    tagline: "Requests, environments and assertions you can rerun.",
    objectives: ["Send requests with methods, headers and JSON bodies", "Use environments and variables for base URLs", "Group requests into collections", "Write assertions for status codes and response data"],
    studio: { label: "API Studio", href: "/playground/api" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will test APIs the way professional teams do, using Postman, a popular API client, and the same ideas in StackVeya's API Studio.",
      "You will send requests with methods, headers and JSON bodies, and use environments and variables.",
      "Then you will organise requests into collections, and write assertions that check every response automatically." ] },
    { kind: "bullets", chapter: "Anatomy of a request", heading: "What you set in an API client", items: [
      { icon: "M", title: "Method + URL", text: "POST {{baseUrl}}/api/bookings" },
      { icon: "H", title: "Headers", text: "Content-Type: application/json, Authorization when needed." },
      { icon: "B", title: "Body", text: "Raw JSON: { \"room\": \"A\", \"slot\": \"10:00\" }" },
      { icon: "R", title: "Response", text: "Status code, time, headers and body." } ], narration: [
      "Every request has a method and a URL. Notice the double curly braces around base URL. That is a variable, which we will come back to.",
      "Headers carry extra information. For JSON bodies, the content type header is application slash json, and authenticated APIs need an authorisation header.",
      "The body carries the data, written as raw JSON.",
      "And the response shows the status code, how long it took, the headers and the body. Always read the status code first." ] },
    { kind: "diagram", chapter: "Environments", heading: "One collection, many environments", nodes: [
      { id: "c", label: "Collection\nBookings API", x: 380, y: 0, w: 280, h: 80, kind: "dark", step: 0 },
      { id: "l", label: "Local\nbaseUrl = http://localhost:3000", x: 0, y: 200, w: 340, h: 80, kind: "soft", step: 1 },
      { id: "p", label: "Preview\nbaseUrl = https://preview…", x: 390, y: 200, w: 300, h: 80, kind: "soft", step: 1 },
      { id: "s", label: "Production\nread-only checks only", x: 740, y: 200, w: 300, h: 80, kind: "accent", step: 2 } ],
      edges: [ { from: "c", to: "l", step: 1 }, { from: "c", to: "p", step: 1 }, { from: "c", to: "s", step: 2 } ], narration: [
      "A collection groups related requests, such as everything in your bookings API, so the whole team can share and rerun them.",
      "Environments store variables like the base URL. Switch from local to preview, and every request in the collection points to the new server without editing a single URL.",
      "Be careful with production. Run only safe, read-only checks there, and never store real secrets in a shared collection." ] },
    { kind: "code", chapter: "Assertions", heading: "Postman test scripts", file: "Tests tab (Postman)", lang: "js", code: pm, notRunReason: "runs inside Postman; the next scene runs the same checks", highlight: [[1, 2, 3], [4, 5, 6, 7]], narration: [
      "In Postman, each request has a scripts area where you can write tests in JavaScript. pm dot test names a check, and the expectation inside must pass.",
      "This second test reads the JSON body and checks that the booked slot is ten o'clock. Postman runs these checks every time you send the request. This snippet runs inside Postman, so in the next scene we prove the same checks against a real server." ] },
    { kind: "code", chapter: "Assertions", heading: "The same checks, run for real", file: "api.test.mjs", lang: "js", code: tests,
      run: { type: "bash", files: { "server.mjs": server.replace("__PORT__", "process.env.PORT"), "api.test.mjs": tests }, commands: [{ show: null, run: "PORT=4123 node server.mjs >/dev/null 2>&1 & echo $! > pid; sleep 0.6" }, { show: "BASE_URL=http://localhost:4123 node api.test.mjs", run: "BASE_URL=http://127.0.0.1:4123 node api.test.mjs" }, { show: null, run: "kill $(cat pid)" }], expect: ["✓ creates a booking (201)", "✓ rejects a double booking (409)", "✓ rejects an invalid slot (400)"] },
      highlight: [[3, 4, 5, 6], [8, 9, 10, 11], [13, 14, 15, 17, 18, 19]], narration: [
      "Here are the same kinds of checks in a plain Node.js script, which we ran against a real bookings server. The base URL comes from an environment variable, just like a Postman environment.",
      "The first request books Room A at ten. We assert the status is 201 and the slot is correct.",
      "Then we try the same slot again and expect 409 Conflict, and send an invalid time and expect 400. All three checks passed in the real run on the right." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "Why use {{baseUrl}}?", text: "Switch servers without editing every request." },
      { icon: "?", title: "Which status for a double booking?", text: "409 Conflict." },
      { icon: "?", title: "What belongs in a shared collection?", text: "Requests and tests — never real secrets." } ], narration: [
      "Let's check your understanding. Why use a base URL variable? So you can switch between local, preview and production servers without editing every request.",
      "Which status code did our API return for a double booking? 409 Conflict, which means the request clashes with the current state of the data.",
      "And what belongs in a shared collection? Requests, examples and tests. Never real passwords, tokens or API keys." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["A request = method, URL, headers and body", "Environments hold variables like {{baseUrl}}", "Collections make tests shareable and repeatable", "Assertions check status codes and data automatically"],
      exercise: { title: "Create a test collection", studio: "API Studio", steps: ["Create a collection for one resource of your API", "Add a baseUrl variable for local and preview environments", "Write requests for one success and two failure cases", "Add assertions for status and body; save the run results as evidence"] }, narration: [
      "To recap: a request has a method, URL, headers and body. Environments hold variables, collections make tests repeatable, and assertions check responses automatically.",
      "Your exercise: create a collection for one resource of your API, with environments for local and preview. Add one success and two failure requests, write assertions, and save the results as evidence. You can practise each request first in API Studio." ] },
  ],
};
export default lesson;
