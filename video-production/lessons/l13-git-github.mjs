const lesson = {
  meta: {
    slug: "git-github", stage: 3, title: "Understanding Git and GitHub",
    description: "Track changes with Git and collaborate on GitHub: the three areas, commits, history, branches, remotes and resolving a merge conflict.",
    tagline: "Every change recorded, every teammate in sync.",
    objectives: ["Explain the working directory, staging area and repository", "Commit changes and read the history", "Work with branches and remotes", "Resolve a simple merge conflict"],
    studio: { label: "Git Workspace", href: "/playground/git" },
  },
  scenes: [
    { kind: "title", chapter: "Introduction", narration: [
      "In this lesson you will learn Git, the version control system that records every change to your project, and GitHub, where teams share their repositories.",
      "You will learn the three areas of Git, commit changes, and read the history.",
      "Then you will work with branches and remotes, and resolve a simple merge conflict." ] },
    { kind: "diagram", chapter: "Three areas", heading: "Git's three areas", nodes: [
      { id: "w", label: "Working directory\nfiles you edit", x: 0, y: 110, w: 260, h: 90, kind: "soft", step: 0 },
      { id: "s", label: "Staging area\nnext snapshot", x: 410, y: 110, w: 260, h: 90, kind: "accent", step: 1 },
      { id: "r", label: "Repository\ncommitted history", x: 820, y: 100, w: 260, h: 110, kind: "db", step: 2 } ],
      edges: [ { from: "w", to: "s", label: "git add", step: 1 }, { from: "s", to: "r", label: "git commit", step: 2 } ], narration: [
      "Git has three areas. The working directory holds the files you are editing right now.",
      "When a change is ready, git add puts it in the staging area. Staging lets you choose exactly what goes into the next snapshot.",
      "git commit saves the staged changes as a snapshot in the repository, with a message and an author. You can always return to any commit." ] },
    { kind: "code", chapter: "Commits and history", heading: "Status, add, commit, log", file: "Terminal", lang: "bash", code: `$ git status
$ git add index.html
$ git commit -m "Add room list to home page"
$ git log --oneline
$ git diff HEAD~1 --stat`,
      run: { type: "bash", home: "~/booking-site", commands: [
        { show: null, run: "git init -q -b main && echo '<h1>Study Rooms</h1>' > index.html && git add . && git commit -q -m 'Create home page'" },
        { show: null, run: "echo '<ul><li>Room A</li></ul>' >> index.html" },
        "git status --short", "git add index.html", 'git commit -m "Add room list to home page"', "git log --oneline", "git diff HEAD~1 --stat" ],
        expect: [" M index.html", "Add room list to home page", "1 file changed"] }, highlight: [[1], [2, 3], [4, 5]], narration: [
      "git status shows what changed. Here, index.html is modified, shown with an M.",
      "We stage it with git add and commit it with a clear message.",
      "git log shows the history: our first commit and the new one. And git diff compares two commits; here it confirms one file changed. Everything on the right is real output." ] },
    { kind: "diagram", chapter: "GitHub and remotes", heading: "Your computer and GitHub", nodes: [
      { id: "a", label: "Your laptop\nlocal repository", x: 0, y: 160, w: 250, h: 90, kind: "dark", step: 0 },
      { id: "g", label: "GitHub\norigin", x: 420, y: 0, w: 260, h: 90, kind: "accent", step: 0 },
      { id: "b", label: "Teammate's laptop\nlocal repository", x: 850, y: 160, w: 260, h: 90, kind: "dark", step: 1 } ],
      edges: [ { from: "a", to: "g", label: "git push", step: 0 }, { from: "g", to: "b", label: "git pull", step: 1 } ], narration: [
      "GitHub hosts a shared copy of your repository, usually called origin. git push sends your commits to GitHub.",
      "Your teammates run git pull to download those commits and merge them into their own copy. Pull before you start work, and push when a change is ready." ] },
    { kind: "code", chapter: "Merge conflicts", heading: "A real merge conflict", file: "Terminal", lang: "bash", code: `# two branches changed the same line
$ git merge feature/title
# open index.html, choose the right text,
# delete the <<<<<<< ======= >>>>>>> markers, then:
$ git add index.html
$ git commit`,
      run: { type: "bash", home: "~/booking-site", commands: [
        { show: null, run: "git init -q -b main && echo '<h1>Study Rooms</h1>' > index.html && git add . && git commit -q -m 'Home page'" },
        { show: null, run: "git switch -q -c feature/title && echo '<h1>Book a Study Room</h1>' > index.html && git commit -qam 'New title'" },
        { show: null, run: "git switch -q main && echo '<h1>Library Study Rooms</h1>' > index.html && git commit -qam 'Library title'" },
        "git merge feature/title", "cat index.html",
        { show: null, run: "echo '<h1>Book a Library Study Room</h1>' > index.html" },
        "git add index.html", "git commit -m 'Merge feature/title: combine titles'", "cat index.html" ],
        expect: ["CONFLICT (content): Merge conflict in index.html", "<<<<<<< HEAD", "Book a Library Study Room"] }, highlight: [[1, 2], [3, 4], [5, 6]], narration: [
      "Conflicts happen when two branches change the same line. Here, main and a feature branch both changed the page title, so git merge stops and reports a conflict.",
      "Git marks both versions in the file. Between the arrow markers you see main's version, then the feature branch's version. You decide the final text and delete the markers.",
      "Then you stage the file and commit to finish the merge. The real output shows the conflict, the markers, and the resolved title. Conflicts are normal; small, frequent commits make them small too." ] },
    { kind: "bullets", chapter: "Good habits", heading: "Git habits for teams", items: [
      { icon: "1", title: "Commit small and often", text: "One logical change per commit, with a clear message." },
      { icon: "2", title: "Pull before you start", text: "Begin from the latest version of main." },
      { icon: "3", title: "Never commit secrets", text: ".env and keys stay out; use .gitignore." },
      { icon: "4", title: "Use branches and pull requests", text: "Keep main working; review before merging." } ], narration: [
      "Four habits make Git easy for teams. Commit small and often, one logical change at a time, with a clear message.",
      "Pull before you start, so you build on the latest version.",
      "Never commit secrets. If a key is committed by accident, treat it as leaked and replace it, because it stays in the history.",
      "And use branches and pull requests, so main always works and every change is reviewed." ] },
    { kind: "bullets", chapter: "Check your understanding", heading: "Check your understanding", items: [
      { icon: "?", title: "What does git add do?", text: "Moves changes into the staging area." },
      { icon: "?", title: "What should you do before starting work?", text: "git pull, to build on the latest main." },
      { icon: "?", title: "You committed an API key. Now what?", text: "Treat it as leaked: revoke it and create a new one." } ], narration: [
      "Let's check your understanding. What does git add do? It moves your changes into the staging area, ready for the next commit.",
      "What should you do before you start work each day? Pull, so you build on the latest version of main and avoid unnecessary conflicts.",
      "And if you accidentally commit an API key? Treat it as leaked. Revoke it, create a new one, and add the file to dot git ignore. Deleting it in a later commit is not enough, because it stays in the history." ] },
    { kind: "summary", chapter: "Summary and exercise", points: ["Working directory → git add → staging → git commit → history", "git status, log and diff show what changed", "push and pull sync with GitHub", "Resolve conflicts by editing, adding and committing"],
      exercise: { title: "Practise with your team", studio: "Git Workspace", steps: ["Practise status, add, commit and log in Git Workspace", "Create your team repository on GitHub and clone it", "Each teammate pushes one small commit", "Create a conflict on purpose and resolve it together"] }, narration: [
      "To recap: changes move from your working directory to staging to history. Status, log and diff show what changed, push and pull keep everyone in sync, and conflicts are resolved by editing, adding and committing.",
      "Your exercise: practise the commands in Git Workspace, then set up your team repository on GitHub. Each teammate pushes a commit, and together you create and resolve a conflict on purpose, so it is not scary when it happens for real." ] },
  ],
};
export default lesson;
