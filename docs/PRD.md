# Product Requirements Document (`docs/PRD.md`)

## 1. Problem Statement
Developers starting new projects with AI coding agents often waste time writing ad-hoc setup prompts, missing multi-agent harness files/symlinks, or letting agents over-scope before specifications are clear.

## 2. Target Users
- Developers using AI coding agents (Claude Code, OpenAI Codex, Google Antigravity, or Multi-Agent setups) who want a structured spec gate (`GATEKEEPER_PROMPT.md`), a step-by-step runner (`START.md`), and standardized `docs/` + harness blueprints.
- Open-source contributors maintaining or extending the project and agent templates.

## 3. MVP Scope (Frontend-Only Static App)
- **Configuration Selector:** Allow users to choose project structure (`Monorepo`, `Frontend`, `Backend`) and target agent mode (`Multi-Agent`, `Claude Code`, `Codex`, `Antigravity`), plus optional notes/defaults.
- **Dynamic `GATEKEEPER_PROMPT.md` Generator:** Produce a tailored prompt reflecting pre-selected options, strict anti-guessing rules, `READY` / `NEEDS INPUT` auditing across the 6 `docs/*.md` files, a required **Harness Inventory** in `docs/AGENTS_SETUP.md`, and `START.md` + `docs/` generation.
- **Harness Inventory (separate files, not one big `.md`):** The generated prompt and templates make the coding agent analyze the specs and derive the project's **rules, skills, agents (subagents), and hooks**, each cited to its source doc section, then write **one file per item** at the selected agent's native location (e.g., `.claude/rules/`, `.claude/agents/`, `.codex/agents/*.toml`, `.codex/hooks.json`, `.agents/rules/`, `.agents/skills/`, `.agents/agents/`, `.agents/hooks.json`). `AGENTS.md` stays lean and only indexes them. Kinds with no justified items are listed as "Considered, not needed"; nothing is invented to fill a table.
- **Template & Harness Previewer:** Display directory trees and starter Markdown/config templates (`START.md`, `AGENTS.md`, `docs/AGENTS_SETUP.md` with the Harness Inventory and per-agent target paths, and blank/starter `docs/*.md` templates).
- **Copy & Single-File `.md` Export:** Provide 1-click clipboard copy and individual `.md` file downloads for generated prompts and templates.
- **GitHub Pages Static Deployment:** Build cleanly via `next build` with `output: 'export'` and deploy from GitHub Actions.

## 4. Out of Scope (v1)
- Backend servers, databases, user accounts, or cloud storage.
- Server-side LLM API calls or paying for external AI inference inside the web app.
- `.zip` archive bundling (v1 uses clipboard copy and individual `.md` downloads).

## 5. Acceptance Criteria
- Users can select topology and agent options (plus optional notes), click **Generate prompt**, and see the resulting `GATEKEEPER_PROMPT.md`; **Edit setup** returns to the form with every choice kept.
- Users can copy `GATEKEEPER_PROMPT.md` or download any individual `.md` template without network/backend calls.
- For every agent mode, `GATEKEEPER_PROMPT.md`, `START.md`, and `docs/AGENTS_SETUP.md` show only that mode's rule/skill/agent/hook paths, require each inventory item to cite a source doc section, and instruct the coding agent to create each item as its own file.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` (static export to `out/`) all succeed cleanly.