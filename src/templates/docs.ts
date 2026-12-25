// Starter templates for the 6 docs/*.md files. Section headings follow the
// canonical docs; project-specific content stays as _TODO_ placeholders.
import { AGENT_MODE_LABELS, TOPOLOGY_LABELS } from "@/lib/config";
import {
  ARTIFACT_KIND_INFO,
  ARTIFACT_KINDS,
  renderTargetFormats,
  renderTargetTable,
  type ArtifactKind,
} from "@/lib/harness-targets";
import { renderTree } from "@/lib/tree";
import { DEFAULT_SKILL, HARNESS_FILES, repoTreePaths } from "./harness";
import { code, fence, md, type Line } from "./md";
import { renderBlockEnvReadPackage } from "./block-env-read";
import { renderWorkflowPackage } from "./spec-driven-dev";
import type { TemplateOptions } from "./types";

export function buildRepoTree({ topology, agentMode }: TemplateOptions): string {
  return renderTree("<repo-root>/", repoTreePaths(topology, agentMode));
}

export function buildPrdTemplate({ topology }: TemplateOptions): string {
  return md(
    "# Product Requirements Document (`docs/PRD.md`)",
    "",
    "## 1. Problem Statement",
    "_TODO: the problem, who has it, and why it matters now._",
    "",
    "## 2. Target Users",
    "- _TODO: primary user group and what they need._",
    "",
    `## 3. MVP Scope (${TOPOLOGY_LABELS[topology]})`,
    "- _TODO: each must-have capability, one line each._",
    "",
    "## 4. Out of Scope (v1)",
    "- _TODO: explicitly excluded features._",
    "",
    "## 5. Acceptance Criteria",
    "- _TODO: observable, testable outcomes, including the verification commands that must pass._",
  );
}

export function buildFlowsTemplate(): string {
  return md(
    "# User & System Flows (`docs/FLOWS.md`)",
    "",
    "## Flow 1: _TODO: flow name_",
    "1. **Entry:** _TODO: where the user or system starts._",
    "2. **Action:** _TODO: what the user does._",
    "3. **System Response:** _TODO: what the system does in response._",
    "4. **Completion:** _TODO: the end state._",
    "",
    "## Flow 2: States, Errors & Edge Cases",
    "- **Empty State:** _TODO_",
    "- **Error / Failure:** _TODO_",
    "- **Edge Case:** _TODO_",
  );
}

export function buildArchitectureTemplate(options: TemplateOptions): string {
  return md(
    "# Architecture (`docs/ARCHITECTURE.md`)",
    "",
    "## 1. Locked Tech Stack",
    `- **Topology:** ${TOPOLOGY_LABELS[options.topology]}`,
    "- **Language / Framework:** _TODO_",
    "- **Data / Storage:** _TODO_",
    "- **Package Manager:** _TODO_",
    "- **Hosting / CI:** _TODO_",
    "",
    "## 2. Project Directory Layout",
    fence("text", buildRepoTree(options)),
    "",
    "_TODO: expand the source folders to match the locked stack._",
    "",
    "## 3. Verification Commands",
    "- **Typecheck:** _TODO_",
    "- **Lint:** _TODO_",
    "- **Test:** _TODO_",
    "- **Build:** _TODO_",
  );
}

export function buildSchemaTemplate(): string {
  return md(
    "# Data & Contract Schema (`docs/SCHEMA.md`)",
    "",
    "## 1. Core Data Shapes",
    "- `_TODO_`: _TODO: field types and allowed values._",
    "",
    "## 2. Contracts",
    "- _TODO: inputs and outputs between modules, APIs, or files._",
    "",
    "## 3. Validation & Error Shapes",
    "- _TODO: defaults, validation rules, and typed error results._",
  );
}

export function buildPlanTemplate({ topology, agentMode }: TemplateOptions): string {
  // Top-level harness entries: root files as-is, nested files collapsed to their folder.
  const harnessRoots = HARNESS_FILES[agentMode].map((f) => {
    const [root, ...rest] = f.path.split("/");
    return rest.length > 0 ? `${root}/` : root;
  });
  const harnessList = [...new Set(harnessRoots), ".gitignore"];

  return md(
    "# Implementation Plan (`docs/PLAN.md`)",
    "",
    "## Setup Checkpoint (Completed via `START.md`)",
    `- Base harness created (${harnessList.map(code).join(", ")}), each Harness Inventory item from \`docs/AGENTS_SETUP.md\` installed with its required assets, and ${TOPOLOGY_LABELS[topology].toLowerCase()} project skeleton scaffolded; user reviews before Milestone 1.`,
    "",
    "## Milestone 1: _TODO: milestone name_",
    "- **Slice 1.1:** _TODO: smallest testable vertical slice._",
    "- **Slice 1.2:** _TODO_",
    "",
    "## Milestone 2: _TODO: milestone name_",
    "- **Slice 2.1:** _TODO_",
  );
}

const TODO_SOURCE = "_TODO: doc and section_";

function inventoryTable(kind: ArtifactKind, index: number): Line[] {
  const info = ARTIFACT_KIND_INFO[kind];
  const purpose = info.purpose.charAt(0).toUpperCase() + info.purpose.slice(1);
  return [
    `### 4.${index + 1} ${info.plural}`,
    `${purpose}. Derive from ${info.derivedFrom}.`,
    "",
    `| Name | ${info.appliesHeader} | Source |`,
    "|---|---|---|",
    kind === "skill" && "| `spec-driven-dev` | Every change after setup | Required · §6 |",
    kind === "skill" && `| ${code(DEFAULT_SKILL.name)} | ${DEFAULT_SKILL.whenToUse} | Default (remove if not wanted) |`,
    kind === "hook" && "| `block-env-read` | `PreToolUse` (blocks `.env`/`.env.*`; allows example/sample/template/dist) | Required · §7 |",
    `| _TODO_ | _TODO_ | ${TODO_SOURCE} |`,
    "",
  ];
}

export function buildAgentsSetupTemplate(options: TemplateOptions): string {
  const harness = HARNESS_FILES[options.agentMode];
  const isMultiAgent = options.agentMode === "multi-agent";
  return md(
    "# Agent & Harness Setup Blueprint (`docs/AGENTS_SETUP.md`)",
    "",
    "## 1. Selected Configuration",
    `- **Project Topology:** ${TOPOLOGY_LABELS[options.topology]}`,
    `- **Target Agent Mode:** ${AGENT_MODE_LABELS[options.agentMode]}`,
    "",
    "## 2. Target Directory Structure",
    fence("text", buildRepoTree(options)),
    "",
    "Harness Inventory items (§4) use native entry points at the paths in §5.",
    "",
    "## 3. Base Harness Files",
    ...harness.map((f) => `- ${code(f.linkTo ? `${f.path} -> ${f.linkTo}` : f.path)} — ${f.description}`),
    "",
    "## 4. Harness Inventory",
    isMultiAgent
      ? "Every rule, skill, agent, and hook this project needs, derived from the specs. Each row has a native entry point (§5) across all three tools for rules, agents, and hooks; skills and hook scripts are shared under `.agents/`. Keep constraints and spec thresholds in Rules citing `docs/*.md`, never inside Skills, and never merge items into `AGENTS.md`. Every row cites the doc section that justifies it."
      : "Every rule, skill, agent, and hook this project needs, derived from the specs. Each row has a native entry point (§5); keep constraints and spec thresholds in Rules citing `docs/*.md`, never inside Skills, and never merge items into `AGENTS.md`. Every row cites the doc section that justifies it.",
    "",
    ...ARTIFACT_KINDS.flatMap(inventoryTable),
    `### 4.${ARTIFACT_KINDS.length + 1} Considered, Not Needed`,
    "- _TODO: kind and name, and why the specs do not need it._",
    "",
    "## 5. Where Each Item Goes",
    "`<name>` is the row's name. Create only rows listed in §4, and no empty folders or placeholder files.",
    "",
    renderTargetTable(options.agentMode),
    "",
    "File formats:",
    renderTargetFormats(options.agentMode),
    "",
    "## 6. spec-driven-dev",
    "Confirm this required package and its source explicitly before READY. Keep placeholders intact until drafting real work. Load assets only as needed.",
    "",
    renderWorkflowPackage(options.agentMode),
    "",
    "## 7. block-env-read",
    "Confirm this required hook package and its wiring before READY.",
    "",
    renderBlockEnvReadPackage(options.agentMode),
  );
}
