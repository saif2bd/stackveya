const settings = `{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.tabSize": 2,
  "files.autoSave": "onFocusChange",
  "editor.codeActionsOnSave": { "source.fixAll.eslint": "explicit" }
}`;
const ext = `{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss"
  ]
}`;

const lesson = {
  meta: {
    slug: "vscode-setup", stage: 3, title: "Setting Up VS Code",
    description: "Set up Visual Studio Code for web projects: the interface, essential extensions, shared team settings, the terminal and debugging.",
    tagline: "A tidy editor setup the whole team can share.",
    objectives: ["Find your way around the VS Code interface", "Install essential extensions for web projects", "Share editor settings with your team", "Use the integrated terminal and search"],
    studio: { label: "Code Studio", href: "/playground/code" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will set up Visual Studio Code, usually called VS Code, for web development.",
      "You will learn your way around the interface and install a few essential extensions.",
      "Then you will share editor settings with your team, and use the integrated terminal and search." ] },
    { kind: "diagram", chapter: "The interface", heading: "The VS Code window", nodes: [
      { id: "ab", label: "Activity\nbar", x: 0, y: 0, w: 90, h: 330, kind: "dark", step: 0 },
      { id: "sb", label: "Side bar\nExplorer · Search · Git", x: 110, y: 0, w: 230, h: 330, kind: "soft", step: 0 },
      { id: "ed", label: "Editor\nyour open files, side by side", x: 360, y: 0, w: 640, h: 210, step: 1 },
      { id: "pn", label: "Panel\nTerminal · Problems · Output", x: 360, y: 230, w: 640, h: 100, kind: "accent", step: 2 } ], narration: [
      "On the far left is the activity bar. It switches the side bar between the Explorer for files, Search, Source Control for Git, and Extensions.",
      "The editor takes the centre. You can open files side by side to compare them.",
      "At the bottom is the panel, with the integrated terminal and the Problems list, where errors from tools like ESLint appear." ] },
    { kind: "bullets", chapter: "Extensions", heading: "Essential extensions", items: [
      { icon: "E", title: "ESLint", text: "Underlines likely bugs and bad patterns while you type." },
      { icon: "P", title: "Prettier", text: "Formats code consistently on save." },
      { icon: "T", title: "Tailwind CSS IntelliSense", text: "Autocompletes Tailwind classes, if you use Tailwind." },
      { icon: "!", title: "Install with care", text: "Prefer well-known publishers; fewer is better." } ], narration: [
      "Start with a small set of extensions. ESLint underlines likely bugs while you type.",
      "Prettier formats your code consistently every time you save.",
      "If your project uses Tailwind, its IntelliSense extension autocompletes class names.",
      "Extensions can run code on your computer, so install only what you need, from well-known publishers." ] },
    { kind: "code", chapter: "Team settings", heading: "Shared settings in .vscode/settings.json", file: ".vscode/settings.json", lang: "js", code: settings,
      run: { type: "node", code: `const s = JSON.parse(${JSON.stringify(settings)});\nconsole.log("Valid JSON with", Object.keys(s).length, "settings:");\nfor (const k of Object.keys(s)) console.log(" -", k);`, expect: ["Valid JSON with 5 settings", "editor.formatOnSave"] }, outputLabel: "Output · file parsed and checked", highlight: [[2, 3], [4, 5], [6]], narration: [
      "Put shared settings in a .vscode folder inside your project, and commit it. Then everyone on the team formats code the same way. These two lines turn on format on save, using Prettier.",
      "We use two spaces for indentation, and save automatically when you switch away from a file.",
      "This line asks ESLint to fix what it safely can whenever you save. On the right, we parsed the file to prove it is valid JSON: a missing comma here would silently break your settings." ] },
    { kind: "code", chapter: "Team settings", heading: "Recommend extensions to teammates", file: ".vscode/extensions.json", lang: "js", code: ext,
      run: { type: "node", code: `const e = JSON.parse(${JSON.stringify(ext)});\nconsole.log(e.recommendations.length, "recommended extensions:", e.recommendations.join(", "));`, expect: ["3 recommended extensions"] }, outputLabel: "Output · file parsed and checked", narration: [
      "A second file, extensions.json, lists recommended extensions by their identifiers. When a teammate opens the project, VS Code offers to install them.",
      "Again, we checked that the file is valid. This is a simple way to give a new teammate the same setup in one click." ] },
    { kind: "bullets", chapter: "Daily workflow", heading: "Shortcuts worth learning first", items: [
      { icon: "⌘P", title: "Quick Open", text: "Ctrl+P (Cmd+P on Mac): jump to any file by name." },
      { icon: "⇧P", title: "Command Palette", text: "Ctrl+Shift+P: run any command by typing its name." },
      { icon: "`", title: "Terminal", text: "Ctrl+` opens the integrated terminal." },
      { icon: "F", title: "Search in files", text: "Ctrl+Shift+F: find text across the whole project." } ], revealAll: true, narration: [
      "Learn four shortcuts first. Quick Open jumps to any file by typing part of its name. The Command Palette runs any command, so you never need to hunt through menus.",
      "Control and backtick opens the terminal, where you run npm and Git. And search in files finds text across your whole project. On a Mac, use Command instead of Control." ] },
    { kind: "steps", chapter: "Debugging", heading: "Finding problems without guessing", items: [
      { title: "Read the Problems panel", text: "ESLint and TypeScript list errors with file and line." },
      { title: "Search the error text", text: "Ctrl+Shift+F finds where a message or name is used." },
      { title: "Add a breakpoint", text: "Click left of a line number, then run the debugger." },
      { title: "Inspect values", text: "Hover variables or use the Variables panel while paused." } ], narration: [
      "When something breaks, start with the Problems panel. It lists errors from ESLint and TypeScript with the exact file and line, and clicking one jumps straight there.",
      "Search for the error text or the name of the function involved, so you can see every place it is used.",
      "For logic bugs, add a breakpoint by clicking to the left of a line number, then start the debugger from the Run and Debug view. The program pauses on that line.",
      "While paused, hover over variables or open the Variables panel to see their real values. Checking real values is faster and more reliable than guessing." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Activity bar, side bar, editor and panel", "A few trusted extensions: ESLint, Prettier", "Commit .vscode/settings.json and extensions.json", "Quick Open, Command Palette, terminal, search"],
      exercise: { title: "Set up your team editor", studio: "Code Studio", steps: ["Install ESLint and Prettier in VS Code", "Add .vscode/settings.json with format on save", "Add .vscode/extensions.json with your recommendations", "Commit both files and ask a teammate to open the project"] }, narration: [
      "To recap: learn the four areas of the window, install a few trusted extensions, commit shared settings, and use the four key shortcuts every day.",
      "Your exercise: set up ESLint and Prettier, add the two .vscode files to your project, commit them, and ask a teammate to open the project to confirm they get the same setup." ] },
  ],
};
export default lesson;
