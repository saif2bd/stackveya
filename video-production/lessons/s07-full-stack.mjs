const server = `import { createServer } from "node:http";

const PORT = process.env.PORT ?? __PORT__;
const rooms = [{ id: 1, name: "Room A", free: true }, { id: 2, name: "Room B", free: false }];

createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(\`<ul id="list"></ul>
<script>
  fetch("/api/rooms")
    .then(r => r.json())
    .then(rooms => {
      list.innerHTML = rooms.map(r => "<li>" + r.name + (r.free ? " — free" : " — booked") + "</li>").join("");
    });
</script>\`);
  }
  if (req.url === "/api/rooms") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(rooms));
  }
  res.writeHead(404).end();
}).listen(PORT);`;

const lesson = {
  meta: {
    slug: "stage-07-full-stack", stage: 7, title: "Full-Stack Integration",
    description: "Connect frontend, backend and database into one working application: request flow, environment variables, loading and error states.",
    tagline: "Frontend + backend + database, working as one.",
    objectives: ["Trace one request from the browser to the database and back", "Serve a page and an API from one server", "Handle loading, empty and error states", "Keep configuration and secrets in environment variables"],
    studio: { label: "API Studio", href: "/playground/api" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 7: full-stack integration. Until now you built the frontend, the database and the backend separately. Now you will connect them.",
      "You will trace one request from the browser to the database and back, and serve a page and an API from one server.",
      "You will also handle loading and error states, and keep configuration in environment variables." ] },
    { kind: "diagram", chapter: "One request, end to end", heading: "Following one click through the stack", nodes: [
      { id: "u", label: "Student", x: 0, y: 110, w: 110, h: 70, kind: "actor", step: 0 },
      { id: "f", label: "React page\nonClick → fetch", x: 170, y: 100, w: 220, h: 90, kind: "dark", step: 0 },
      { id: "a", label: "API route\nauth + validate", x: 470, y: 100, w: 220, h: 90, kind: "accent", step: 1 },
      { id: "d", label: "PostgreSQL\nINSERT booking", x: 770, y: 90, w: 220, h: 110, kind: "db", step: 2 } ],
      edges: [ { from: "u", to: "f", step: 0 }, { from: "f", to: "a", label: "POST JSON", step: 1 }, { from: "a", to: "d", label: "SQL", step: 2 }, { from: "d", to: "a", step: 3, color: "#A15F49" } ], narration: [
      "Let's follow one click. A student presses Book on the React page, and the click handler calls fetch.",
      "fetch sends a POST request with JSON to an API route. The route checks that the student is signed in and that the data is valid.",
      "Then the route runs an SQL insert in PostgreSQL. If the slot is already taken, the unique constraint rejects it.",
      "The result travels back the same way: database to API, API to the page, and the page updates what the student sees. Every full-stack feature follows this path." ] },
    { kind: "code", chapter: "Page + API together", heading: "One server: a page and an API", file: "server.mjs", lang: "js", code: server.replace("__PORT__", "3000"),
      highlight: [[3], [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [19, 20, 21, 22]], narration: [
      "Here is the smallest possible full-stack app, using only Node.js. Line three reads the port from an environment variable, with a default for local development.",
      "When the browser asks for the home page, the server returns HTML with a small script. That script calls our own API and fills in the list.",
      "And slash api slash rooms returns the room data as JSON. In your project, this data would come from the database you designed in Stage 5." ] },
    { kind: "code", chapter: "Page + API together", heading: "Proof that both parts answer", file: "requests", lang: "bash", code: `GET /api/rooms   → JSON for the frontend
GET /            → the HTML page with the fetch script`,
      run: { type: "http", server, requests: [{ path: "/api/rooms" }, { path: "/missing" }], expect: ["200 OK", "\"name\":\"Room A\"", "404 Not Found"] }, narration: [
      "We started this server and sent it real requests. The API returns 200 with both rooms as JSON, and an unknown path returns 404.",
      "In the next scene, we open the real page in a browser, so you can see the frontend calling this API." ] },
    { kind: "code", chapter: "Page + API together", heading: "The page in a real browser", file: "http://localhost:3000/", lang: "html", code: `<ul id="list"></ul>
<script>
  fetch("/api/rooms")
    .then(r => r.json())
    .then(rooms => { list.innerHTML = ... });
</script>`,
      run: { type: "httpPage", server: server.replace('<ul id="list">', '<ul id="list" style="font:22px system-ui">'), path: "/", waitFor: "Room B — booked", expect: ["Room A — free", "Room B — booked"] }, outputLabel: "Result", narration: [
      "This screenshot was taken from the running server in a real browser. The page loaded, its script called the API, and the list was filled in with the JSON response.",
      "Notice the separation: the server sends data, and the frontend decides how to display it." ] },
    { kind: "steps", chapter: "States", heading: "Design every state, not just success", items: [
      { title: "Loading", text: "Show a skeleton or spinner and disable buttons." },
      { title: "Empty", text: "Explain what to do: no rooms yet — add one." },
      { title: "Error", text: "Say what failed and offer Try again." },
      { title: "Success", text: "Show the data and confirm actions." } ], narration: [
      "Real networks are slow and sometimes fail, so design every state. While loading, show a placeholder and disable buttons so users do not click twice.",
      "When there is no data, show a helpful empty state that tells users what to do next.",
      "When a request fails, explain what went wrong in plain language and offer a way to try again.",
      "And on success, show the data and confirm what happened, like room booked for ten o'clock." ] },
    { kind: "bullets", chapter: "Configuration", heading: "Environment variables", items: [
      { icon: "1", title: "Different values per environment", text: "Local, preview and production databases are not the same." },
      { icon: "2", title: "Secrets stay on the server", text: "Database passwords and service keys never go to the browser." },
      { icon: "3", title: "Commit .env.example, not .env", text: "List the names your project needs, without values." } ], narration: [
      "Your app needs different settings in different places, such as a local database while developing and a production database when deployed. Environment variables hold these settings outside your code.",
      "Secrets, like database passwords and service keys, must stay on the server. In frameworks like Next.js, only variables you deliberately mark as public reach the browser.",
      "Commit a .env.example file that lists the variable names without values, and keep the real .env file out of Git." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Every feature follows: UI → API → database → API → UI", "The server validates; the frontend displays", "Handle loading, empty, error and success states", "Keep settings and secrets in environment variables"],
      exercise: { title: "Connect one feature end to end", studio: "API Studio", steps: ["Pick one user story and draw its request flow", "Build or mock its API endpoint and test it in API Studio", "Call it from your page with loading and error states", "Add the variables it needs to .env.example"] }, narration: [
      "To recap: every full-stack feature travels from the interface to the API, to the database, and back. The server validates, the frontend displays, and you design every state.",
      "Your exercise: choose one user story, draw its request flow, test its endpoint in API Studio, then call it from your page with proper loading and error states. Finish by documenting its environment variables in .env.example." ] },
  ],
};
export default lesson;
