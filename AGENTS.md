# AGENTS.md

Shared rules for every coding agent (Claude Code, OpenAI Codex, Google Antigravity) working in this repo.

## Project
Frontend-only Next.js (App Router, TypeScript strict) + Tailwind app, exported as static HTML (`output: 'export'`) and deployed on Vercel from GitHub (no CI workflow; run `typecheck`, `lint`, and `test` locally before pushing). It generates `GATEKEEPER_PROMPT.md` and starter Markdown/harness templates entirely client-side.

## Commands (pnpm only)
- `pnpm install` — install dependencies
- `pnpm dev` — local dev server
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm lint` — ESLint
- `pnpm test` — Vitest unit tests
- `pnpm build` — static export to `out/`
- `pnpm sync:skills` — refresh `.claude/skills` from `.agents/skills` (only needed when the symlink fallback copy is in use)

Run `typecheck`, `lint`, and `test` before declaring a slice done; run `build` when touching config, routing, or export behavior.

## Layout
- `src/app/` — routes, `layout.tsx`, `globals.css`
- `src/components/` — UI components
- `src/lib/` — pure logic (prompt builder, copy/download helpers) + colocated `*.test.ts`
- `src/templates/` — canonical template content modules
- `public/` — static assets
- `.agents/` — source of truth for shared skills and rules; `.claude/skills` mirrors `.agents/skills`

## Boundaries
- No backend, database, auth, server actions, API routes, or runtime network calls. Everything must work in a static export.
- No server-side LLM calls. No `.zip` bundling in v1.
- Keep logic pure and testable in `src/lib/`; components stay thin.
- Do not edit `docs/*.md` specs unless the user asks. Session logs and progress diaries do not go in `docs/`.
- Build one small vertical slice at a time from `docs/PLAN.md`; don't scope ahead.
- Edit skills in `.agents/skills/`, never directly in `.claude/skills/`.

## Harness
- Skill `handoff` — `.agents/skills/handoff/SKILL.md` (Claude Code via the `.claude/skills` link)
- Agent `frontend-designer` — UI design, styling, responsive behavior, and accessibility for `src/app/` and `src/components/`: `.claude/agents/frontend-designer.md`, `.codex/agents/frontend-designer.toml`, `.agents/agents/frontend-designer.md` (keep the three in sync)

## Docs index
- `docs/PRD.md` — problem, scope, acceptance criteria
- `docs/FLOWS.md` — user flows, states, edge cases
- `docs/ARCHITECTURE.md` — locked stack and directory layout
- `docs/SCHEMA.md` — state shapes and output contracts
- `docs/PLAN.md` — milestones and slices
- `docs/AGENTS_SETUP.md` — harness blueprint

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
