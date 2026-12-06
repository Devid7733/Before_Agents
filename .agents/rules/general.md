---
trigger: always_on
---

# General rules

- Follow `AGENTS.md` at the repo root; it is the source of truth for commands and boundaries.
- Read the relevant `docs/*.md` spec before implementing a slice; don't guess requirements — ask when a spec is silent.
- Static export only: no API routes, server actions, middleware, or runtime network calls.
- Use `pnpm` for all package operations.
- Keep business logic pure in `src/lib/` with Vitest tests; keep components thin.
- Verify with `pnpm typecheck && pnpm lint && pnpm test` before reporting a slice as done.
