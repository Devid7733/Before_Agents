import type { AgentMode } from "@/lib/config";
import { itemPath, MODE_TOOLS } from "@/lib/harness-targets";
import { code } from "./md";

export const WORKFLOW_RULE =
  "Use `spec-driven-dev` for every change after setup. Require explicit approval before implementation.";

// Self-contained for static builds. Preserve placeholders and each file's final newline.
export const WORKFLOW_FILES = {
  "SKILL.md": `---
name: spec-driven-dev
description: Required for changes after setup, including fixes and resumed work.
---

Stop after setup. Drafts and reviews never authorize implementation.

1. Check relevant rules, docs, code, tests and commands. Preserve edits. Resolve conflicts. Without access, request minimal redacted evidence and mark work unverified.
   Read only relevant specs. Investigate uncertain impact. New behavior, contract or protected output changes (snapshots, golden files) and unresolved uncertainty require 2–6. Only explicitly authorized typos or local fixes restoring agreed behavior may otherwise skip to 6 (chat only). Stack, constraint, migration or breaking changes always take the architecture path through 2–6.

Reuse existing workflows and records for requirements, clarification, planning, tasks, approval and verification. Fill only gaps. Default to an unused \`specs/features/<slug>/\`. Draft in chat unless writing is authorized. Load templates only as needed per step. Replace placeholders. Omit guidance and unused fields. Use criterion IDs.

2. Draft [spec.md](assets/spec.md).
3. Set CLARIFYING. Check edge, empty and error cases, permissions and dependencies. Record minor defaults as assumptions. Ask all blocking questions together. Stop until resolved. Record decisions before drafting any plan or tasks.
4. Draft [plan.md](assets/plan.md).
5. Order [tasks.md](assets/tasks.md). Set READY once plan and tasks cover all testable criteria and blockers are resolved. Present scope, risks, tasks and exact doc edits together. Await explicit approval. Record APPROVED with revision, scope and decision.
6. Confirm authorization. Check requirements, flows, architecture, schemas, plans and agent rules. Record affected paths or why unchanged. Show exact doc edits and obtain required permission before writing. Apply approved guardrails first or pause dependent work. Reproduce and regression-test fixes where feasible. Verify copy in context. Execute approved tasks sequentially without asking again. Review diff and test expectations. Run required checks. On failure, stop, preserve work and report blocker. Follow assets/tasks.md for full changes. Report changes, evidence, doc impact, pending edits and risks.

Resume from status and next task. Check current files and edits against the approved revision. Reuse valid approval. Only material scope, risk, architecture or contract changes require pausing affected work, revising and seeking fresh approval.
`,
  "assets/spec.md": `# <change> · r1 · DRAFT
- <who> needs <outcome> because <why>
- <current behavior> → <desired behavior>
- In <scope> / Out <exclusions>
- Open <blocker>
- Assumed <assumption>
- Decided <decision>

## Acceptance
- A1 <condition> → <observable result>

Approval <revision, scope, explicit user decision>
`,
  "assets/plan.md": `# Approach
- A1 <files, contracts, dependencies> → <test>
- Risk <impact and mitigation>
- Docs <paths and exact edits or why unchanged>

> Assess security and observability where relevant.
> Architecture requires alternatives, trade-offs, consumers, migration order, irreversible steps, rollback trigger and recovery. Verify migration and recovery safely before rollout.
> For major decisions consider an ADR in the existing location or docs/decisions/NNN-title.md with options, rationale, consequences and superseded record.
`,
  "assets/tasks.md": `# Implementation
- [ ] T1 A1 <files and change> · <check> → <expected> · <evidence>
- Checks <result or optional skip reason>
- Blocked <cause>
- Next <action>
- Docs <applied, pending diff, accepted deferral or unchanged reason>

> Order by dependency. Update in place. Set spec status IN PROGRESS at start. VERIFIED requires evidence for every criterion, passing required checks and an in-scope diff. DONE requires final summary and aligned docs or explicit owner acceptance of recorded deferral. Retain records per repo policy.
`,
} as const;

export function workflowEntry(mode: AgentMode): string {
  return itemPath(mode, MODE_TOOLS[mode][0], "skill", "spec-driven-dev");
}

export function workflowPackage(mode: AgentMode) {
  const folder = workflowEntry(mode).replace(/SKILL\.md$/, "");
  return Object.entries(WORKFLOW_FILES).map(([file, body]) => ({ path: folder + file, body }));
}

export function renderWorkflowPackage(mode: AgentMode): string {
  return workflowPackage(mode)
    .map(({ path, body }) => `#### ${code(path)}\n\n~~~markdown\n${body}~~~`)
    .join("\n\n");
}
