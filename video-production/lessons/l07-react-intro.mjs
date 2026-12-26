const card = `function RoomCard({ name, seats, free }) {
  return (
    <article className="room">
      <h2>{name}</h2>
      <p>{seats} seats</p>
      {free ? <button>Book</button> : <span>Booked</span>}
    </article>
  );
}

const rooms = [
  { id: 1, name: "Room A", seats: 4, free: true },
  { id: 2, name: "Room B", seats: 8, free: false },
];

function App() {
  return (
    <main>
      <h1>Study Rooms</h1>
      {rooms.map(r => <RoomCard key={r.id} {...r} />)}
    </main>
  );
}`;
const counter = `import { useState } from "react";

function SeatPicker({ max }) {
  const [seats, setSeats] = useState(1);
  return (
    <div>
      <p>Seats: {seats}</p>
      <button onClick={() => setSeats(s => s - 1)} disabled={seats === 1}>−</button>
      <button onClick={() => setSeats(s => s + 1)} disabled={seats === max}>+</button>
    </div>
  );
}

function App() { return <SeatPicker max={4} />; }`;

const lesson = {
  meta: {
    slug: "react-intro", stage: 4, title: "Introduction to React",
    description: "Build interfaces from components: JSX, props, rendering lists, conditional rendering and state with useState.",
    tagline: "Components, props and state — the React mental model.",
    objectives: ["Explain what a component is", "Pass data to components with props", "Render lists and conditional content", "Store changing values with useState"],
    studio: { label: "Code Studio", href: "/playground/code" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn React, a popular JavaScript library for building user interfaces from components.",
      "You will create components, pass data to them with props, and render lists and conditional content.",
      "Finally, you will store values that change, like a counter, using the useState hook." ] },
    { kind: "diagram", chapter: "Components", heading: "A page is a tree of components", nodes: [
      { id: "a", label: "App", x: 420, y: 0, w: 200, h: 64, kind: "dark", step: 0 },
      { id: "h", label: "Header", x: 80, y: 150, w: 200, h: 64, kind: "soft", step: 1 },
      { id: "l", label: "RoomList", x: 420, y: 150, w: 200, h: 64, kind: "soft", step: 1 },
      { id: "f", label: "Footer", x: 760, y: 150, w: 200, h: 64, kind: "soft", step: 1 },
      { id: "c1", label: "RoomCard\nRoom A", x: 300, y: 290, w: 200, h: 74, kind: "accent", step: 2 },
      { id: "c2", label: "RoomCard\nRoom B", x: 540, y: 290, w: 200, h: 74, kind: "accent", step: 2 } ],
      edges: [ { from: "a", to: "h", step: 1 }, { from: "a", to: "l", step: 1 }, { from: "a", to: "f", step: 1 }, { from: "l", to: "c1", step: 2 }, { from: "l", to: "c2", step: 2 } ], narration: [
      "In React, you build the page from components. A component is a function that returns a piece of the interface. At the top is App.",
      "App is made of smaller components: a header, a room list and a footer.",
      "And the room list uses the same RoomCard component twice, with different data. Write it once, reuse it everywhere." ] },
    { kind: "code", chapter: "Props and lists", heading: "Props, lists and conditions", file: "App.jsx", lang: "js", code: card,
      run: { type: "jsx", render: "App", css: "body{font-family:system-ui;padding:18px;background:#F4EEE7;color:#1D2D40}.room{background:#fff;border-radius:12px;padding:12px 16px;margin:10px 0}h2{margin:0 0 4px;font-size:20px}p{margin:0 0 8px}button{background:#A15F49;color:#fff;border:0;border-radius:8px;padding:6px 14px}span{color:#5E5B57;font-weight:600}", expect: ["<h2>Room A</h2>", "<button>Book</button>", "<span>Booked</span>"] }, outputLabel: "Result",
      highlight: [[1, 2, 3, 4, 5, 6, 7, 8], [6], [20]], narration: [
      "This is JSX: HTML-like syntax inside JavaScript. RoomCard receives props, which are its inputs: the name, the number of seats, and whether it is free. Curly braces insert JavaScript values into the markup.",
      "Line six shows conditional rendering. If the room is free, show a Book button; otherwise show the word Booked.",
      "In App, we turn the rooms array into cards with map. Each item needs a unique key, so React can track it. On the right is the real HTML that React produced, rendered in Chromium." ] },
    { kind: "code", chapter: "State", heading: "State with useState", file: "SeatPicker.jsx", lang: "js", code: counter,
      run: { type: "jsx", render: "App", show: "html", expect: ["<p>Seats: 1</p>", "<button disabled=\"\">−</button>"] }, outputLabel: "Output · first render, HTML from react-dom/server", highlight: [[4], [8, 9], [8, 9]], narration: [
      "Props come from the parent. State is data a component owns and changes over time. useState returns the current value and a function to update it. We start with one seat.",
      "Each button calls setSeats. When state changes, React re-renders the component with the new value, so you never update the page by hand.",
      "The output shows the real HTML of the first render. Seats is one, so the minus button is disabled. Clicking plus would re-render with two. Try it yourself in Code Studio." ] },
    { kind: "steps", chapter: "Thinking in React", heading: "Thinking in React", items: [
      { title: "Break the design into components", text: "Draw boxes around each repeated or self-contained part." },
      { title: "Build a static version", text: "Props only, with sample data." },
      { title: "Find the minimal state", text: "What changes over time? What can be calculated?" },
      { title: "Decide where state lives", text: "In the closest common parent of the components that need it." } ], narration: [
      "When you start a new screen, follow four steps. First, take your wireframe and draw a box around each part that repeats or does one job. Each box becomes a component.",
      "Second, build a static version with props and sample data only. No state yet, so it is easy to check that everything displays correctly.",
      "Third, find the minimal state: only values that change over time and cannot be calculated from other values. For example, the number of free rooms can be calculated, so it is not state.",
      "Fourth, put each piece of state in the closest parent that all components needing it share, and pass it down as props. Data flows down; events flow up through callback props." ] },
    { kind: "compare", chapter: "Good habits", heading: "React habits", left: { label: "Avoid", items: ["One giant component", "Changing state directly: seats++", "Using the array index as a key when items can change"] },
      right: { label: "Do instead", items: ["Small components with one job", "Always use the setter: setSeats(s => s + 1)", "Use a stable id as the key"] }, narration: [
      "Avoid one giant component that does everything. Split it into small components with one job each.",
      "Never change state directly; always use the setter function. And give list items a stable key, like a database id, rather than their position in the array." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Components are functions that return UI", "Props pass data down; JSX inserts values with { }", "map renders lists; conditions choose what to show", "useState stores values that change and triggers re-renders"],
      exercise: { title: "Build a component for your project", studio: "Code Studio", steps: ["Pick a repeated element in your design, such as a card", "Write it as a component with at least three props", "Render a list of them with map and stable keys", "Add one piece of state, such as a favourite toggle"] }, narration: [
      "To recap: components are functions that return interface, props pass data in, map renders lists, and useState stores values that change.",
      "Your exercise: choose a repeated element from your design, build it as a component with three props, render a list of them, and add one piece of state, such as a favourite toggle." ] },
  ],
};
export default lesson;
