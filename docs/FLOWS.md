# User & System Flows (`docs/FLOWS.md`)

## Flow 1: Configure & Copy `GATEKEEPER_PROMPT.md`
1. **Entry:** User opens the home page (`/`).
2. **Selection:** User chooses a project structure (`Monorepo`, `Frontend`, `Backend`) and target agent setup (`Multi-Agent`, `Claude Code`, `Codex`, `Antigravity`), optionally entering project notes.
3. **Generate:** User clicks **Generate prompt**. The setup form is replaced by the prompt view: a summary of the chosen setup, an **Edit setup** action, and the deterministically built `GATEKEEPER_PROMPT.md`. Focus moves to the prompt view.
4. **Edit (optional):** User clicks **Edit setup**; the form returns with every choice and the notes kept, and focus returns to the form. Clicking **Generate prompt** again rebuilds the prompt from the current choices.
5. **Copy Action:** User clicks **Copy Prompt**; UI shows brief copied feedback (`Copied`).
6. **Completion:** User pastes `GATEKEEPER_PROMPT.md` into their external chatbot session.

## Flow 2: Inspect & Download Individual `.md` Templates
1. **Entry:** User navigates to or switches tabs in the template previewer (`START.md`, `AGENTS.md`, `AGENTS_SETUP.md`, and `docs/*.md` starter templates).
2. **Selection:** User filters or selects a template for their chosen topology/agent mode.
3. **Download / Copy:** User clicks **Download `.md`** (triggers client-side file download) or **Copy File**.
4. **Completion:** File is saved locally as Markdown with zero server round-trips.

## Flow 3: States, Errors & Edge Cases
- **Empty Optional Notes:** Blank optional notes render cleanly as `None yet` without broken placeholders or `undefined` strings.
- **Unsupported / Incompatible Combo:** If a user picks a combination with specific notes/caveats, display a clear inline note rather than failing silently.
- **Clipboard Blocked by Browser:** If `navigator.clipboard.writeText` rejects or is unavailable, fall back to a selectable text view / manual copy prompt and show a non-blocking status message.
- **Direct Subpath / 404 Navigation on GitHub Pages:** Static export generates `out/404.html` and uses `trailingSlash: true` with `basePath` so assets load without 404s.