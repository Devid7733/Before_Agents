---

### `docs/SCHEMA.md`

```markdown
# Data & Contract Schema (`docs/SCHEMA.md`)

## 1. Configurator Selection State
- `topology`: `'monorepo' | 'frontend' | 'backend'`
- `agentMode`: `'multi-agent' | 'claude' | 'codex' | 'antigravity'`
- `pasteTarget`: `'chatbot' | 'coding-agent'` (where the user will paste the prompt: an AI chat, new or already discussing the project, or a coding agent running in the repository)
- `projectNotes`: `string` (optional free-text notes)

## 2. Template & Prompt Output Contracts
- **Generated Prompt Output:** Deterministic `string` formatted as `GATEKEEPER_PROMPT.md` containing the locked topology, target agent mode, optional notes, the 7-file target list (`START.md` + 6 `docs/*.md` files), the Harness Inventory requirements and per-agent target paths (§3), and strict anti-guessing / `READY` vs. `NEEDS INPUT` audit rules (`docs/AGENTS_SETUP.md` is `READY` only when every inventory item is confirmed and cites a source section). Wording depends on `pasteTarget`:
  - `chatbot`: start from anything already discussed in the conversation (otherwise ask for a description), and output `START.md` + the 6 docs as fenced Markdown blocks for the user to save.
  - `coding-agent`: first read any existing `README.md`, `START.md`, and `docs/*.md` (otherwise ask for a description); create or edit no file other than the 7 targets until approved; write them to disk, asking before overwriting an existing file; then stop and do not execute `START.md` until asked.
- **Exportable Template Item:**
  - `id`: `string`
  - `filename`: `string` (e.g., `START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, `PRD.md`, `FLOWS.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `PLAN.md`)
  - `suggestedPath`: `string` (e.g., `START.md`, `AGENTS.md`, `docs/AGENTS_SETUP.md`)
  - `content`: `string`

## 3. Harness Inventory Contract
- `ArtifactKind`: `'rule' | 'skill' | 'agent' | 'hook'`
- `HarnessTool`: `'claude' | 'codex' | 'antigravity'`; agent mode → tools: `multi-agent` → all three, otherwise the single matching tool.
- **Inventory item** (one row in `docs/AGENTS_SETUP.md` §4): `name` (kebab-case), `appliesTo` (always / paths / trigger / event), `source` (doc and section). Each item becomes its own file per target tool; items are never merged into `AGENTS.md`, which only indexes them under `## Harness`.
- **Default item:** skill `handoff` (pre-filled, user may remove).
- **Target paths** (`<name>` = item name):

| Kind | Claude Code | OpenAI Codex | Google Antigravity |
|---|---|---|---|
| Rule | `.claude/rules/<name>.md` (`paths:` globs) | nested `<folder>/AGENTS.md` | `.agents/rules/<name>.md` (`trigger:`) |
| Skill | `.claude/skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` |
| Agent | `.claude/agents/<name>.md` | `.codex/agents/<name>.toml` | `.agents/agents/<name>.md` |
| Hook | `.claude/settings.json` `hooks` + `.claude/hooks/<name>.sh` | `.codex/hooks.json` + `.codex/hooks/<name>.sh` | `.agents/hooks.json` + `.agents/hooks/<name>.sh` |

- **Multi-agent:** skills are shared at `.agents/skills/` (Claude Code reads them via the `.claude/skills` link) and hook scripts at `.agents/hooks/`; rules, agents, and hook configs are written once per tool.
- **Base harness** (always created, separate from the inventory): `AGENTS.md`, plus `CLAUDE.md` + `.claude/settings.json` (Claude Code), `.codex/config.toml` (Codex), and the `.claude/skills` link (multi-agent).

## 4. Validation & Error Shapes
- Configurator selections always fall back to valid defaults (`topology: 'monorepo'`, `agentMode: 'multi-agent'`, `pasteTarget: 'chatbot'`) so state is never invalid.
- Empty or whitespace-only `projectNotes` normalizes to `'None yet'` in rendered prompt output.
- Export/copy actions return a typed result (`{ ok: true } | { ok: false, reason: 'clipboard_unavailable' | 'download_failed' }`) for UI feedback without throwing uncaught exceptions.