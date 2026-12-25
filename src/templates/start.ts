import { TOPOLOGY_LABELS } from "@/lib/config";
import { ARTIFACT_KIND_INFO, ARTIFACT_KINDS, renderTargetFormats, renderTargetTable } from "@/lib/harness-targets";
import { AGENT_NAMES, HARNESS_FILES, LOCAL_IGNORES, MACHINE_STEPS, TOPOLOGY_DIRS } from "./harness";
import { code, joinNames, md } from "./md";
import { BLOCK_ENV_READ_RULE, blockEnvReadScriptPath } from "./block-env-read";
import { WORKFLOW_RULE, workflowEntry } from "./spec-driven-dev";
import type { TemplateOptions } from "./types";

export function buildStartTemplate({ topology, agentMode }: TemplateOptions): string {
  const harness = HARNESS_FILES[agentMode];
  const ignores = LOCAL_IGNORES[agentMode];
  const machineSteps = MACHINE_STEPS[agentMode];
  const hasSkillsLink = harness.some((f) => f.linkTo);
  const multiTool = AGENT_NAMES[agentMode].length > 1;
  const topologyLabel = TOPOLOGY_LABELS[topology];
  const dirs = TOPOLOGY_DIRS[topology].map((d) => code(d.path)).join(", ");

  return md(
    "# Project Bootstrap & Setup Guide (`START.md`)",
    "",
    "Use this file to set up the workspace and agent harness **step by step** before building application features. Do NOT jump straight into implementing features.",
    "",
    "## How to Use This File",
    `Tell your coding agent (${joinNames(AGENT_NAMES[agentMode])}):`,
    "> Read `START.md` and execute Steps 1 through 6 in order. Stop after Step 6 for my review before starting Milestone 1 in `docs/PLAN.md`.",
    "",
    "---",
    "",
    "## Step 1: Read Specs & Harness Blueprint",
    "- Read `docs/AGENTS_SETUP.md` and `docs/ARCHITECTURE.md` first, then review `docs/PRD.md`, `docs/FLOWS.md`, `docs/SCHEMA.md`, and `docs/PLAN.md`.",
    "- Note the locked tech stack, folder conventions, and verification commands defined in `docs/ARCHITECTURE.md`.",
    "- Before writing, check the required skill row and four sources in `docs/AGENTS_SETUP.md` §6, plus the required `block-env-read` hook row and package in §7. Stop and report any missing source, conflict or unsafe path. Preserve existing files and directories.",
    "",
    "## Step 2: Set Up the Base Harness",
    "Using `docs/AGENTS_SETUP.md`:",
    ...harness.filter((f) => !f.linkTo).map((f) => `- Create ${code(f.path)} (${f.description}).`),
    ignores.length > 0
      ? `- Create \`.gitignore\` with build/dependency ignores and local override exclusions (${ignores.map(code).join(", ")}).`
      : "- Create `.gitignore` with build and dependency ignores.",
    hasSkillsLink &&
      "- Link `.claude/skills` to `../.agents/skills` via a relative symlink (verify Git mode `120000` where supported), and get explicit approval for any fallback.",
    "",
    "## Step 3: Analyze the Specs & Confirm the Harness Inventory",
    "Read the Harness Inventory in `docs/AGENTS_SETUP.md`, then check it against the specs, one kind at a time:",
    ...ARTIFACT_KINDS.map((kind) => {
      const info = ARTIFACT_KIND_INFO[kind];
      return `- **${info.plural}** (${info.purpose}): look in ${info.derivedFrom}.`;
    }),
    "- Each item you will create must have a name, when it applies, and a cited source section. Skip kinds listed under \"Considered, not needed\".",
    "- If the specs justify an item the inventory lacks, do NOT create it. List it as a proposed addition in the Step 6 summary.",
    "",
    "## Step 4: Install the Inventory",
    "Create each native entry point at these paths (`<name>` is the item's name). Never merge items into `AGENTS.md` or into one combined Markdown file:",
    "",
    renderTargetTable(agentMode),
    "",
    "File formats:",
    renderTargetFormats(agentMode),
    "",
    "- Write each item's content from its cited spec section, not generic boilerplate.",
    "- Copy all four §6 bodies verbatim to their labelled paths without the outer fences. Keep placeholders intact.",
    `- Add this rule verbatim (do not paraphrase) to the boundaries in \`AGENTS.md\` — ${WORKFLOW_RULE}`,
    `- Copy the §7 \`block-env-read\` script verbatim to ${code(blockEnvReadScriptPath(agentMode))} without the outer fence, merge its \`PreToolUse\` entry into each tool config, and add this rule verbatim (do not paraphrase) to the boundaries in \`AGENTS.md\` — ${BLOCK_ENV_READ_RULE}`,
    `- For this skill, index only ${code(workflowEntry(agentMode))}.`,
    "- For hooks, add the event entry to the config file and put the command in its own script; keep commands fast and non-interactive.",
    multiTool &&
      "- Write each rule, agent, and hook once per coding agent, using that agent's own tool and matcher names; skills and hook scripts (taking `claude|codex|antigravity`) are shared.",
    multiTool
      ? "- Add one line per tool file to the `## Harness` index in `AGENTS.md` (kind, name, path; never collapse 3 tool files into 1 line)."
      : "- Add one line per item to the `## Harness` index in `AGENTS.md` (kind, name, path).",
    "- Do NOT create empty folders or placeholder files for kinds with no items.",
    "",
    `## Step 5: Scaffold the ${topologyLabel} Project Skeleton`,
    "Using `docs/ARCHITECTURE.md`:",
    `- Initialize the ${topologyLabel.toLowerCase()} project skeleton (${dirs}) with the locked tech stack, without building full features yet.`,
    "- Keep session logs and progress diaries out of `docs/`.",
    "",
    "## Step 6: Run Sanity Checks & Pause for Review",
    `- Run the baseline verification commands from \`docs/ARCHITECTURE.md\`${hasSkillsLink ? " and verify `.claude/skills` linking/syncing" : ""}.`,
    "- Validate every harness file: JSON and TOML parse, frontmatter has the required fields, each path matches §5 of `docs/AGENTS_SETUP.md`, and each hook script runs once by hand without error.",
    multiTool &&
      "- Verify 3-tool parity for every Rule, Agent, and Hook (no Claude-only output, no path-scoped Rule flattened into root `AGENTS.md`).",
    "- For `spec-driven-dev`, verify all four bodies and relative links against §6. Check the verbatim rule and single index entry.",
    "- For `block-env-read`, verify against §7 that `.env` is blocked and `.env.example` is allowed from both the project root and a subfolder.",
    machineSteps.length > 0
      ? `- Note any one-time machine-level steps outside the repo: ${machineSteps.join("; ")}.`
      : "- Note any one-time machine-level steps outside the repo.",
    "- **Stop here and report a concise summary**: a table of created harness items (kind, name, source, files), other created files, proposed inventory additions, and any blockers, so the user can review before starting Milestone 1 in `docs/PLAN.md`.",
    "- Wait for a development request. Setup approval alone never authorizes implementation.",
  );
}
