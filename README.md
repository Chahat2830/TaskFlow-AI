# TaskFlow AI

**AI-powered Kanban workspace for smarter project and task management.**

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq-F55036)

## Overview

TaskFlow AI is a full-stack, Trello-inspired project management application that combines Kanban workflows with AI-generated board insights. Users can organize projects into boards, lists, and cards, move tasks using drag-and-drop, and persist their work in a cloud database.

The application opens directly into the workspace without requiring manual registration or login. Supabase manages anonymous sessions and database ownership internally.

## Features

- **Multiple boards:** Create, rename, switch between, and delete project boards.
- **Lists and cards:** Create, edit, and delete task lists and cards.
- **Drag-and-drop:** Move cards between lists and reorder tasks within lists.
- **Task details:** Manage descriptions, priorities, and optional due dates.
- **Progress tracking:** View task counts and completion statistics.
- **Persistent storage:** Save boards, lists, cards, and card positions in PostgreSQL.
- **AI board summaries:** Generate progress insights, priorities, risks, and recommendations using Groq.
- **Guest workspace:** Start working without a login form.
- **Data isolation:** Use Supabase Row Level Security (RLS) and server-side board ownership checks.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Next.js 16 | Full-stack framework and API routes |
| React and TypeScript | Component-based UI and type safety |
| Tailwind CSS | Responsive styling |
| Supabase | Database access and anonymous sessions |
| PostgreSQL | Persistent relational storage |
| dnd-kit | Drag-and-drop interactions |
| Groq API | AI-powered board analysis |
| Lucide React | Interface icons |
| Sonner | Toast notifications |
| Vercel | Planned hosting platform |

## System Architecture

```mermaid
flowchart TD
    A[Next.js Dashboard] --> B[Board State and Drag-and-Drop]
    B --> C[Supabase Client]
    C --> D[(PostgreSQL with RLS)]
    A --> E[AI Summary API Route]
    E --> F[Validate Session and Board Ownership]
    F --> D
    F --> G[Groq API]
    G --> E
    E --> A
```

## Project Structure

```text
taskflow-ai/
├── app/
│   ├── api/summary/route.ts
│   ├── dashboard/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AISummary.tsx
│   ├── Board.tsx
│   ├── BoardList.tsx
│   ├── Navbar.tsx
│   ├── Sidebar.tsx
│   └── TaskCard.tsx
├── database/
│   └── schema.sql
├── hooks/
│   └── useBoard.ts
├── lib/
│   ├── boardService.ts
│   ├── groq.ts
│   └── supabase.ts
├── types/
│   └── index.ts
├── .env.example
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 20.9 or later (a supported LTS release is recommended)
- npm and Git
- A Supabase project
- A Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/Chahat2830/TaskFlow-AI.git
cd TaskFlow-AI
npm ci
```

### 2. Configure environment variables

Create `.env.local` using `.env.example` as a template.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Obtain the Supabase values from your [Supabase dashboard](https://supabase.com/dashboard) and the Groq key from the [Groq console](https://console.groq.com/keys). Keep the Groq key server-side and never commit `.env.local`.

### 3. Set up the database

1. Create a Supabase project.
2. Open the SQL Editor and execute `database/schema.sql`.
3. Enable anonymous sign-ins in Supabase Authentication settings.
4. Ensure the ownership-based RLS policies and `move_cards` database function are installed. Registered-user-only restrictive policies must not block guest sessions.

The database uses three related tables:

| Table | Purpose |
| --- | --- |
| `boards` | Project boards and workspace ownership |
| `lists` | Workflow columns belonging to boards |
| `cards` | Task details, priority, due date, and position |

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The application redirects to the dashboard.

### 5. Build for production

```bash
npx next typegen
npx tsc --noEmit
npx eslint .
npm run build
npm run start
```

## AI Integration

TaskFlow AI uses Groq to transform board data into actionable project insights. The default configured model is `openai/gpt-oss-20b`; it can be changed through `GROQ_MODEL` to a supported model.

The AI workflow:

1. The user selects a board and requests a summary.
2. The frontend sends the board ID and Supabase session token to `POST /api/summary`.
3. The server validates the session and checks board ownership.
4. The server retrieves the board data and sends it to Groq for analysis.
5. The generated summary is displayed in the dashboard.

The summary can help identify progress, outstanding work, priorities, potential risks, and recommended next actions. AI output is advisory and should be reviewed by the user.

## Security and Limitations

- Anonymous Supabase sessions provide workspace identity without a visible login form.
- RLS policies restrict database access to the workspace owner when correctly configured.
- The AI endpoint validates the session token and board ownership.
- The Groq API key is stored on the server.
- Board content is sent to Groq when an AI summary is requested; avoid including sensitive information.
- Clearing browser storage or switching devices may prevent recovery of an anonymous workspace.
- Application-level AI rate limiting and abuse protection are planned improvements.
- AI availability depends on provider quotas and model availability.

## Deployment

Vercel deployment is planned. To deploy, import this GitHub repository into Vercel, configure the required environment variables, and deploy using the Next.js framework preset. Verify the live dashboard, database persistence, and AI summary functionality after deployment.

## Roadmap

- [ ] Application-level AI rate limiting and abuse protection
- [ ] Improved mobile and accessibility experience
- [ ] Automated integration tests
- [ ] Public deployment and demonstration video

## Author

**Chahat Kumar** — AI/ML and full-stack development enthusiast.

- [GitHub](https://github.com/Chahat2830)
- [Portfolio](https://chahat-ai-portfolio.vercel.app/)
- [LinkedIn](https://www.linkedin.com/in/chahat-kumar-34475231a/)

---

Built as a full-stack internship assignment demonstrating task management, persistent storage, drag-and-drop interactions, and practical LLM integration.
