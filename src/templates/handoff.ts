const name = "handoff";
const description = "Write a concise session handoff note when pausing work or passing a slice to another agent.";

export const HANDOFF_SKILL = {
  name,
  description,
  markdown: `---
name: ${name}
description: ${description}
---

Use when pausing work, switching agents, or nearing context limits. Do not start new implementation.

1. Record the current goal, branch or worktree, active milestone/slice, and spec/plan/task status (or state that none exists).
2. List exact files created or modified, and separate uncommitted edits from committed work.
3. Record each verification command actually run with its exit status and key output; mark unrun checks clearly instead of assuming they pass.
4. Capture unresolved blockers, failing tests, doc discrepancies, and pending approvals or decisions verbatim enough to resume without rereading the chat.
5. Name the single next action and exact files or paths to inspect first, then stop without editing source files or running unrelated commands.

Check before finishing: no secrets or tokens included, every claimed result cites real evidence, and the next action stays within approved scope.`,
} as const;
