const schema = `CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE
);
-- many-to-many: a junction table
CREATE TABLE enrolments (
  student_id INTEGER REFERENCES students(id),
  course_id  INTEGER REFERENCES courses(id),
  PRIMARY KEY (student_id, course_id)
);`;
const data = `INSERT INTO students (name) VALUES ('Aisha'), ('Ben');
INSERT INTO courses (code) VALUES ('CS201'), ('CS205');
INSERT INTO enrolments VALUES (1, 1), (1, 2), (2, 1);`;
const q = `SELECT c.code, COUNT(*) AS students
FROM enrolments e
JOIN courses c ON c.id = e.course_id
GROUP BY c.code
ORDER BY c.code;`;

const lesson = {
  meta: {
    slug: "create-erd", stage: 5, title: "Creating an ERD",
    description: "Draw an entity-relationship diagram: entities, attributes, keys and cardinality — then turn it into working tables.",
    tagline: "Draw your data before you build it.",
    objectives: ["Identify entities and attributes", "Read and draw one-to-many and many-to-many relationships", "Mark primary and foreign keys", "Turn an ERD into SQL tables"],
    studio: { label: "Diagram Studio", href: "/playground/diagrams?kind=erd&exercise=1" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will create an entity-relationship diagram, or ERD: a picture of the data your application stores and how it connects.",
      "You will identify entities and attributes, and read and draw one-to-many and many-to-many relationships.",
      "Then you will mark the keys, and turn the diagram into real tables." ] },
    { kind: "bullets", chapter: "Building blocks", heading: "Three building blocks", items: [
      { icon: "E", title: "Entity", text: "A thing you store many of: Student, Course, Booking." },
      { icon: "A", title: "Attribute", text: "A detail of the entity: name, email, course code." },
      { icon: "R", title: "Relationship", text: "How entities connect: a student enrols in courses." } ], narration: [
      "An ERD has three building blocks. An entity is a kind of thing you store many of, like students or courses. It becomes a table.",
      "Attributes are the details you store about each entity, like a student's name. They become columns.",
      "Relationships describe how entities connect, for example, a student enrols in courses." ] },
    { kind: "diagram", chapter: "Cardinality", heading: "One-to-many", nodes: [
      { id: "l", label: "Lecturer\nid (PK) · name", x: 60, y: 110, w: 260, h: 90, kind: "dark", step: 0 },
      { id: "c", label: "Course\nid (PK) · code · lecturer_id (FK)", x: 640, y: 110, w: 380, h: 90, kind: "accent", step: 1 } ],
      edges: [ { from: "l", to: "c", label: "1 teaches many", step: 1 } ], narration: [
      "Cardinality says how many of one entity relate to another. Here, one lecturer teaches many courses, but each course has one lecturer.",
      "In a one-to-many relationship, the foreign key goes on the many side. So the course table gets a lecturer id column pointing to the lecturer." ] },
    { kind: "diagram", chapter: "Cardinality", heading: "Many-to-many needs a junction table", nodes: [
      { id: "s", label: "Student\nid (PK) · name", x: 0, y: 110, w: 250, h: 90, kind: "dark", step: 0 },
      { id: "e", label: "Enrolment\nstudent_id (FK) · course_id (FK)", x: 390, y: 110, w: 340, h: 90, kind: "accent", step: 1 },
      { id: "c", label: "Course\nid (PK) · code", x: 870, y: 110, w: 250, h: 90, kind: "dark", step: 0 } ],
      edges: [ { from: "e", to: "s", label: "many → 1", step: 1 }, { from: "e", to: "c", label: "many → 1", step: 1 } ], narration: [
      "A student takes many courses, and a course has many students. That is many-to-many, and a relational database cannot store it with a single foreign key.",
      "The solution is a junction table, here called enrolment. Each row links one student to one course. One many-to-many becomes two one-to-many relationships, and the junction table can also hold details like the grade." ] },
    { kind: "code", chapter: "From ERD to SQL", heading: "The ERD as tables", file: "schema.sql", lang: "sql", code: schema,
      run: { type: "sql", setup: "", query: `${schema}\nSELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1;`, expect: ["enrolments", "students"] }, highlight: [[1, 2, 3, 4, 5, 6, 7, 8], [10, 11, 12, 13, 14]], narration: [
      "Now we turn the diagram into SQL. Each entity becomes a table with a primary key.",
      "The junction table has two foreign keys, and together they form its primary key, so the same student cannot be enrolled in the same course twice. The output shows PostgreSQL created all three tables." ] },
    { kind: "code", chapter: "From ERD to SQL", heading: "Query across the relationship", file: "report.sql", lang: "sql", code: `${data}\n\n${q}`,
      run: { type: "sql", setup: `${schema}\n${data}`, query: q, expect: ["CS201 │ 2", "CS205 │ 1"] }, highlight: [[1, 2, 3], [5, 6, 7, 8, 9]], narration: [
      "We add two students, two courses and three enrolments. Aisha takes both courses; Ben takes one.",
      "Then we count students per course by joining through the junction table. The real result: two students in CS201 and one in CS205. Your ERD and your data agree." ] },
    { kind: "bullets", chapter: "Common mistakes", heading: "ERD mistakes to avoid", items: [
      { icon: "1", title: "Lists inside one attribute", text: "\u201ccourses: CS201, CS205\u201d belongs in a junction table." },
      { icon: "2", title: "Foreign key on the wrong side", text: "In one-to-many, the key goes on the many side." },
      { icon: "3", title: "Missing cardinality", text: "Every line needs its 1 and many ends marked." },
      { icon: "4", title: "Calculated values stored as columns", text: "Counts and totals can usually be queried instead." } ], narration: [
      "Watch out for four common mistakes. The first is storing a list inside one attribute, such as all of a student's courses in one text column. You cannot query or protect that properly; use a junction table.",
      "The second is putting the foreign key on the wrong side. In one-to-many relationships, it always goes on the many side.",
      "The third is drawing lines without cardinality. Every relationship needs its one and many ends marked, or developers will guess.",
      "And the fourth is storing values you can calculate, like the number of students in a course. Query them instead, so they can never be out of date." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "A lecturer teaches many courses. Where is the foreign key?", text: "On courses: lecturer_id." },
      { icon: "?", title: "Students and clubs: what do you need?", text: "A junction table, such as memberships." },
      { icon: "?", title: "Why a composite primary key on enrolments?", text: "No duplicate enrolment of the same student." } ], narration: [
      "Let's check your understanding. One lecturer teaches many courses. Where does the foreign key go? On the course table, as lecturer id, because that is the many side.",
      "Students can join many clubs, and clubs have many students. What do you need? A junction table, for example memberships, with a student id and a club id.",
      "And why does the enrolments table use both ids together as its primary key? So the same student can never be enrolled in the same course twice." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Entities → tables, attributes → columns", "One-to-many: the foreign key goes on the many side", "Many-to-many: add a junction table", "Check your ERD by building it and querying it"],
      exercise: { title: "Draw your project ERD", studio: "Diagram Studio", steps: ["List the entities from your user stories", "Draw them in Diagram Studio with attributes and keys", "Mark every relationship's cardinality; add junction tables", "Build the tables in Database Studio and run one JOIN"] }, narration: [
      "To recap: entities become tables and attributes become columns. In one-to-many relationships the foreign key goes on the many side, and many-to-many needs a junction table.",
      "Your exercise: open Diagram Studio's guided ERD exercise, then draw your own project's ERD with keys and cardinality. Build it in Database Studio and run one JOIN to prove it works." ] },
  ],
};
export default lesson;
