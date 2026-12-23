# Implementation Plan (`docs/PLAN.md`)

## Setup Checkpoint (Completed via `START.md`)
- Multi-agent harness created (`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `.codex/`, `.gitignore`) and Next.js static-export skeleton scaffolded; user reviews before Milestone 1.

## Milestone 1: Core Configurator & `GATEKEEPER_PROMPT.md` Builder
- **Slice 1.1:** Define TypeScript types and pure prompt-builder functions in `src/lib/` for `topology`, `agentMode`, and optional notes, plus unit tests covering empty vs. populated notes.
- **Slice 1.2:** Build the main configurator UI and `GATEKEEPER_PROMPT.md` view in `src/components/` and `src/app/page.tsx` (since changed from a live preview to the two-step **Generate prompt** flow in `docs/FLOWS.md` Flow 1).

## Milestone 2: Template Modules, Harness Inventory, Copy & Prompt Download
- **Slice 2.1:** Add canonical template data modules (`START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, and the 6 `docs/*.md` starter templates) in `src/templates/`. In-app template previews were dropped from v1, so these modules are not shown on the page.
- **Slice 2.2:** Implement clipboard copy (with manual-copy fallback) and `GATEKEEPER_PROMPT.md` download for the generated prompt in the prompt view (`docs/FLOWS.md` Flows 1–3), plus unit/component tests.
- **Slice 2.3:** Harness Inventory: per-agent target map for rules, skills, agents, and hooks in `src/lib/harness-targets.ts`; inventory requirement and audit in `GATEKEEPER_PROMPT.md`; inventory tables and "Where Each Item Goes" in the `docs/AGENTS_SETUP.md` template; `START.md` split into analyze → create one file per item → validate; `## Harness` index in `AGENTS.md`; unit tests per agent mode.

- **Slice 2.4:** Paste target: `pasteTarget` (`chatbot` | `coding-agent`) in `src/lib/config.ts`, paste-target wording in `GATEKEEPER_PROMPT.md`, a "Where will you paste the prompt?" choice in the setup form, and next steps on the prompt view that follow the choice; unit and component tests.

- **Slice 2.5.** Require spec-driven development in all New Project prompts and starter templates. Verify the seven-file handoff, native skill package and 24 configurations.
- **Slice 2.6.** Require equivalent coverage in Existing Project prompts. Verify all eight configurations, approved merges, optional blueprint and repeat runs without duplicate changes.

## Milestone 3: Static Export & Vercel Deployment
- **Slice 3.1:** Configure `next.config.ts` (`output: 'export'`, `images: { unoptimized: true }`, `trailingSlash: true`, optional `NEXT_PUBLIC_BASE_PATH`) and deploy on Vercel from the GitHub repository (replaces the earlier GitHub Pages workflow).
- **Slice 3.2:** Run full verification (`typecheck`, `lint`, `test`, `build`) and verify exported `out/` assets.