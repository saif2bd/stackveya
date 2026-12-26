/** Documentation templates for the Markdown documentation editor (Stage 10 & milestone 19). */
export type DocTemplate = { id: string; title: string; milestone: string; body: string };

export const docTemplates: DocTemplate[] = [
  { id: "readme", title: "Project README", milestone: "repository", body: `# Project name

One sentence: what the website does and who it is for.

**Live site:** https://your-site.example · **Repository:** https://github.com/you/project

## Features
- Feature one
- Feature two

## Tech stack
| Layer | Tool |
| --- | --- |
| Frontend | React + Tailwind CSS |
| Backend | Node.js + Express |
| Database | PostgreSQL (Supabase) |
| Hosting | Vercel / Render |

## Getting started
\`\`\`bash
git clone https://github.com/you/project.git
cd project
npm install
cp .env.example .env   # add your own values — never commit .env
npm run dev
\`\`\`

## Environment variables
| Name | Purpose |
| --- | --- |
| DATABASE_URL | Database connection (server only) |

## Testing
Describe how to run the tests and what they cover.

## Team
- Name — role

## Acknowledgements and AI use
State which AI tools helped and how you checked their output.
` },
  { id: "api", title: "API documentation", milestone: "api_testing", body: `# API reference

Base URL: \`https://api.your-site.example\`

All responses are JSON. Errors look like \`{ "error": "message" }\`.

## Authentication
Send \`Authorization: Bearer <token>\` for protected routes.

## Endpoints

### GET /api/tasks
Returns every task.

| Status | Meaning |
| --- | --- |
| 200 | List of tasks |

\`\`\`json
[{ "id": 1, "title": "Draw the ERD", "done": true }]
\`\`\`

### POST /api/tasks
Creates a task. Body: \`{ "title": "string, 3-100 chars" }\`

| Status | Meaning |
| --- | --- |
| 201 | Created — returns the new task |
| 400 | Validation error |
| 401 | Not signed in |
` },
  { id: "user-guide", title: "User guide", milestone: "documentation", body: `# User guide

## 1. Signing in
1. Open the website.
2. Select **Sign in** and enter your email and password.

## 2. Main task (e.g. booking an appointment)
1. …
2. …

> **Tip:** add a screenshot for each step.

## 3. Frequently asked questions
**I forgot my password.** Use *Forgot password* on the sign-in page.

## 4. Getting help
Contact: team email
` },
  { id: "test-report", title: "Test report", milestone: "testing", body: `# Test report

**Version tested:** v1.0 · **Date:** · **Tester:**

## Summary
| Result | Count |
| --- | --- |
| Pass | 0 |
| Fail | 0 |
| Blocked | 0 |

## Test cases
| ID | Requirement | Steps | Expected | Actual | Status |
| --- | --- | --- | --- | --- | --- |
| TC-1 | FR-1 | | | | |

## Defects found
| ID | Description | Severity | Status |
| --- | --- | --- | --- |

## Browsers and devices
- Chrome (desktop), Safari (iPhone), …

## Accessibility and performance
Record Lighthouse / axe results here. Do not invent numbers.
` },
  { id: "reflection", title: "Reflection & presentation notes", milestone: "documentation", body: `# Project reflection

## What we built
## What went well
## What was difficult and how we solved it
## What we learned about the tools
## How we used AI responsibly
## What we would do next time

---

# Presentation outline (5–7 minutes)
1. Problem and users (1 min)
2. Live demo of the main flow (3 min)
3. Architecture and tools (1 min)
4. Testing and lessons learned (1 min)
5. Questions
` },
  { id: "meeting", title: "Meeting notes", milestone: "objectives", body: `# Meeting notes — date

**Attendees:** · **Facilitator:**

## Agenda
1. Progress since last meeting
2. Blockers
3. Next tasks

## Decisions
-

## Action items
| Task | Owner | Due |
| --- | --- | --- |
` },
];
