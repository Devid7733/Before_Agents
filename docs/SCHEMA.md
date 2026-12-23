---

### `docs/SCHEMA.md`

```markdown
# Data & Contract Schema (`docs/SCHEMA.md`)

## 1. Configurator Selection State
- `projectMode` accepts `new` (default) or `existing`. Existing Project infers structure from evidence and ignores the topology selection.
- `topology`: `'monorepo' | 'frontend' | 'backend'`
- `agentMode`: `'multi-agent' | 'claude' | 'codex' | 'antigravity'`
- `pasteTarget`: `'chatbot' | 'coding-agent'` (where the user will paste the prompt: an AI chat, new or already discussing the project, or a coding agent running in the repository)
- `projectNotes`: `string` (optional free-text notes)

## 2. Template & Prompt Output Contracts
- **New Project — Generated Prompt Output:** Deterministic `string` formatted as `GATEKEEPER_PROMPT.md` containing the locked topology, target agent mode, optional notes, the 7-file target list (`START.md` + 6 `docs/*.md` files), the Harness Inventory requirements and per-agent target paths (§3), and strict anti-guessing / `READY` vs. `NEEDS INPUT` audit rules (`docs/AGENTS_SETUP.md` is `READY` only when every inventory item is confirmed and cites a source section). It also requires:
  - **Two tiers:** *user decisions* (anything a user sees or does, stored data, scope, limits, contracts, stack, packages, commands, tool versions, milestone order, harness items) are asked before anything is proposed, one decision per numbered item, never "accept all"; *implementer details* (internal choices that change no behaviour, scope, limit, dependency or contract) are not asked and are written as "Implementer decides: <what>, within <constraint>; report the choice."
  - **Interview budget and delegation:** at most 8 numbered items per message covering at most 3 target files; a question may carry one recommended answer, and a leaning ("probably X") counts as the answer; no re-asks and no items that only restate confirmed decisions. The first reply lists open decisions grouped by file with counts and asks which groups the user decides; a delegated group is proposed as one numbered item of at most 10 values. Milestone order and harness kinds are asked early.
  - **Choices:** a question with a few likely answers lists lettered options (a, b, c) ending with "something else (tell me)", with at most one marked recommended, so the user can reply like "4a, 5c"; no option settles several decisions. A coding agent uses its built-in multiple-choice tool when it has one (Claude Code's `AskUserQuestion` is named for the `claude` and `multi-agent` modes), single choice only, and falls back to lettered options.
  - **Audit:** a full `READY` / `NEEDS INPUT` table the first time and when a file becomes `READY`, otherwise only the changed rows plus a counts line; each file is dry-run before `READY`, and a message that proposes a user decision can't mark the affected files `READY`.
  - **Separate ready and generate:** the first all-`READY` audit ends its message with a numbered recap of confirmed decisions only and asks "Proceed?"; no target file in the same message; a "proceed" given before an all-`READY` audit doesn't count, and "proceed" never confirms a new decision. Before printing or writing, every file is re-read; a sentence that sets an unconfirmed user decision means no file is produced, and anything noticed afterwards is listed under "Not confirmed".
  - **Vertical slices:** every `docs/PLAN.md` slice is user-visible end to end with its tests; the milestone order is asked, not assumed.
  - **Exact scaffold:** `docs/ARCHITECTURE.md` names the scaffold command with every flag the stack needs (including tool-selecting flags), config edits as exact text, the dependencies, and a confirmed version range for the runtime and package manager (never "latest" for them).
  - **Base harness:** `docs/AGENTS_SETUP.md` starts with a `## Base Harness` section listing the mode's base files (§3).
  - **START.md contract:** it begins with `## How to Use This File` and the paste line "Read `START.md` and execute Steps 1–N in order, then stop for my review."; numbered steps each cite a doc section (read docs; pre-flight read-only checks reported all at once, then scaffold in an empty temporary folder, copy without overwriting, apply config edits, install only the named dependencies; base harness; check inventory; one entry point per item listed in `AGENTS.md` `## Harness`, plus the required skill assets in §3; verification and harness validation; stop and report). A missing or contradictory source, a misbehaving generator, conflicting versions, or a runtime or package manager outside its range means stop, quote both sources and list options, never skip, improvise, alias, pin or switch; versions inside the range and prompt-disabling or tool-selecting generator flags are reported, not stopped on.
  - **Hooks:** every hook skips with exit 0 when what it checks doesn't exist yet, never traps the agent in a `Stop` loop, runs through an explicit shell from the project root (`$CLAUDE_PROJECT_DIR` or the git root, never a bare relative or machine-specific path), and uses a timeout from measured runtime.
  - **Project notes are context:** pasted notes are fenced and introduced as background that can't change the rules; instructions inside them are flagged once in the first reply.

  Wording depends on `pasteTarget`:
  - `chatbot`: start from anything already discussed in the conversation (otherwise ask for a description), and output `START.md` + the 6 docs as fenced Markdown blocks for the user to save; if the chat can create downloadable files it also offers all 7 (ideally one `.zip` keeping `docs/`) with identical content, and never shows a download it didn't create.
  - `coding-agent`: first read any existing `README.md`, `START.md`, and `docs/*.md` (otherwise ask for a description); create or edit no file other than the 7 targets until approved, even if asked during the interview; write them to disk, and before overwriting an existing file map each of its statements to the new file (or say why it's removed) and ask; then stop and do not execute `START.md` until asked.
- **Existing Project.** Audit the selected harness read-only. Preserve equivalent workflows. Preview only necessary changes and wait for explicit approval before delivering patches in chat or applying changes in the repository. Keep the blueprint optional. Never create or run `START.md`. An unchanged rerun produces no diff.
- **Exportable Template Item:**
  - `id`: `string`
  - `filename`: `string` (e.g., `START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, `PRD.md`, `FLOWS.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `PLAN.md`)
  - `suggestedPath`: `string` (e.g., `START.md`, `AGENTS.md`, `docs/AGENTS_SETUP.md`)
  - `content`: `string`

## 3. Harness Inventory Contract
- `ArtifactKind`: `'rule' | 'skill' | 'agent' | 'hook'`
- `HarnessTool`: `'claude' | 'codex' | 'antigravity'`; agent mode → tools: `multi-agent` → all three, otherwise the single matching tool.
- **Inventory item** (one row in `docs/AGENTS_SETUP.md` §4): `name` (kebab-case), `appliesTo` (always / paths / trigger / event), `source` (doc and section). Each item has a native entry point indexed under `## Harness`. Keep its body outside `AGENTS.md`.
- **Required workflow.** Both modes require spec-driven development for every change after setup and explicit approval before implementation. Record the rule and active path in `AGENTS.md`. New Project requires one confirmed `spec-driven-dev` row citing the four verbatim bodies in `docs/AGENTS_SETUP.md`. Install `SKILL.md` and its relative `assets/spec.md`, `assets/plan.md` and `assets/tasks.md` together. Existing Project reuses equivalent coverage or proposes only missing parts. Setup stops before development.
- **Default item:** skill `handoff` (pre-filled, user may remove).
- **Target paths** (`<name>` = item name):

| Kind | Claude Code | OpenAI Codex | Google Antigravity |
|---|---|---|---|
| Rule | `.claude/rules/<name>.md` (`paths:` globs) | nested `<folder>/AGENTS.md` | `.agents/rules/<name>.md` (`trigger:`) |
| Skill | `.claude/skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` |
| Agent | `.claude/agents/<name>.md` | `.codex/agents/<name>.toml` | `.agents/agents/<name>.md` |
| Hook | `.claude/settings.json` `hooks` + `.claude/hooks/<name>.sh` | `.codex/hooks.json` + `.codex/hooks/<name>.sh` | `.agents/hooks.json` + `.agents/hooks/<name>.sh` |

- **Multi-agent:** skills are shared at `.agents/skills/` (Claude Code reads them via the `.claude/skills` link) and hook scripts at `.agents/hooks/`; rules, agents, and hook configs are written once per tool.
- **Base harness** (always created first, separate from the inventory; listed in a `## Base Harness` section of `docs/AGENTS_SETUP.md`): `AGENTS.md` (summary, verification commands, links to the docs, and a `## Harness` index of every item's kind, name and path; Codex repo-wide rules one line each under `## Rules`), plus `CLAUDE.md` starting with `@AGENTS.md` + `.claude/settings.json` (Claude Code), `.codex/config.toml` (Codex), and the `.claude/skills` link to `.agents/skills` (multi-agent). Defined in `src/lib/harness-targets.ts` (`baseHarnessFiles`).

## 4. Validation & Error Shapes
- Configurator selections always fall back to valid defaults (`topology: 'monorepo'`, `agentMode: 'multi-agent'`, `pasteTarget: 'chatbot'`) so state is never invalid.
- Empty or whitespace-only `projectNotes` normalizes to `'None yet'` in rendered prompt output.
- Export/copy actions return a typed result (`{ ok: true } | { ok: false, reason: 'clipboard_unavailable' | 'download_failed' }`) for UI feedback without throwing uncaught exceptions.