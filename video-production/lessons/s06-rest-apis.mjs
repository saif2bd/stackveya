const server = `import { createServer } from "node:http";

const tasks = [{ id: 1, title: "Write user stories", done: true }];

const server = createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.method === "GET" && req.url === "/api/tasks") return send(200, tasks);
  if (req.method === "POST" && req.url === "/api/tasks") {
    let raw = "";
    req.on("data", c => (raw += c));
    req.on("end", () => {
      const { title } = JSON.parse(raw || "{}");
      if (!title) return send(400, { error: "title is required" });
      const task = { id: tasks.length + 1, title, done: false };
      tasks.push(task);
      send(201, task);
    });
    return;
  }
  send(404, { error: "Not found" });
});
server.listen(__PORT__);`;

const lesson = {
  meta: {
    slug: "stage-06-rest-apis", stage: 6, title: "Understanding REST APIs",
    description: "How a frontend talks to a backend: resources, HTTP methods, status codes and JSON, built and tested with a real Node.js server.",
    tagline: "Resources, methods, status codes and JSON — with a server you can run.",
    objectives: ["Explain what an API is and why the backend owns the data", "Match HTTP methods to create, read, update and delete", "Read status codes and JSON responses", "Build and test a small REST endpoint"],
    studio: { label: "API Studio", href: "/playground/api" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 6 of StackVeya. In this lesson you will learn how the frontend of a website talks to its backend, using a REST API.",
      "By the end, you will be able to explain what an API is, and match the HTTP methods to create, read, update and delete.",
      "You will also read status codes and JSON responses, and build and test a small endpoint yourself." ] },
    { kind: "diagram", chapter: "What is an API?", heading: "The frontend never touches the database directly", nodes: [
      { id: "b", label: "Browser\nReact frontend", x: 40, y: 150, w: 230, h: 90, kind: "dark", step: 0 },
      { id: "a", label: "API server\nrules + validation", x: 450, y: 150, w: 250, h: 90, kind: "accent", step: 1 },
      { id: "d", label: "Database\nPostgreSQL", x: 880, y: 140, w: 220, h: 110, kind: "db", step: 2 } ],
      edges: [ { from: "b", to: "a", label: "HTTP request", step: 1 }, { from: "a", to: "d", label: "SQL query", step: 2 } ],
      caption: "The API is the only door to the data, so it can check who is asking and what they are allowed to do.", narration: [
      "An API, or application programming interface, is a set of rules for how two programs talk. On the web, your browser runs the frontend.",
      "When the page needs data, it sends an HTTP request to an API server. The server checks the request, applies the rules, and decides what to do.",
      "Only the server talks to the database. This matters for security: users can change anything in their browser, but they cannot change the rules on your server." ] },
    { kind: "bullets", chapter: "What is an API?", heading: "REST in four ideas", items: [
      { icon: "R", title: "Resources", text: "Things your app manages — tasks, users, orders — each with a URL like /api/tasks." },
      { icon: "M", title: "Methods", text: "The HTTP verb says what to do with the resource." },
      { icon: "S", title: "Status codes", text: "A three-digit number tells the client what happened." },
      { icon: "J", title: "JSON", text: "Data travels as plain text that both sides can read." } ], narration: [
      "REST is a common style for designing web APIs. It starts with resources: the things your application manages, like tasks or users. Each resource has a URL.",
      "Next come methods. The HTTP method tells the server what you want to do with that resource.",
      "The server answers with a status code, a three-digit number that says what happened.",
      "And the data itself travels as JSON, a simple text format that JavaScript and almost every other language can read." ] },
    { kind: "steps", chapter: "Methods and status codes", heading: "HTTP methods map to CRUD", items: [
      { title: "GET", text: "Read: GET /api/tasks returns the list." },
      { title: "POST", text: "Create: POST /api/tasks adds a new task." },
      { title: "PATCH", text: "Update: PATCH /api/tasks/3 changes part of task 3." },
      { title: "DELETE", text: "Delete: DELETE /api/tasks/3 removes it." } ],
      note: "Use nouns in URLs (/api/tasks), not verbs (/api/getTasks). The method already carries the verb.", narration: [
      "Most features only need four operations, often called CRUD. To read data, the client sends a GET request.",
      "To create something new, it sends POST, with the new data in the request body.",
      "To change part of an existing item, it sends PATCH to that item's URL, which includes its id.",
      "And to remove an item, it sends DELETE. Notice that the URLs use nouns, like tasks. The method already says what action to take." ] },
    { kind: "bullets", chapter: "Methods and status codes", heading: "Status codes you will see every day", items: [
      { icon: "200", title: "200 OK", text: "The request worked and the body has the data." },
      { icon: "201", title: "201 Created", text: "A new resource was created." },
      { icon: "400", title: "400 Bad Request", text: "The client sent something invalid." },
      { icon: "401", title: "401 Unauthorized", text: "The user is not signed in." },
      { icon: "404", title: "404 Not Found", text: "That resource does not exist." },
      { icon: "500", title: "500 Server Error", text: "Something broke on the server." } ], revealAll: true, narration: [
      "Status codes are grouped by their first digit. Codes in the two hundreds mean success: 200 OK, or 201 Created after a POST.",
      "Codes in the four hundreds mean the client made a mistake. 400 means the data was invalid, 401 means the user is not signed in, and 404 means the resource does not exist.",
      "Codes in the five hundreds mean the server failed. A good API returns the most accurate code, so the frontend can show a helpful message." ] },
    { kind: "code", chapter: "Build an endpoint", heading: "A tiny task API in Node.js", file: "server.mjs", lang: "js", code: server.replace("__PORT__", "3000"),
      highlight: [[3], [10], [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22], [23]], narration: [
      "Let's build one. This file uses only Node.js, with no extra packages. Line three holds our tasks in memory, so you can focus on the API itself.",
      "Line ten handles GET requests to slash api slash tasks, and sends the list back with status 200.",
      "The POST branch reads the request body, checks that a title was sent, and returns 400 if it is missing. Otherwise it creates the task and replies with 201 Created.",
      "Any other request falls through to a 404 response. In a real project, the tasks would live in a database instead of an array." ] },
    { kind: "code", chapter: "Test the API", heading: "Real requests, real responses", file: "server.mjs → requests", lang: "js", code: `// Requests sent to the running server
GET  /api/tasks
POST /api/tasks  { "title": "Design the ERD" }
POST /api/tasks  { }
GET  /api/unknown`,
      run: { type: "http", server, requests: [ { path: "/api/tasks" }, { method: "POST", path: "/api/tasks", body: { title: "Design the ERD" } }, { method: "POST", path: "/api/tasks", body: {} }, { path: "/api/unknown" } ], expect: ["200 OK", "201 Created", "400 Bad Request", "404 Not Found", "\"title\":\"Design the ERD\""] },
      outputLabel: "Output · server started and requests actually sent", narration: [
      "Now we test it. These four requests were sent to the server you just saw, and the responses on the right are the real output, captured while recording this lesson.",
      "The GET returns 200 with one task. The first POST returns 201 and the new task, with id 2.",
      "The empty POST is rejected with 400 and a clear error message, and the unknown URL returns 404. Testing the failure cases is just as important as testing the happy path." ] },
    { kind: "code", chapter: "Call it from the frontend", heading: "Calling the API with fetch", file: "TaskList.jsx", lang: "js", code: `async function addTask(title) {
  const res = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error);
  }
  return res.json(); // the new task, with its id
}`, highlight: [[2, 3, 4, 5], [7, 8, 9]], narration: [
      "On the frontend, the browser's fetch function sends the request. We set the method to POST, say the body is JSON, and turn our object into text.",
      "Always check res dot ok before using the data. If the server returned an error code, we read its message and show it to the user instead of failing silently." ] },
    { kind: "compare", chapter: "Good API habits", heading: "Habits that make an API easy to use", left: { label: "Avoid", items: ["Verbs in URLs: /getTasks", "200 OK for every response", "Trusting data from the browser", "Secret keys in frontend code"] },
      right: { label: "Do instead", items: ["Nouns: GET /api/tasks", "Accurate codes: 201, 400, 404", "Validate every request on the server", "Keep secrets in server environment variables"] }, narration: [
      "Here are habits that separate a beginner API from a professional one. Avoid verbs in URLs, avoid returning 200 for errors, and never trust data just because it came from your own frontend.",
      "Instead, use nouns and methods, return accurate status codes, validate every request on the server, and keep secret keys in server environment variables, never in browser code." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["An API is the controlled door between frontend and data", "Resources have URLs; methods say what to do", "Status codes report success (2xx), client errors (4xx) and server errors (5xx)", "Test both the happy path and the failure cases"],
      exercise: { title: "Design a Bookings API", studio: "API Studio", steps: ["List the endpoints for a booking resource (GET, POST, PATCH, DELETE)", "Write the expected status code for each success and error case", "Send at least one valid and one invalid request in API Studio", "Record the responses as evidence for your PBL milestone"] }, narration: [
      "Let's recap. An API is the controlled door between your frontend and your data. Resources have URLs, methods say what to do, and status codes report what happened. And you should always test the failure cases too.",
      "Now it's your turn. Open API Studio and design a small bookings API. List its endpoints, write the expected status codes, send one valid and one invalid request, and save the responses as evidence for your project. See you in the next lesson." ] },
  ],
};
export default lesson;
