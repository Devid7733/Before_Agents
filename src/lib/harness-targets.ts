// Where each kind of harness item (rule, skill, agent, hook) lives per coding agent
// (docs/SCHEMA.md §3). Shared by the gatekeeper prompt and the starter templates so
// both tell the agent to write one file per item instead of one combined Markdown file.
//
// Paths and formats verified against vendor docs (2026-12):
// - Claude Code: code.claude.com/docs/en/{memory,skills,sub-agents,hooks}
// - OpenAI Codex: developers.openai.com/codex/{skills,subagents,hooks}
// - Google Antigravity: antigravity.google/docs/{rules,subagents,hooks}
import type { AgentMode } from "./config";

export const HARNESS_TOOLS = ["claude", "codex", "antigravity"] as const;
export type HarnessTool = (typeof HARNESS_TOOLS)[number];

export const HARNESS_TOOL_LABELS: Record<HarnessTool, string> = {
  claude: "Claude Code",
  codex: "OpenAI Codex",
  antigravity: "Google Antigravity",
};

/** Coding agents each agent mode targets, in display order. */
export const MODE_TOOLS: Record<AgentMode, readonly HarnessTool[]> = {
  "multi-agent": HARNESS_TOOLS,
  claude: ["claude"],
  codex: ["codex"],
  antigravity: ["antigravity"],
};

export const ARTIFACT_KINDS = ["rule", "skill", "agent", "hook"] as const;
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

export interface ArtifactKindInfo {
  label: string;
  plural: string;
  /** What an item of this kind is, as a lower-case phrase. */
  purpose: string;
  /** Which specs justify items of this kind. */
  derivedFrom: string;
  /** Column header for the "when does it apply" column of the inventory table. */
  appliesHeader: string;
}

export const ARTIFACT_KIND_INFO: Record<ArtifactKind, ArtifactKindInfo> = {
  rule: {
    label: "Rule",
    plural: "Rules",
    purpose: "a constraint the agent must follow, either always or only when editing matching paths",
    derivedFrom: "conventions, boundaries, and contracts in `docs/ARCHITECTURE.md` and `docs/SCHEMA.md`",
    appliesHeader: "Applies to (always / paths)",
  },
  skill: {
    label: "Skill",
    plural: "Skills",
    purpose: "a repeatable multi-step procedure the agent loads only when a task calls for it",
    derivedFrom: "recurring workflows in `docs/PLAN.md` and `docs/FLOWS.md`",
    appliesHeader: "When to use",
  },
  agent: {
    label: "Agent",
    plural: "Agents",
    purpose: "a specialist subagent with a narrow role and limited tools that the main agent delegates to",
    derivedFrom: "review, test, or research roles implied by `docs/PRD.md` acceptance criteria and `docs/FLOWS.md` edge cases",
    appliesHeader: "Role and tools",
  },
  hook: {
    label: "Hook",
    plural: "Hooks",
    purpose: "a command that must run deterministically at a lifecycle event instead of relying on the model to remember it",
    derivedFrom: "verification commands and hard guardrails in `docs/ARCHITECTURE.md`",
    appliesHeader: "Event and command",
  },
};

export interface ArtifactTarget {
  /** File path; `<name>` is the inventory item's kebab-case name. */
  path: string;
  /** Script location for hooks whose config file points at a script. */
  script?: string;
  /** What the file must contain for the agent to load it. */
  format: string;
}

const SKILL_FORMAT = "Frontmatter `name` and `description` (when to use it), then the steps.";

const TARGETS: Record<HarnessTool, Record<ArtifactKind, ArtifactTarget>> = {
  claude: {
    rule: {
      path: ".claude/rules/<name>.md",
      format: "Markdown. Add `paths:` frontmatter (a glob list) to load it only for matching files; omit it to load it every session.",
    },
    skill: { path: ".claude/skills/<name>/SKILL.md", format: SKILL_FORMAT },
    agent: {
      path: ".claude/agents/<name>.md",
      format: "Frontmatter `name`, `description`, optional `tools` and `model`; the body is the agent's system prompt.",
    },
    hook: {
      path: ".claude/settings.json",
      script: ".claude/hooks/<name>.sh",
      format:
        'Add `{ "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "..." }] }` under `hooks.<Event>` (`PreToolUse`, `PostToolUse`, `Stop`, ...); reference scripts through `$CLAUDE_PROJECT_DIR`.',
    },
  },
  codex: {
    rule: {
      path: "<folder>/AGENTS.md",
      format:
        "A nested `AGENTS.md` in the folder the rule governs; a repo-wide rule is one line in the root `AGENTS.md`. Not `.codex/rules/`, which holds command-approval policies.",
    },
    skill: { path: ".agents/skills/<name>/SKILL.md", format: SKILL_FORMAT },
    agent: {
      path: ".codex/agents/<name>.toml",
      format: "TOML with `name`, `description`, and `developer_instructions`; optional `model` and `model_reasoning_effort`.",
    },
    hook: {
      path: ".codex/hooks.json",
      script: ".codex/hooks/<name>.sh",
      format:
        '`{ "hooks": { "<Event>": [{ "matcher": "...", "hooks": [{ "type": "command", "command": "...", "timeout": 30 }] }] } }`; project hooks run only once the project is trusted.',
    },
  },
  antigravity: {
    rule: {
      path: ".agents/rules/<name>.md",
      format:
        "Frontmatter `trigger`: `always_on`, `glob` (with `globs`), `model_decision` (with `description`), or `manual`. The folder is flat; max 24,000 bytes per file.",
    },
    skill: { path: ".agents/skills/<name>/SKILL.md", format: SKILL_FORMAT },
    agent: {
      path: ".agents/agents/<name>.md",
      format: "Frontmatter `name`, `description`, optional `tools` and `model` (`inherit`, `flash`, `pro`); the body is the system prompt.",
    },
    hook: {
      path: ".agents/hooks.json",
      script: ".agents/hooks/<name>.sh",
      format:
        '`{ "<name>": { "<Event>": [{ "matcher": "...", "hooks": [{ "type": "command", "command": "...", "timeout": 30 }] }] } }`; events include `PreToolUse`, `PostToolUse`, and `Stop`.',
    },
  },
};

/** Multi-agent repos share skills and hook scripts under `.agents/`; Claude Code reads skills via the `.claude/skills` link. */
const SHARED_SKILL_PATH = ".agents/skills/<name>/SKILL.md";
const SHARED_HOOK_SCRIPT = ".agents/hooks/<name>.sh";

export function artifactTarget(agentMode: AgentMode, tool: HarnessTool, kind: ArtifactKind): ArtifactTarget {
  const target = TARGETS[tool][kind];
  if (agentMode !== "multi-agent") return target;
  if (kind === "skill") {
    return tool === "claude"
      ? { path: SHARED_SKILL_PATH, format: `${SKILL_FORMAT} Claude Code reads it through the \`.claude/skills\` link.` }
      : { ...target, path: SHARED_SKILL_PATH };
  }
  if (kind === "hook") return { ...target, script: SHARED_HOOK_SCRIPT };
  return target;
}

/** Concrete path of one item, e.g. the default `handoff` skill. */
export function itemPath(agentMode: AgentMode, tool: HarnessTool, kind: ArtifactKind, name: string): string {
  return artifactTarget(agentMode, tool, kind).path.replace("<name>", name);
}

const code = (value: string) => `\`${value}\``;

function targetCell(target: ArtifactTarget): string {
  return target.script ? `${code(target.path)} + ${code(target.script)}` : code(target.path);
}

/** Markdown table: one row per kind, one column per coding agent in the mode. */
export function renderTargetTable(agentMode: AgentMode): string {
  const tools = MODE_TOOLS[agentMode];
  const header = `| Kind | ${tools.map((t) => HARNESS_TOOL_LABELS[t]).join(" | ")} |`;
  const divider = `|---|${tools.map(() => "---").join("|")}|`;
  const rows = ARTIFACT_KINDS.map(
    (kind) =>
      `| ${ARTIFACT_KIND_INFO[kind].label} | ${tools.map((t) => targetCell(artifactTarget(agentMode, t, kind))).join(" | ")} |`,
  );
  return [header, divider, ...rows].join("\n");
}

/** Markdown list of the file format each target expects, grouped by coding agent. */
export function renderTargetFormats(agentMode: AgentMode): string {
  return MODE_TOOLS[agentMode]
    .flatMap((tool) => [
      `- **${HARNESS_TOOL_LABELS[tool]}**`,
      ...ARTIFACT_KINDS.map((kind) => {
        const target = artifactTarget(agentMode, tool, kind);
        return `  - ${ARTIFACT_KIND_INFO[kind].label} ${code(target.path)}: ${target.format}`;
      }),
    ])
    .join("\n");
}

/** One bullet per kind: what it is and which specs it comes from. */
export function renderKindGuide(): string {
  return ARTIFACT_KINDS.map((kind) => {
    const info = ARTIFACT_KIND_INFO[kind];
    return `- **${info.plural}**: ${info.purpose}. Derive them from ${info.derivedFrom}.`;
  }).join("\n");
}
