# Product Requirements Document (`docs/PRD.md`)

## 1. Problem Statement
Developers starting new projects with AI coding agents often waste time writing ad-hoc setup prompts, missing multi-agent harness files/symlinks, or letting agents over-scope before specifications are clear.

## 2. Target Users
- Developers using AI coding agents (Claude Code, OpenAI Codex, Google Antigravity, or Multi-Agent setups) who want a structured spec gate (`GATEKEEPER_PROMPT.md`), a step-by-step runner (`START.md`), and standardized `docs/` + harness blueprints.
- Open-source contributors maintaining or extending the project and agent templates.

## 3. MVP Scope (Frontend-Only Static App)
- **Configuration Selector:** Allow users to choose project structure (`Monorepo`, `Frontend`, `Backend`) and target agent mode (`Multi-Agent`, `Claude Code`, `Codex`, `Antigravity`), and where the prompt will be pasted (an AI chat, new or already discussing the project, or a coding agent in the repository), plus optional notes/defaults.
- **Dynamic `GATEKEEPER_PROMPT.md` Generator:** Produce a tailored prompt reflecting pre-selected options, strict anti-guessing rules, `READY` / `NEEDS INPUT` auditing across the 6 `docs/*.md` files, a required **Harness Inventory** in `docs/AGENTS_SETUP.md`, and `START.md` + `docs/` generation.
- **Harness Inventory (separate files, not one big `.md`):** The generated prompt makes the coding agent analyze the specs and derive the project's **rules, skills, agents (subagents), and hooks**, each cited to its source doc section, then write **one entry point per item plus the required skill assets** at the selected agent's native location (e.g., `.claude/rules/`, `.claude/agents/`, `.codex/agents/*.toml`, `.codex/hooks.json`, `.agents/rules/`, `.agents/skills/`, `.agents/agents/`, `.agents/hooks.json`). `AGENTS.md` indexes items and states the required workflow rule. Kinds with no justified items are listed as "Considered, not needed"; nothing is invented to fill a table.
- **Copy & Single-File `.md` Export:** Provide 1-click clipboard copy (with a manual-copy fallback) and a `GATEKEEPER_PROMPT.md` file download for the generated prompt.
- **Vercel Static Deployment:** Build cleanly via `next build` with `output: 'export'` and deploy on Vercel from the GitHub repository.

## 4. Out of Scope (v1)
- Backend servers, databases, user accounts, or cloud storage.
- Server-side LLM API calls or paying for external AI inference inside the web app.
- `.zip` archive bundling (v1 uses clipboard copy and a single `.md` download).
- In-app previews, copies, or downloads of `START.md`, `AGENTS.md`, and `docs/*.md` starter templates; the gatekeeper session generates those files.

## 5. Acceptance Criteria
- Users can select topology and agent options (plus optional notes), click **Generate prompt**, and see the resulting `GATEKEEPER_PROMPT.md`; **Edit setup** returns to the form with every choice kept.
- Users can copy `GATEKEEPER_PROMPT.md` or download it as a `.md` file without network/backend calls.
- Choosing **AI chat** vs. **Coding agent** changes the prompt's wording (text blocks to save vs. files written to disk) and the next steps shown on the prompt view.
- Each mode uses only the selected tools’ paths. New Project cites every inventory source and installs the required skill with its three assets during setup. Existing Project preserves equivalent coverage and requires approval for any changes. Both stop after setup and require explicit authorization for later implementation.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` (static export to `out/`) all succeed cleanly.