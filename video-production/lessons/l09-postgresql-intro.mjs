const setup = `CREATE TABLE rooms (id SERIAL PRIMARY KEY, name TEXT NOT NULL, seats INTEGER NOT NULL, floor INTEGER NOT NULL);
INSERT INTO rooms (name, seats, floor) VALUES ('Room A', 4, 1), ('Room B', 8, 1), ('Room C', 2, 2), ('Room D', 12, 3);
CREATE TABLE bookings (id SERIAL PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), slot TEXT NOT NULL, booked_on DATE NOT NULL);
INSERT INTO bookings (room_id, slot, booked_on) VALUES (1,'10:00','2027-03-01'),(1,'14:00','2027-03-01'),(2,'10:00','2027-03-01'),(4,'09:00','2027-03-02');`;
const q1 = `SELECT name, seats
FROM rooms
WHERE seats >= 4
ORDER BY seats DESC;`;
const q2 = `UPDATE rooms SET seats = 6 WHERE name = 'Room A';
DELETE FROM bookings WHERE slot = '14:00';
SELECT r.name, r.seats, COUNT(b.id) AS bookings
FROM rooms r
LEFT JOIN bookings b ON b.room_id = r.id
GROUP BY r.id, r.name, r.seats
ORDER BY r.name;`;

const lesson = {
  meta: {
    slug: "postgresql-intro", stage: 5, title: "Understanding PostgreSQL",
    description: "Learn the SQL you need every day — SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE and GROUP BY — run on a real PostgreSQL engine.",
    tagline: "The everyday SQL behind every web app.",
    objectives: ["Describe what PostgreSQL is and where it runs", "Filter and sort rows with SELECT, WHERE and ORDER BY", "Change data safely with INSERT, UPDATE and DELETE", "Summarise data with COUNT and GROUP BY"],
    studio: { label: "Database Studio", href: "/playground/sql" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn PostgreSQL, a powerful open-source relational database used by many web applications, including those built on Supabase.",
      "You will filter and sort rows, and change data safely with insert, update and delete.",
      "Then you will summarise data with COUNT and GROUP BY. Every query in this lesson was run on a real PostgreSQL engine while recording." ] },
    { kind: "diagram", chapter: "What PostgreSQL is", heading: "Where PostgreSQL fits", nodes: [
      { id: "app", label: "Your backend\nNode.js / Supabase client", x: 0, y: 110, w: 260, h: 90, kind: "dark", step: 0 },
      { id: "pg", label: "PostgreSQL server\ntables · rules · queries", x: 420, y: 95, w: 280, h: 120, kind: "db", step: 1 },
      { id: "host", label: "Hosted by\nSupabase · Neon · your own server", x: 860, y: 110, w: 260, h: 90, kind: "soft", step: 2 } ],
      edges: [ { from: "app", to: "pg", label: "SQL", step: 1 }, { from: "host", to: "pg", dashed: true, label: "runs", step: 2 } ], narration: [
      "Your backend sends questions and changes to the database as SQL, the structured query language.",
      "The PostgreSQL server stores your tables, enforces your rules, such as keys and constraints, and runs the queries efficiently.",
      "It can run on your own computer, or on a managed service like Supabase or Neon, which handle backups and hosting for you." ] },
    { kind: "code", chapter: "Reading data", heading: "SELECT with WHERE and ORDER BY", file: "query.sql", lang: "sql", code: q1,
      run: { type: "sql", setup, query: q1, expect: ["Room D", "(3 rows)"] }, highlight: [[1, 2], [3], [4]], narration: [
      "SELECT chooses the columns you want, and FROM names the table. Here we want the name and the number of seats from the rooms table.",
      "WHERE filters the rows. We only want rooms with at least four seats.",
      "And ORDER BY sorts the result, largest first. The real result on the right has three rooms. Room C, with two seats, was filtered out." ] },
    { kind: "bullets", chapter: "Changing data", heading: "Changing data safely", items: [
      { icon: "I", title: "INSERT INTO … VALUES", text: "Adds new rows." },
      { icon: "U", title: "UPDATE … SET … WHERE", text: "Changes rows that match the condition." },
      { icon: "D", title: "DELETE FROM … WHERE", text: "Removes rows that match the condition." },
      { icon: "!", title: "Forgot WHERE?", text: "Every row changes. Run the SELECT with the same WHERE first." } ], narration: [
      "INSERT adds new rows, UPDATE changes existing rows, and DELETE removes them.",
      "Update and delete use WHERE to choose which rows are affected.",
      "Here is the golden rule: if you forget WHERE, every row in the table is changed or deleted. Before running an update or delete, run a SELECT with the same WHERE clause to see exactly which rows it will affect." ] },
    { kind: "code", chapter: "Changing data", heading: "UPDATE, DELETE, then summarise", file: "changes.sql", lang: "sql", code: q2,
      run: { type: "sql", setup, query: q2, expect: ["Room A │ 6     │ 1", "(4 rows)"] }, highlight: [[1], [2], [3, 4, 5, 6, 7]], narration: [
      "First, we update Room A to six seats. The WHERE clause makes sure only Room A changes.",
      "Then we delete the bookings at two o'clock in the afternoon.",
      "Finally, we count bookings per room. LEFT JOIN keeps rooms with no bookings, and GROUP BY makes one row per room. The real output shows Room A now has six seats and one booking, and Room C has none." ] },
    { kind: "compare", chapter: "Good habits", heading: "PostgreSQL habits", left: { label: "Avoid", items: ["SELECT * in application code", "Building SQL by joining strings with user input", "Running changes directly on production"] },
      right: { label: "Do instead", items: ["Select only the columns you need", "Parameterised queries or a client library", "Test on local or a disposable database first"] }, narration: [
      "Avoid SELECT star in application code; select only the columns you need.",
      "Never build SQL by joining strings with user input, because that allows SQL injection attacks. Use parameterised queries or a client library.",
      "And test changes on a local or disposable database before touching production." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "What happens if UPDATE has no WHERE?", text: "Every row in the table changes." },
      { icon: "?", title: "Why use LEFT JOIN in the report?", text: "To keep rooms that have no bookings." },
      { icon: "?", title: "How do you stop SQL injection?", text: "Parameterised queries, never string joining." } ], narration: [
      "Let's check your understanding. What happens if an UPDATE has no WHERE clause? Every row in the table changes. That is why you run a SELECT with the same WHERE first.",
      "Why did the report use LEFT JOIN instead of JOIN? To keep rooms that have no bookings, so Room C still appears with a count of zero.",
      "And how do you stop SQL injection? Use parameterised queries or a client library. Never build SQL by joining strings with user input." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["SELECT … FROM … WHERE … ORDER BY reads data", "INSERT, UPDATE and DELETE change data — always with WHERE", "JOIN and GROUP BY summarise related tables", "Parameterised queries prevent SQL injection"],
      exercise: { title: "Ten queries for your project", studio: "Database Studio", steps: ["Create your project's tables with sample data", "Write five SELECT queries your pages will need", "Write one UPDATE and one DELETE, checking each WHERE with SELECT first", "Write one GROUP BY report, such as bookings per room"] }, narration: [
      "To recap: SELECT with WHERE and ORDER BY reads data, insert, update and delete change it, JOIN and GROUP BY summarise it, and parameters keep it safe.",
      "Your exercise: in Database Studio, create your project tables with sample data, then write the queries your pages will need, including one update, one delete, and one GROUP BY report." ] },
  ],
};
export default lesson;
