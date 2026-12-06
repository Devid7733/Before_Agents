# Architecture (`docs/ARCHITECTURE.md`)

## 1. Locked Tech Stack
- **Framework:** Next.js (App Router) with TypeScript (`strict: true`)
- **Export Mode:** Static HTML/CSS/JS export (`output: 'export'`, `images: { unoptimized: true }`, `trailingSlash: true`)
- **Styling:** Tailwind CSS
- **Package Manager:** `pnpm`
- **Hosting:** Vercel, connected to the GitHub repository; every push to `main` deploys the static export (no GitHub Actions workflow). Run `typecheck`, `lint`, and `test` locally before pushing, since the Vercel build only runs `pnpm build`.

## 2. Project Directory Layout (Frontend + Multi-Agent)
The coding-agent harness (`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `.codex/`) lives only on the maintainer's machine: it is gitignored and not published to GitHub.

```text
<repo-root>/
├── START.md
├── AGENTS.md
├── CLAUDE.md
├── .gitignore
├── .mcp.json
├── package.json
├── next.config.ts
├── tsconfig.json
├── public/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/
│   ├── data/ or templates/
│   └── lib/
├── docs/
│   ├── PRD.md
│   ├── FLOWS.md
│   ├── ARCHITECTURE.md
│   ├── SCHEMA.md
│   ├── PLAN.md
│   └── AGENTS_SETUP.md
├── .agents/
│   ├── skills/handoff/SKILL.md
│   └── rules/general.md
├── .claude/
│   ├── skills -> ../.agents/skills
│   └── settings.json
└── .codex/
    └── config.toml