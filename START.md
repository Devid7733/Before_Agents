# Project Bootstrap & Setup Guide (`START.md`)

Use this file to set up the workspace and multi-agent harness **step by step** before building application features. Do NOT jump straight into implementing features.

## How to Use This File
Tell your coding agent (Claude Code, OpenAI Codex, or Google Antigravity):
> Read `START.md` and execute Steps 1 through 4 in order. Stop after Step 4 for my review before starting Milestone 1 in `docs/PLAN.md`.

---

## Step 1: Read Specs & Harness Blueprint
- Read `docs/AGENTS_SETUP.md` and `docs/ARCHITECTURE.md` first, then review `docs/PRD.md`, `docs/FLOWS.md`, `docs/SCHEMA.md`, and `docs/PLAN.md`.
- Note the frontend-only static export configuration (`output: 'export'`), workspace folder conventions, and verification commands (`typecheck`, `lint`, `test`, `e2e` as defined in `docs/ARCHITECTURE.md`).
- Decide which optional rules/skills/folders are actually needed based on the specs—do NOT create empty `hooks.json` or `agents/` placeholders.

## Step 2: Set Up the Multi-Agent Harness
Using `docs/AGENTS_SETUP.md`:
- Create root `AGENTS.md` (lean repo rules, commands, boundaries, and `/docs` index) and `CLAUDE.md` (`@AGENTS.md`).
- Create `.gitignore` with build/dependency ignores and local override exclusions (`CLAUDE.local.md`, `.claude/settings.local.json`, `.codex/*.local.*`).
- Create `.agents/skills/handoff/SKILL.md` and `.agents/rules/general.md` (`trigger: always_on`).
- Create `.claude/settings.json` and `.codex/config.toml`.
- Link `.claude/skills` to `../.agents/skills` via relative symlink (verifying Git mode `120000` where supported) or use the `fs.cpSync` fallback when symlinks are unavailable.

## Step 3: Scaffold the Frontend Project Skeleton
Using `docs/ARCHITECTURE.md`:
- Initialize the Next.js TypeScript + Tailwind frontend skeleton (`src/app/`, `src/components/`, `src/lib/`, `src/templates/`, `public/`) configured for static export (`output: 'export'`), without building full feature pages yet.
- Keep session logs and progress diaries out of `docs/`.

## Step 4: Run Sanity Checks & Pause for Review
- Run baseline verification commands from `docs/ARCHITECTURE.md` and verify `.claude/skills` linking/syncing.
- Note any one-time machine-level steps outside the repo (such as Antigravity `~/.gemini/config/mcp_config.json` or Codex repo trust in `~/.codex/config.toml`) and GitHub Pages `Settings -> Pages -> Source: GitHub Actions`.
- **Stop here and report a concise summary** of created files, structure, and any blockers so the user can review before starting Milestone 1 in `docs/PLAN.md`.

---

## Step 5 (After User Approval): Execute `docs/PLAN.md`
Once the user approves the setup:
- Read `docs/PLAN.md` and build one small, testable vertical slice at a time.
- Reference `docs/PRD.md`, `docs/FLOWS.md`, `docs/SCHEMA.md`, and `docs/ARCHITECTURE.md` as needed for each slice.