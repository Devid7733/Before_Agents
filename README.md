<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg">
    <img src="public/logo.svg" alt="Before_Agents logo" width="112">
  </picture>
</p>

# Before_Agents

**A spec gate before your agent writes code.**

**Live site:** [before-agents.vercel.app](https://before-agents.vercel.app)

Before_Agents builds a `GATEKEEPER_PROMPT.md` for your project. You paste it into an AI chat or your coding agent, and it interviews you, audits your planning docs as `READY` or `NEEDS INPUT`, and writes nothing until every doc is ready. You end up with a `START.md` and six `docs/*.md` specs that your coding agent (Claude Code, OpenAI Codex, or Google Antigravity) can execute step by step, instead of guessing.

Everything runs in your browser: no account, no backend, no network calls.

## How it works

1. **Pick your setup.** Choose your project structure (Monorepo, Frontend, Backend), your agent setup (Multi-Agent, Claude Code, OpenAI Codex, Google Antigravity), and where you'll paste the prompt. Add optional project notes.
2. **Generate and copy the prompt.** Copy `GATEKEEPER_PROMPT.md` or download it as a file.
3. **Answer until every doc is `READY`.** After each round of answers, the prompt has the model audit the six docs and list exactly what's missing.
4. **Add the files, then run `START.md`.** Put `START.md` in your project root and the six docs in a `docs/` folder (a coding agent writes them there for you), then ask your coding agent to execute `START.md`. It reads the docs, sets up its harness, scaffolds the project, and stops for your review before building features.

### Where to paste the prompt

| | AI chat | Coding agent |
|---|---|---|
| Where | A new chat, or one where you've already discussed the project | The first message to your coding agent, in your repository |
| Starting point | Builds on what the chat already knows, then asks only for what's missing | Reads any existing `README.md`, `START.md`, and `docs/*.md` first |
| Output | Prints `START.md` and the docs as text; save `START.md` in your project root and the docs in `docs/` | Writes `START.md` to the root and the docs to `docs/`, asking before overwriting, then stops |
| Next | Ask your coding agent to execute `START.md` | Review the files, then ask it to execute `START.md` |

## What you get

| File | Purpose |
|---|---|
| `START.md` | Step-by-step bootstrap runner the coding agent executes before building features |
| `docs/PRD.md` | Problem, target users, MVP scope, out of scope, acceptance criteria |
| `docs/FLOWS.md` | User and system flows, including states, errors, and edge cases |
| `docs/ARCHITECTURE.md` | Locked tech stack, directory layout, and verification commands |
| `docs/SCHEMA.md` | Data shapes, contracts, validation, and error shapes |
| `docs/PLAN.md` | Milestones broken into small, testable vertical slices |
| `docs/AGENTS_SETUP.md` | Agent harness blueprint, including a Harness Inventory |

New Project lists the rules, skills, subagents and hooks in the Harness Inventory. When you run `START.md`, it installs `spec-driven-dev` with three planning templates. Existing Project checks for equivalent coverage and asks before changing the harness. Both workflows stop after setup. Later changes use spec-driven development and require your approval before implementation.

## Run it locally

Requirements: Node.js 20.9 or later, and pnpm 12 (pinned in `package.json`; `corepack enable` picks it up).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm typecheck` | Generate route types and run `tsc --noEmit` |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run the Vitest unit and component tests |
| `pnpm build` | Build the static export into `out/` |

## Project structure

```text
src/
  app/          Page, layout, and global styles
  components/   UI: hero, how-it-works stepper, configurator, footer, theme toggle
  lib/          Pure logic: prompt builder, config, copy/download, theme (with tests)
  templates/    Starter templates for START.md, AGENTS.md, and the docs
docs/           The product's own specs (PRD, flows, architecture, schema, plan)
public/         Static files served as-is, including LICENSE.txt
```

## Tech stack

Next.js 16 (App Router, static export) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Vitest + Testing Library · deployed on Vercel.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run:

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Keep logic pure and tested in `src/lib/`, keep components thin, and keep the app static: no API routes, server actions, or runtime network calls.

## Trademarks

Anthropic, Claude, OpenAI, and Google are trademarks of their respective owners; logos are used only to indicate compatibility. Before_Agents is not affiliated with or endorsed by them.

## License

[MIT](LICENSE)
