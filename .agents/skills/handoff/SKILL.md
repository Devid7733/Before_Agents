---
name: handoff
description: Write a concise handoff when pausing work or passing a slice to another agent (Claude Code, Codex, Antigravity). Use at the end of a slice, before context runs out, or when the user asks for a handoff.
---

# Handoff

Produce a short handoff in the chat (not in `docs/`) with these sections:

1. **Slice** — which `docs/PLAN.md` milestone/slice was worked on.
2. **Done** — files created/changed, one line each.
3. **Verification** — results of `pnpm typecheck`, `pnpm lint`, `pnpm test` (and `pnpm build` if config/export changed). Paste failures verbatim; never claim a pass you didn't run.
4. **Open items** — blockers, decisions needed from the user, known gaps.
5. **Next step** — the single next slice from `docs/PLAN.md`.

Rules:
- Keep it under ~25 lines.
- Don't write session logs or progress diaries into `docs/`.
- Reference specs by path (`docs/SCHEMA.md` §2) instead of restating them.
