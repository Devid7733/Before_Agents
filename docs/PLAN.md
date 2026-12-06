# Implementation Plan (`docs/PLAN.md`)

## Setup Checkpoint (Completed via `START.md`)
- Multi-agent harness created (`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`, `.codex/`, `.gitignore`) and Next.js static-export skeleton scaffolded; user reviews before Milestone 1.

## Milestone 1: Core Configurator & `GATEKEEPER_PROMPT.md` Builder
- **Slice 1.1:** Define TypeScript types and pure prompt-builder functions in `src/lib/` for `topology`, `agentMode`, and optional notes, plus unit tests covering empty vs. populated notes.
- **Slice 1.2:** Build the main configurator UI and live `GATEKEEPER_PROMPT.md` preview in `src/components/` and `src/app/page.tsx`.

## Milestone 2: Template Previews, Copy & Single `.md` Downloads
- **Slice 2.1:** Add canonical template data modules (`START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, and the 6 `docs/*.md` starter templates) and template preview tabs.
- **Slice 2.2:** Implement clipboard copy (with fallback) and single-file `.md` download helpers, plus unit/component tests.
- **Slice 2.3:** Harness Inventory: per-agent target map for rules, skills, agents, and hooks in `src/lib/harness-targets.ts`; inventory requirement and audit in `GATEKEEPER_PROMPT.md`; inventory tables and "Where Each Item Goes" in the `docs/AGENTS_SETUP.md` template; `START.md` split into analyze → create one file per item → validate; `## Harness` index in `AGENTS.md`; unit tests per agent mode.

## Milestone 3: GitHub Pages Static Export & Workflow
- **Slice 3.1:** Configure `next.config.ts` (`output: 'export'`, `images: { unoptimized: true }`, `trailingSlash: true`, `NEXT_PUBLIC_BASE_PATH`) and `.github/workflows/deploy.yml`.
- **Slice 3.2:** Run full verification (`typecheck`, `lint`, `test`, `build`) and verify exported `out/` assets.