const lesson = {
  meta: {
    slug: "stage-03-dev-environment", stage: 3, title: "Setting Up Your Development Environment",
    description: "Install and check the tools every web developer uses: a code editor, Node.js, npm and Git, organised in a clean project folder.",
    tagline: "Editor, Node.js, npm and Git — ready in one session.",
    objectives: ["Name the core tools of a web development environment", "Check Node.js, npm and Git from the terminal", "Create a project with npm and run a script", "Start version control with Git"],
    studio: { label: "Git Workspace", href: "/playground/git" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "Welcome to Stage 3: setting up your development environment. A good setup lets you spend your time building, not fighting your tools.",
      "In this lesson you will meet the core tools, and check Node.js, npm and Git from the terminal.",
      "Then you will create a project with npm, run your first script, and start tracking your work with Git." ] },
    { kind: "bullets", chapter: "The toolkit", heading: "Your core toolkit", items: [
      { icon: "E", title: "Code editor — VS Code", text: "Edit files, search, run a terminal, add extensions." },
      { icon: "N", title: "Node.js", text: "Runs JavaScript outside the browser: servers, tools, builds." },
      { icon: "P", title: "npm", text: "Installs packages and runs project scripts." },
      { icon: "G", title: "Git + GitHub", text: "Tracks every change and lets your team collaborate." },
      { icon: "B", title: "A modern browser", text: "With developer tools for debugging." } ], narration: [
      "You need five things. A code editor such as Visual Studio Code, where you write and organise files, and run a terminal.",
      "Node.js runs JavaScript outside the browser. It powers backend servers and the tools that build your frontend.",
      "npm comes with Node.js. It installs packages and runs the scripts defined in your project.",
      "Git records every change to your files, and GitHub stores your repository online so your team can work together.",
      "Finally, a modern browser with developer tools, which you will use to inspect and debug your pages." ] },
    { kind: "code", chapter: "Check your tools", heading: "Check the installs from the terminal", file: "Terminal", lang: "bash", code: `$ node --version
$ npm --version
$ git --version`, run: { type: "bash", commands: ["node --version", "npm --version", "git --version"], expect: ["git version"] },
      outputLabel: "Output · real commands on the recording machine", narration: [
      "After installing, open a terminal and check each tool. Each command prints a version number. If you see command not found, the tool is not installed or not on your path.",
      "These are the real versions on the machine that recorded this lesson. Yours may be newer. For Node.js, choose the current long-term support version from the official website." ] },
    { kind: "code", chapter: "Create a project", heading: "Create a project and run a script", file: "Terminal", lang: "bash", code: `$ mkdir booking-site && cd booking-site
$ npm init -y
$ echo 'console.log("Hello from Node", process.version)' > index.js
$ npm pkg set scripts.start="node index.js"
$ npm start`, run: { type: "bash", home: "~", commands: ["mkdir booking-site", { show: "cd booking-site && npm init -y", run: "cd booking-site && npm init -y" }, { show: null, run: "cd booking-site && echo 'console.log(\"Hello from Node\", process.version)' > index.js && npm pkg set scripts.start='node index.js'" }, { show: "npm start", run: "cd booking-site && npm start --silent" }], expect: ["\"name\": \"booking-site\"", "Hello from Node v"] },
      outputLabel: "Output · actually executed", highlight: [[1, 2], [3, 4, 5]], narration: [
      "Now create a project. Make a folder, move into it, and run npm init with the y flag. This creates package.json, the file that describes your project and its scripts.",
      "Next we write a one-line index.js file, add a start script, and run npm start. On the right you can see the real package.json that was created, and the message printed by our script." ] },
    { kind: "diagram", chapter: "Organise your folder", heading: "A clean project folder", nodes: [
      { id: "r", label: "booking-site/", x: 470, y: 0, w: 220, h: 60, kind: "dark", step: 0 },
      { id: "s", label: "src/\nyour code", x: 60, y: 160, w: 180, h: 80, step: 0 },
      { id: "t", label: "tests/\nautomated tests", x: 300, y: 160, w: 190, h: 80, step: 0 },
      { id: "p", label: "package.json\nscripts + deps", x: 550, y: 160, w: 190, h: 80, kind: "accent", step: 1 },
      { id: "g", label: ".gitignore\nnode_modules, .env", x: 800, y: 160, w: 210, h: 80, kind: "soft", step: 2 },
      { id: "e", label: ".env\nsecrets — never commit", x: 800, y: 300, w: 210, h: 80, kind: "db", step: 2 } ],
      edges: [ { from: "r", to: "s", step: 0 }, { from: "r", to: "t", step: 0 }, { from: "r", to: "p", step: 1 }, { from: "r", to: "g", step: 2 }, { from: "g", to: "e", dashed: true, label: "ignores", step: 2 } ], narration: [
      "Keep your project organised from day one. Put source code in a src folder and automated tests in a tests folder.",
      "package.json sits at the root. It lists your dependencies and scripts, so anyone can install and run the project with the same commands.",
      "Add a .gitignore file. It stops Git from tracking the huge node_modules folder and your .env file, which holds secrets like API keys. Secrets must never be committed." ] },
    { kind: "code", chapter: "Start version control", heading: "Your first Git commit", file: "Terminal", lang: "bash", code: `$ git init
$ printf "node_modules\\n.env\\n" > .gitignore
$ git add .
$ git commit -m "Set up project"
$ git log --oneline`, run: { type: "bash", home: "~/booking-site", files: { "index.js": "console.log('hi')\n", "package.json": "{\"name\":\"booking-site\",\"version\":\"1.0.0\"}\n" }, commands: [{ show: "git init", run: "git init -b main" }, { show: null, run: "printf 'node_modules\\n.env\\n' > .gitignore" }, "git add .", "git status --short", 'git commit -m "Set up project"', "git log --oneline"], expect: ["A  .gitignore", "Set up project", "root-commit"] },
      highlight: [[1, 2], [3, 4, 5]], narration: [
      "Finally, start version control. git init turns the folder into a repository, and we create a .gitignore with node_modules and .env.",
      "git add stages the files and git commit saves a snapshot with a message. The output shows the real staged files and the commit in the log. From now on, commit small, meaningful changes often." ] },
    { kind: "bullets", chapter: "Editor habits", heading: "Editor settings that save time", items: [
      { icon: "1", title: "Format on save", text: "Prettier keeps code style consistent for the whole team." },
      { icon: "2", title: "ESLint", text: "Highlights likely bugs while you type." },
      { icon: "3", title: "Integrated terminal", text: "Run npm and Git without leaving the editor." },
      { icon: "4", title: "Source control panel", text: "See and review changes before you commit." } ], narration: [
      "A few editor habits help a lot. Turn on format on save with Prettier, so everyone's code looks the same.",
      "Install ESLint to highlight likely bugs while you type.",
      "Use the integrated terminal so npm and Git are one shortcut away, and review your changes in the source control panel before every commit." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Your toolkit: editor, Node.js, npm, Git and a browser", "Check installs with --version commands", "npm init creates package.json; scripts run with npm run", "git init, add and commit start your project history"],
      exercise: { title: "Set up your PBL repository", studio: "Git Workspace", steps: ["Install Node.js LTS, Git and VS Code, and check the versions", "Create your project with npm init and add a start script", "Add a .gitignore with node_modules and .env", "Make your first commit and push it to a GitHub repository"] }, narration: [
      "To recap: your toolkit is an editor, Node.js, npm, Git and a browser. Check them with version commands, create projects with npm init, and track your work with Git.",
      "Your exercise: set up your project repository. Install and check the tools, create the project with a start script, add a .gitignore, and make your first commit. Practise the Git commands safely in Git Workspace, then push to GitHub." ] },
  ],
};
export default lesson;
