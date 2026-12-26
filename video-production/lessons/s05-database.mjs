const schema = `CREATE TABLE students (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE rooms (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL,
  seats INTEGER NOT NULL CHECK (seats > 0)
);

CREATE TABLE bookings (
  id         SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  room_id    INTEGER NOT NULL REFERENCES rooms(id),
  slot       TEXT NOT NULL,
  UNIQUE (room_id, slot)
);`;
const seed = `INSERT INTO students (name, email) VALUES
  ('Aisha', 'aisha@uni.edu'), ('Ben', 'ben@uni.edu');
INSERT INTO rooms (name, seats) VALUES ('Room A', 4), ('Room B', 8);
INSERT INTO bookings (student_id, room_id, slot) VALUES
  (1, 1, '10:00'), (2, 2, '10:00'), (2, 1, '14:00');`;
const join = `SELECT s.name AS student, r.name AS room, b.slot
FROM bookings b
JOIN students s ON s.id = b.student_id
JOIN rooms r    ON r.id = b.room_id
ORDER BY b.slot, r.name;`;
const dupe = `-- Room A is already booked at 10:00
INSERT INTO bookings (student_id, room_id, slot)
VALUES (2, 1, '10:00');`;

const lesson = {
  meta: {
    slug: "stage-05-database", stage: 5, title: "Database Design with SQL",
    description: "Model your data as tables, connect them with keys, and query them with SQL — run for real on PostgreSQL.",
    tagline: "Tables, keys and queries that keep your data correct.",
    objectives: ["Identify entities and attributes from requirements", "Use primary keys, foreign keys and constraints", "Insert and join data with SQL", "Let the database reject invalid data"],
    studio: { label: "Database Studio", href: "/playground/sql" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 5: database design. Your database is where the important facts of your application live, so its design matters.",
      "In this lesson you will turn requirements into entities, and use primary keys, foreign keys and constraints.",
      "Then you will insert and join data with SQL, and see how a good design makes the database reject invalid data for you." ] },
    { kind: "diagram", chapter: "Entities", heading: "From user stories to entities", nodes: [
      { id: "s", label: "students\nid · name · email", x: 40, y: 120, w: 240, h: 90, kind: "dark", step: 0 },
      { id: "b", label: "bookings\nid · student_id · room_id · slot", x: 400, y: 120, w: 340, h: 90, kind: "accent", step: 1 },
      { id: "r", label: "rooms\nid · name · seats", x: 860, y: 120, w: 240, h: 90, kind: "dark", step: 0 } ],
      edges: [ { from: "b", to: "s", label: "many → one", step: 1 }, { from: "b", to: "r", label: "many → one", step: 1 } ], narration: [
      "Start from your user stories. The nouns usually become entities: here, students and rooms. Their details become attributes, like a student's name and email.",
      "A booking connects one student to one room at one time slot. A student can make many bookings, and a room can have many bookings, so bookings sits in the middle and points to both." ] },
    { kind: "bullets", chapter: "Keys and constraints", heading: "Keys and constraints protect your data", items: [
      { icon: "PK", title: "Primary key", text: "Uniquely identifies each row, such as id." },
      { icon: "FK", title: "Foreign key", text: "Points to a row in another table, such as student_id." },
      { icon: "NN", title: "NOT NULL", text: "The value is required." },
      { icon: "UQ", title: "UNIQUE", text: "No duplicates, such as one account per email." },
      { icon: "CK", title: "CHECK", text: "A rule, such as seats must be more than zero." } ], revealAll: true, narration: [
      "Every table needs a primary key: a value that uniquely identifies each row. Foreign keys point from one table to a row in another, so a booking cannot refer to a student who does not exist.",
      "Constraints are rules the database enforces. NOT NULL makes a value required, UNIQUE prevents duplicates, and CHECK enforces a condition like seats must be more than zero. Rules in the database protect your data even if your application code has a bug." ] },
    { kind: "code", chapter: "Create the tables", heading: "The schema in SQL", file: "schema.sql", lang: "sql", code: schema,
      run: { type: "sql", setup: "", query: `${schema}\nSELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;`, expect: ["bookings", "rooms", "students"] },
      highlight: [[2, 3, 4], [10], [15, 16, 18]], narration: [
      "Here is the schema. Each table starts with an id column marked as the primary key. The students table requires a name and a unique email.",
      "The rooms table has a CHECK constraint, so a room can never have zero or negative seats.",
      "The bookings table has two foreign keys, and one more rule: the pair of room and slot must be unique, so a room cannot be double-booked. The output lists the three tables that PostgreSQL actually created." ] },
    { kind: "code", chapter: "Query with JOIN", heading: "Insert data and join the tables", file: "queries.sql", lang: "sql", code: `${seed}\n\n${join}`,
      run: { type: "sql", setup: `${schema}\n${seed}`, query: join, expect: ["Aisha", "Room B", "(3 rows)"] }, highlight: [[1, 2, 3, 4, 5], [7, 8, 9, 10, 11]], narration: [
      "Now we add two students, two rooms and three bookings. Notice that bookings store ids, not names. Each fact is stored once.",
      "To show readable results, we join the tables. JOIN matches each booking to its student and room by their ids. The table on the right is the real result from PostgreSQL: three bookings, sorted by time slot." ] },
    { kind: "code", chapter: "Invalid data", heading: "The database says no", file: "double-booking.sql", lang: "sql", code: dupe,
      run: { type: "sql", setup: `${schema}\n${seed}`, query: dupe.split("\n").slice(1).join("\n"), expect: ["duplicate key value violates unique constraint"] }, outputLabel: "Output · real PostgreSQL error", narration: [
      "What happens if someone tries to book Room A at ten o'clock again? Our unique constraint rejects it.",
      "This is the real error from PostgreSQL. Your backend can catch this error and show the student a friendly message, like this slot has just been taken." ] },
    { kind: "compare", chapter: "Good design habits", heading: "Design habits", left: { label: "Avoid", items: ["Storing the room name in every booking", "Comma-separated lists in one column", "Prices or dates stored as free text"] },
      right: { label: "Do instead", items: ["Store it once and reference it by id", "A separate table with one row per item", "Proper types: INTEGER, NUMERIC, DATE"] }, narration: [
      "A few habits keep your design clean. Avoid repeating the same information in many rows, avoid lists inside one column, and avoid storing numbers or dates as plain text.",
      "Instead, store each fact once and reference it by id, use a separate table for lists, and choose the correct data type. This is the idea behind database normalisation." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Nouns in your stories become entities and tables", "Primary keys identify rows; foreign keys connect tables", "Constraints let the database reject invalid data", "JOIN combines tables into readable results"],
      exercise: { title: "Design your project database", studio: "Database Studio", steps: ["List the entities and attributes from your user stories", "Draw an ERD in Diagram Studio with relationships", "Write CREATE TABLE statements with keys and constraints", "Insert sample data and test one JOIN and one invalid insert"] }, narration: [
      "To recap: entities become tables, primary keys identify rows, foreign keys connect tables, and constraints keep bad data out. JOIN brings it all together.",
      "Your exercise: list the entities in your project, draw the ERD, then write the tables in Database Studio. Insert sample data, run one JOIN, and try one invalid insert to prove your constraints work." ] },
  ],
};
export default lesson;
