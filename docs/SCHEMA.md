---

### `docs/SCHEMA.md`

```markdown
# Data & Contract Schema (`docs/SCHEMA.md`)

## 1. Configurator Selection State
- `topology`: `'monorepo' | 'frontend' | 'backend'`
- `agentMode`: `'multi-agent' | 'claude' | 'codex' | 'antigravity'`
- `projectNotes`: `string` (optional free-text notes)
- `selectedTemplateId`: `string` (identifier for active template preview/download)

## 2. Template & Prompt Output Contracts
- **Generated Prompt Output:** Deterministic `string` formatted as `GATEKEEPER_PROMPT.md` containing the locked topology, target agent mode, optional notes, the 7-file target list (`START.md` + 6 `docs/*.md` files), and strict anti-guessing / `READY` vs. `NEEDS INPUT` audit rules.
- **Exportable Template Item:**
  - `id`: `string`
  - `filename`: `string` (e.g., `START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, `PRD.md`, `FLOWS.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `PLAN.md`)
  - `suggestedPath`: `string` (e.g., `START.md`, `AGENTS.md`, `docs/AGENTS_SETUP.md`)
  - `content`: `string`

## 3. Validation & Error Shapes
- Configurator selections always fall back to valid defaults (`topology: 'monorepo'`, `agentMode: 'multi-agent'`) so state is never invalid.
- Empty or whitespace-only `projectNotes` normalizes to `'None yet'` in rendered prompt output.
- Export/copy actions return a typed result (`{ ok: true } | { ok: false, reason: 'clipboard_unavailable' | 'download_failed' }`) for UI feedback without throwing uncaught exceptions.