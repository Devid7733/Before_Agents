# Agent & Harness Setup Blueprint (`docs/AGENTS_SETUP.md`)

## 1. Selected Configuration
- **Project Topology:** Frontend (Next.js Static Export)
- **Target Agent Mode:** Multi-Agent (Claude Code, OpenAI Codex, Google Antigravity)

## 2. Target Directory Structure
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
│   ├── components/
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