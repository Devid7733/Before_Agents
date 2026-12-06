# User & System Flows (`docs/FLOWS.md`)

## Flow 1: Configure & Copy `GATEKEEPER_PROMPT.md`
1. **Entry:** User opens the home page (`/`).
2. **Selection:** User chooses a project structure (`Monorepo`, `Frontend`, `Backend`), target agent setup (`Multi-Agent`, `Claude Code`, `Codex`, `Antigravity`), and where they will paste the prompt (**AI chat**, the default, or **Coding agent**), optionally entering project notes.
3. **Generate:** User clicks **Generate prompt**. The setup form is replaced by the prompt view: a summary of the chosen setup, an **Edit setup** action, and the deterministically built `GATEKEEPER_PROMPT.md`. Focus moves to the prompt view.
4. **Edit (optional):** User clicks **Edit setup**; the form returns with every choice and the notes kept, and focus returns to the form. Clicking **Generate prompt** again rebuilds the prompt from the current choices.
5. **Copy Action:** User clicks **Copy Prompt**; UI shows brief copied feedback (`Copied`).
6. **Completion:** depends on the paste target, and the prompt view lists these next steps:
   - **AI chat:** user pastes `GATEKEEPER_PROMPT.md` into a new chat or one already discussing the project, answers until every doc is `READY`, saves the printed `START.md` and `docs/` files into the repository, then asks their coding agent to execute `START.md`.
   - **Coding agent:** user pastes `GATEKEEPER_PROMPT.md` as the first message to their coding agent in the repository, answers until every doc is `READY`; the agent writes `START.md` and `docs/` itself and stops; user reviews, then asks it to execute `START.md`.

## Flow 2: Download `GATEKEEPER_PROMPT.md`
1. **Entry:** User is on the prompt view (after **Generate prompt**).
2. **Download:** User clicks **Download `.md`**; the app saves the current prompt as `GATEKEEPER_PROMPT.md` through a client-side file download.
3. **Completion:** The file is saved locally as Markdown with zero server round-trips. If the download cannot start, a non-blocking status message says so and the prompt stays available to copy.

Previews and downloads of `START.md`, `AGENTS.md`, and `docs/*.md` starter templates are out of scope for v1 (`docs/PRD.md` §4).

## Flow 3: States, Errors & Edge Cases
- **Empty Optional Notes:** Blank optional notes render cleanly as `None yet` without broken placeholders or `undefined` strings.
- **Unsupported / Incompatible Combo:** If a user picks a combination with specific notes/caveats, display a clear inline note rather than failing silently.
- **Clipboard Blocked by Browser:** If `navigator.clipboard.writeText` rejects or is unavailable, fall back to a selectable text view / manual copy prompt and show a non-blocking status message.
- **Direct Subpath / 404 Navigation:** Static export generates `out/404.html` and uses `trailingSlash: true`; on Vercel the site is served from `/`, unknown paths show the 404 page, and assets load without 404s.