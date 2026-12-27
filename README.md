<div align="center">

<img src="src/app/icon.svg" alt="StackVeya logo" width="88" height="88" />

# StackVeya

**Learn the tools. Understand the code. Build with confidence.**

A guided learning platform that helps university students plan, build, test and deploy their first full-stack website.

[![CI](https://github.com/saif2bd/stackveya/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/saif2bd/stackveya/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/website?url=https%3A%2F%2Fstackveya-snowy.vercel.app&label=live%20site&up_message=online&down_message=offline)](https://stackveya-snowy.vercel.app)
[![Last commit](https://img.shields.io/github/last-commit/saif2bd/stackveya/main)](https://github.com/saif2bd/stackveya/commits/main)
![Node.js 22+](https://img.shields.io/badge/node-%3E%3D22-5FA04E?logo=nodedotjs&logoColor=white)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

[🌐 Live site](https://stackveya-snowy.vercel.app) · [🚀 Quick start](#-quick-start) · [📚 Documentation](#-documentation) · [👥 Team](#-team-and-contributions) · [🐛 Report a problem](https://github.com/saif2bd/stackveya/issues)

<img src="docs/screenshots/premium/after/home-1440.png" alt="StackVeya home page" width="850" />

</div>

---

## 📖 About

Many students can generate a website with AI but cannot explain how it works. StackVeya teaches the whole process instead. Students follow ten clear stages, practise in the browser, and collect evidence for their Project-Based Learning (PBL) project. Lecturers can create classes, set assignments and give feedback.

## ✨ Features

| | Feature | What it does |
| :---: | --- | --- |
| 🧭 | **Learning Path** | Ten stages, from planning to deployment, each with activities and a knowledge check |
| 🎬 | **Video lessons** | 26 original lessons with captions, transcripts and chapters |
| 🧰 | **Tool Library** | More than 190 tools, with a guide to help students choose |
| 💻 | **Developer Workspace** | 11 studios that run in the browser, plus StackBlitz and Figma previews |
| 📁 | **PBL projects** | Project briefs, milestones, evidence uploads and a portfolio |
| 👩‍🏫 | **Classes** | Class codes, assignments, submissions and lecturer feedback |
| 📝 | **AI Usage Journal** | A record of how AI was used in the project |
| 🤖 | **Learning Assistant** | Gives hints first. Works as a study guide, with optional OpenAI support |

<details>
<summary><b>See the ten learning stages</b></summary>

1. Planning and requirements
2. Prompt engineering
3. Development environment
4. Frontend development
5. Database development
6. Backend development
7. Full-stack integration
8. Testing and quality
9. Deployment and hosting
10. Professional development

</details>

<details>
<summary><b>See the 11 workspace studios</b></summary>

| Plan and design | Build | Check and deliver |
| --- | --- | --- |
| Requirements Studio | Code Studio | Testing Studio |
| Prompt Studio | Database Studio | Documentation Studio |
| Diagram Studio | API Studio | Deployment Assistant |
| UI/UX Studio | Git Workspace | |

</details>

## 📸 Screenshots

| Developer Workspace | Code Studio |
| :---: | :---: |
| <img src="docs/screenshots/premium/after/workspace-hub-1440.png" alt="Developer Workspace page listing the studios" width="420" /> | <img src="docs/screenshots/ui-enhancement/after/ws-code-1440.png" alt="Code Studio with a live preview and console" width="420" /> |
| **Diagram Studio** | **Testing Studio** |
| <img src="docs/screenshots/ui-enhancement/after/ws-diagrams-1440.png" alt="Diagram Studio showing a use case diagram" width="420" /> | <img src="docs/screenshots/premium/after/testing-studio-1440.png" alt="Testing Studio page" width="420" /> |

## 🛠️ Tech stack

| Area | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| **Backend** | Next.js Server Actions and API routes, Zod validation |
| **Database, sign-in and files** | Supabase (PostgreSQL, Auth, Storage) with Row Level Security |
| **Browser studios** | CodeMirror, React Flow, Mermaid, PGlite |
| **AI (optional)** | OpenAI |
| **Testing** | Vitest, Playwright, axe-core |
| **Hosting and CI** | Vercel, GitHub Actions |

## 🏗️ How it works

```mermaid
flowchart LR
    B["Browser<br/>pages and studios"]
    N["Next.js app<br/>on Vercel"]
    A["Supabase Auth<br/>sign-in"]
    D[("Supabase PostgreSQL<br/>projects, classes, progress")]
    S["Supabase Storage<br/>videos and evidence"]
    O["OpenAI<br/>optional"]

    B <--> N
    N --> A
    N --> D
    N -- "creates temporary links" --> S
    B <-- "uploads and plays files" --> S
    N -.-> O
```

1. **Pages and actions:** the browser talks to the Next.js app on Vercel. The app checks who is signed in with Supabase Auth.
2. **Data:** the app reads and saves data in PostgreSQL. Row Level Security rules decide which rows each user can see or change.
3. **Files:** the app creates temporary links. The browser then uploads evidence and plays lesson videos directly from Supabase Storage.
4. **AI:** only the server can contact OpenAI, and only when a key is set. Without a key, the built-in study guide still works.

Code written in the built-in studios runs only in the student's browser, never on the StackVeya server. StackBlitz starters are different: they open and run on StackBlitz.

## 🚀 Quick start

You need [Node.js 22 or newer](https://nodejs.org) and [Git](https://git-scm.com).

**1. Get the code and install it**

```bash
git clone https://github.com/saif2bd/stackveya.git
cd stackveya
npm ci
```

**2. Create your settings file**

```bash
cp .env.example .env.local
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`.

**3. Start the app**

```bash
npm run dev
```

Open **http://localhost:3000**.

> [!NOTE]
> The public pages and browser studios work without any settings. Sign-in, saved work and classes need a Supabase project: follow the [Supabase setup guide](docs/SETUP_SUPABASE.md). The lesson video files are not stored in this repository because of their size: see [Video production](docs/VIDEO_PRODUCTION.md).

## ⚙️ Settings

Put these in `.env.local`. The full list, with comments, is in [`.env.example`](.env.example).

| Name | Needed for | Secret? |
| --- | --- | :---: |
| `NEXT_PUBLIC_SUPABASE_URL` | Sign-in and saved work | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-in and saved work | No |
| `APP_URL` | Links in sign-up and password emails | No |
| `OPENAI_API_KEY` | AI feedback (optional) | **Yes** |
| `OPENAI_MODEL` | AI feedback (optional) | No |

> [!WARNING]
> Never commit `.env.local`. Never put a secret key in a name that starts with `NEXT_PUBLIC_`, because the browser can read it.

## 🧪 Testing

| Command | What it checks |
| --- | --- |
| `npm run lint` | Code style |
| `npm run typecheck` | TypeScript types |
| `npm test` | Unit tests |
| `npm run build` | Production build |
| `npm run check:bundle` | No secrets in the browser code (run after the build) |
| `npm run test:e2e` | Browser and accessibility tests (first run `npx playwright install`) |

GitHub Actions runs the checks on every push, with browser tests in Chromium, Firefox and WebKit. It also tests the database access rules. The signed-in classroom tests need a separate Supabase test project, and the bundled video tests need the video files, so both are skipped by default. See [Testing](docs/TESTING.md).

## 📂 Project structure

```text
stackveya/
├── src/
│   ├── app/            # Pages, API routes and Server Actions
│   ├── components/     # Reusable interface parts
│   ├── content/        # Stages, tools and project content
│   └── lib/            # Shared logic and Supabase access
├── supabase/           # Database migrations, seed data and policy tests
├── tests/              # Unit tests
├── e2e/                # Browser tests
├── video-production/   # Scripts that create the lesson videos
├── scripts/            # Release and safety checks
└── docs/               # Guides, reports and screenshots
```

## 📚 Documentation

| Guide | Use it to |
| --- | --- |
| [Windows quick start](docs/QUICKSTART_WINDOWS.md) | Set up the project on Windows |
| [Supabase setup](docs/SETUP_SUPABASE.md) | Create the database and sign-in |
| [Deployment](docs/FRESH_DEPLOYMENT.md) | Publish on GitHub, Supabase and Vercel |
| [Architecture](docs/ARCHITECTURE.md) | Understand how the system is built |
| [Database](docs/DATABASE.md) | Understand the tables and rules |
| [Security](docs/SECURITY.md) | See how data is protected |
| [Requirement traceability](docs/TRACEABILITY.md) | Match each requirement to its page and test |

## 👥 Team and contributions

StackVeya is built by three Bachelor of Computer Science students at **Albukhary International University**.

<!-- TEAM: replace every "To be added" with the real details. -->

| <img src="public/developers/nay-paing-oo.jpg" alt="Portrait of Nay Paing Oo" width="130" /> | <img src="public/developers/mohammad-saiful-islam.jpg" alt="Portrait of Mohammad Saiful Islam" width="130" /> | <img src="public/developers/khin-pwint-yati-maung.jpg" alt="Portrait of Khin Pwint Yati Maung" width="130" /> |
| :---: | :---: | :---: |
| **Nay Paing Oo** | **Mohammad Saiful Islam** | **Khin Pwint Yati Maung** |
| Role: _To be added_ | Role: _To be added_ | Role: _To be added_ |
| GitHub: _To be added_ | GitHub: _To be added_ | GitHub: _To be added_ |

### Contribution summary

| Member | Main contributions | Features or files |
| --- | --- | --- |
| **Nay Paing Oo** | _To be added_ | _To be added_ |
| **Mohammad Saiful Islam** | _To be added_ | _To be added_ |
| **Khin Pwint Yati Maung** | _To be added_ | _To be added_ |

### Team workflow

1. Create a branch from `main`, for example `feature/quiz-results`.
2. Make your change, then run `npm run lint`, `npm run typecheck` and `npm test`.
3. Open a pull request and ask another member to review it.
4. Merge when all GitHub checks pass. Vercel then updates the live site.

## 📄 License

No open-source license has been added yet, so all rights are reserved by the team. Please ask before reusing this code.

---

<div align="center">

Made with ❤️ for students who want to understand what they build.

[⬆ Back to top](#stackveya)

</div>
