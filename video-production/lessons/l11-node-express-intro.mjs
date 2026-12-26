const core = `// hello.mjs — Node.js runs JavaScript outside the browser
import { readFile } from "node:fs/promises";
import { writeFile } from "node:fs/promises";

await writeFile("rooms.json", JSON.stringify([{ name: "Room A", seats: 4 }]));
const rooms = JSON.parse(await readFile("rooms.json", "utf8"));

console.log("Node version:", process.version);
console.log("First room:", rooms[0].name, "with", rooms[0].seats, "seats");`;
const app = `import express from "express";

const app = express();
app.use(express.json());

const rooms = [{ id: 1, name: "Room A", seats: 4 }];

// logging middleware
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.get("/api/rooms", (req, res) => res.json(rooms));

app.post("/api/rooms", (req, res) => {
  const { name, seats } = req.body;
  if (!name || !Number.isInteger(seats) || seats < 1) {
    return res.status(400).json({ error: "name and a positive seats number are required" });
  }
  const room = { id: rooms.length + 1, name, seats };
  rooms.push(room);
  res.status(201).json(room);
});

app.listen(__PORT__);`;

const lesson = {
  meta: {
    slug: "node-express-intro", stage: 6, title: "Introduction to Node.js and Express",
    description: "Run JavaScript on the server with Node.js, then build a small REST API with Express: routes, JSON, middleware and validation.",
    tagline: "JavaScript on the server, with a tidy Express API.",
    objectives: ["Explain what Node.js is", "Create an Express app with routes", "Use middleware for JSON and logging", "Validate input and return correct status codes"],
    studio: { label: "API Studio", href: "/playground/api" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will run JavaScript on the server with Node.js, and build a small API with Express, a minimal web framework for Node.",
      "You will create routes, use middleware for JSON and logging, and validate input.",
      "You will also return correct status codes, and test your API with real requests." ] },
    { kind: "code", chapter: "Node.js", heading: "Node.js: JavaScript outside the browser", file: "hello.mjs", lang: "js", code: core,
      run: { type: "node", expect: ["First room: Room A with 4 seats"] }, highlight: [[2, 3], [5, 6], [8, 9]], narration: [
      "Node.js runs JavaScript outside the browser. It has built-in modules that browsers do not have, such as fs for reading and writing files.",
      "Here we write a small JSON file and read it back, which a web page could never do directly on your disk.",
      "The output on the right is real: the Node version, and the room we read from the file. Servers use exactly these abilities to work with files, networks and databases." ] },
    { kind: "diagram", chapter: "Express", heading: "How Express handles a request", nodes: [
      { id: "r", label: "Request\nPOST /api/rooms", x: 0, y: 120, w: 220, h: 80, kind: "dark", step: 0 },
      { id: "m1", label: "express.json()\nparse body", x: 290, y: 120, w: 200, h: 80, kind: "soft", step: 1 },
      { id: "m2", label: "logger\nmiddleware", x: 560, y: 120, w: 180, h: 80, kind: "soft", step: 1 },
      { id: "h", label: "Route handler\nvalidate · respond", x: 810, y: 120, w: 240, h: 80, kind: "accent", step: 2 } ],
      edges: [ { from: "r", to: "m1", step: 1 }, { from: "m1", to: "m2", label: "next()", step: 1 }, { from: "m2", to: "h", label: "next()", step: 2 } ], narration: [
      "In Express, a request flows through a chain of functions.",
      "Middleware functions run first. express dot json turns the JSON body into a JavaScript object, and a logger can record each request. Each middleware calls next to pass the request on.",
      "Finally the route handler for that method and path runs. It validates the data and sends a response." ] },
    { kind: "code", chapter: "Build the API", heading: "An Express API for rooms", file: "server.mjs", lang: "js", code: app.replace("__PORT__", "3000"), notRunReason: "started and tested in the next scene",
      highlight: [[1, 3, 4], [8, 9, 10, 11, 12], [14], [16, 17, 18, 19, 20, 21, 22, 23, 24]], narration: [
      "Here is the API. We import Express, create the app, and add the JSON middleware.",
      "Our own middleware logs the method and URL of every request, then calls next.",
      "The GET route returns all rooms as JSON. res dot json sets the content type for us.",
      "The POST route validates the body: a name and a positive whole number of seats are required. Invalid data gets a 400 response; valid data creates the room and returns 201." ] },
    { kind: "code", chapter: "Test it", heading: "Testing the Express API", file: "requests", lang: "bash", code: `GET  /api/rooms
POST /api/rooms  { "name": "Room B", "seats": 8 }
POST /api/rooms  { "name": "Room C", "seats": -1 }`,
      run: { type: "http", requires: ["express"], server: app, requests: [{ path: "/api/rooms" }, { method: "POST", path: "/api/rooms", body: { name: "Room B", seats: 8 } }, { method: "POST", path: "/api/rooms", body: { name: "Room C", seats: -1 } }], expect: ["201 Created", "400 Bad Request"] }, narration: [
      "We started the Express server and sent three requests. The GET returns the existing room. The valid POST creates Room B and returns 201.",
      "The POST with minus one seats is rejected with 400 and a clear error message. Always test the invalid cases, not just the valid ones." ] },
    { kind: "compare", chapter: "Good habits", heading: "Express habits", left: { label: "Avoid", items: ["Trusting req.body without checks", "Sending error stack traces to users", "Hard-coded port and secrets"] },
      right: { label: "Do instead", items: ["Validate every field (e.g. with zod)", "Log details on the server; send a short message", "Read PORT and secrets from environment variables"] }, narration: [
      "Avoid trusting the request body without checks, sending stack traces to users, and hard-coding the port or secrets.",
      "Instead, validate every field, perhaps with a library like zod, log details on the server while sending users a short message, and read the port and secrets from environment variables, so the same code runs locally and in production." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "What does next() do?", text: "Passes the request to the next middleware or route." },
      { icon: "?", title: "Which status for invalid input?", text: "400 Bad Request, with a short message." },
      { icon: "?", title: "Why read PORT from the environment?", text: "The host decides the port in production." } ], narration: [
      "Let's check your understanding. What does next do inside middleware? It passes the request on to the next middleware or to the route handler. Forget it, and the request hangs.",
      "Which status code should invalid input get? 400 Bad Request, with a short message that tells the user what to fix.",
      "And why read the port from an environment variable? Because hosting platforms decide the port, so the same code can run on your laptop and in production." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Node.js runs JavaScript on the server", "Express routes map method + path to a handler", "Middleware runs in order and calls next()", "Validate input; return 200, 201, 400, 404 correctly"],
      exercise: { title: "Build one resource API", studio: "API Studio", steps: ["Create an Express app for one resource in your project", "Add GET and POST routes with validation", "Add a logging middleware", "Test valid and invalid requests in API Studio and save the results"] }, narration: [
      "To recap: Node.js runs JavaScript on the server, Express maps routes to handlers, middleware runs in order, and good APIs validate input and return correct status codes.",
      "Your exercise: build an Express API for one resource in your project with GET and POST routes, validation and logging. Then test both valid and invalid requests in API Studio and save the results." ] },
  ],
};
export default lesson;
