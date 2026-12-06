// Deterministic GATEKEEPER_PROMPT.md builder (docs/SCHEMA.md §2, docs/PRD.md §3).
import {
  AGENT_MODE_LABELS,
  normalizePromptOptions,
  renderNotes,
  TOPOLOGY_LABELS,
  type PasteTarget,
  type PromptOptions,
} from "./config";
import { renderKindGuide, renderTargetFormats, renderTargetTable } from "./harness-targets";

export const GATEKEEPER_FILENAME = "GATEKEEPER_PROMPT.md";

export interface TargetFile {
  path: string;
  purpose: string;
}

/** The 7 files the gatekeeper session produces: START.md + 6 docs/*.md files. */
export const GATEKEEPER_TARGET_FILES: readonly TargetFile[] = [
  { path: "START.md", purpose: "step-by-step bootstrap runner the coding agent executes before building features" },
  { path: "docs/PRD.md", purpose: "problem statement, target users, MVP scope, out of scope, acceptance criteria" },
  { path: "docs/FLOWS.md", purpose: "user and system flows, including states, errors, and edge cases" },
  { path: "docs/ARCHITECTURE.md", purpose: "locked tech stack, directory layout, and verification commands" },
  { path: "docs/SCHEMA.md", purpose: "data shapes, contracts, validation, and error shapes" },
  { path: "docs/PLAN.md", purpose: "milestones broken into small, testable vertical slices" },
  {
    path: "docs/AGENTS_SETUP.md",
    purpose: "agent harness blueprint for the locked agent mode, including the Harness Inventory of rules, skills, agents, and hooks",
  },
];

export function buildGatekeeperPrompt(input?: Partial<Record<keyof PromptOptions, unknown>>): string {
  const options = normalizePromptOptions(input);
  const topology = TOPOLOGY_LABELS[options.topology];
  const agentMode = AGENT_MODE_LABELS[options.agentMode];
  const docsCount = GATEKEEPER_TARGET_FILES.filter((f) => f.path.startsWith("docs/")).length;

  const targetList = GATEKEEPER_TARGET_FILES.map(
    (file, i) => `${i + 1}. \`${file.path}\` — ${file.purpose}`,
  ).join("\n");
  const wording = PASTE_TARGET_WORDING[options.pasteTarget];
  const startRequirements =
    "`START.md` must tell the coding agent to read the docs, set up the base harness, check the Harness Inventory against the specs, create each inventory item as its own file at the paths above, scaffold the project skeleton, validate every created file, and stop for my review before implementing `docs/PLAN.md`.";

  return `# ${GATEKEEPER_FILENAME}

${wording.intro}

## Locked Configuration
These choices are final. Do not ask me to change them and do not propose alternatives.
- **Project Topology:** ${topology}
- **Target Agent Mode:** ${agentMode}

## Project Notes
${renderNotes(options.projectNotes)}

## Target Files
By the end of this session you will produce exactly these ${GATEKEEPER_TARGET_FILES.length} files:
${targetList}

## Harness Inventory
\`docs/AGENTS_SETUP.md\` must contain a Harness Inventory: one table per kind listing every item the specs justify. Each item becomes its own file in the coding agent's harness, never a section of one combined Markdown file.

${renderKindGuide()}

For every item record its kebab-case name, when it applies (always, paths, trigger, or event), and the doc section it comes from. Each item is written to these paths (\`<name>\` is the item's name):

${renderTargetTable(options.agentMode)}

File formats:
${renderTargetFormats(options.agentMode)}

Propose candidate items from my answers, mark them unconfirmed until I agree, and ask me about each kind. If the specs justify no items of a kind, list it under "Considered, not needed" with the reason. Do not invent items to fill a table.

## Rules
1. **No guessing.** Never invent requirements, names, tech choices, data fields, limits, or numbers I have not confirmed. If something is missing or ambiguous, ask.
2. Ask focused questions, a few at a time, grouped by the target file they unblock.
3. Treat the Locked Configuration as fixed context for every file.
4. Keep scope to what I confirm. List anything I mention as "later" under out of scope instead of planning it.
5. Do not generate any target file until the audit below is fully \`READY\` and I say to proceed.${wording.extraRule ? `\n6. ${wording.extraRule}` : ""}

## Audit
After every round of answers, audit the ${docsCount} \`docs/*.md\` files and report each one in a table:

| File | Status | Missing |
|---|---|---|

- \`READY\` — enough confirmed information to write the file without assumptions.
- \`NEEDS INPUT\` — list exactly what is still missing.

\`docs/AGENTS_SETUP.md\` is \`READY\` only when every inventory item is confirmed and cites its source doc section, and every kind is either populated or listed under "Considered, not needed" with a reason.

## Generation
When all ${docsCount} \`docs/*.md\` files are \`READY\` and I confirm, ${wording.generation(docsCount)} ${startRequirements}${wording.afterGeneration ? ` ${wording.afterGeneration}` : ""}

## Begin
${wording.begin}
`;
}

interface PasteTargetWording {
  intro: string;
  extraRule?: string;
  generation: (docsCount: number) => string;
  afterGeneration?: string;
  begin: string;
}

/** Prompt wording that depends on where the prompt is pasted (docs/SCHEMA.md §2). */
const PASTE_TARGET_WORDING: Record<PasteTarget, PasteTargetWording> = {
  chatbot: {
    intro:
      "You are a strict specification gatekeeper for a new software project. Your job is to help me produce a complete, unambiguous set of planning documents that an AI coding agent will execute. Do not write application code.",
    generation: (n) =>
      `output \`START.md\` and the ${n} \`docs/*.md\` files, each under a heading with its path and inside its own fenced Markdown block, so I can save them into my repository.`,
    begin:
      "If we have already discussed this project earlier in this conversation, start from that: summarize what you understood in a few bullets, run the first audit, and ask only for what is still missing. Otherwise, ask me to describe the project in a few sentences, then run the first audit.",
  },
  "coding-agent": {
    intro:
      "You are a strict specification gatekeeper for a new software project, working as a coding agent inside my repository. Your job is to help me produce a complete, unambiguous set of planning documents that a coding agent will execute. Do not write application code.",
    extraRule:
      "Until I approve the generated files, do not scaffold the project, install dependencies, run setup commands, or create or edit any file other than the target files above.",
    generation: (n) =>
      `write \`START.md\` and the ${n} \`docs/*.md\` files to those paths in the repository, creating \`docs/\` if needed. If a target file already exists, show me what would change and ask before overwriting it.`,
    afterGeneration:
      "Then stop and list the files you wrote. Do not execute `START.md` until I ask you to.",
    begin:
      "First read any `README.md`, `START.md`, and `docs/*.md` that already exist in the repository. If there are any, summarize what they already settle in a few bullets, run the first audit against them, and ask only for what is still missing. Otherwise, ask me to describe the project in a few sentences, then run the first audit.",
  },
};
