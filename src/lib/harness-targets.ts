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
        'Add `{ "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "bash \\"$CLAUDE_PROJECT_DIR/<script>\\"" }] }` under `hooks.<Event>` (`PreToolUse`, `PostToolUse`, `Stop`, ...). A hook blocks by exiting with code 2 and a reason on stderr; a `Stop` hook must exit 0 when its input has `stop_hook_active: true`.',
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
        '`{ "hooks": { "<Event>": [{ "matcher": "...", "hooks": [{ "type": "command", "command": "...", "timeout": <seconds> }] }] } }`; run the script with `sh "$(git rev-parse --show-toplevel)/<script>"`, and put any Windows-only invocation in `commandWindows`, saying which shell it assumes. A hook blocks by exiting with code 2 and a reason on stderr. Project hooks run only once the project is trusted.',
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
        '`{ "<name>": { "<Event>": [...] } }`. `PreToolUse` and `PostToolUse` take matcher groups (`[{ "matcher": "edit_file|write_file", "hooks": [{ "type": "command", "command": "..." }] }]`; the edited path is `toolCall.args.Path` in the JSON input); `Stop`, `SessionStart`, `PreInvocation` and `PostInvocation` take a flat list of handlers with no matcher. A hook blocks by printing JSON to stdout (`{"decision":"deny"}` for `PreToolUse`, `{"decision":"continue"}` to keep a `Stop` going), not by exit code; a `Stop` hook must not continue when its input has `continuationActive: true`; `PostToolUse` has no feedback channel. Run the script with `bash "$(git rev-parse --show-toplevel)/<script>"`.',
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

export interface BaseHarnessFile {
  path: string;
  /** What the file must contain. */
  contents: string;
}

/**
 * Files every repo in the mode gets before any inventory item: the entry points each coding agent
 * loads, plus config. `AGENTS.md` is shared by all three tools (Claude Code reaches it via CLAUDE.md).
 */
export function baseHarnessFiles(agentMode: AgentMode): BaseHarnessFile[] {
  const tools = MODE_TOOLS[agentMode];
  const files: BaseHarnessFile[] = [
    {
      path: "AGENTS.md",
      contents:
        "a short project summary, the verification commands from `docs/ARCHITECTURE.md`, links to the six docs, and a `## Harness` section listing every inventory item's kind, name, and path (never its content)" +
        (tools.includes("codex") ? "; Codex repo-wide rules go here too, one line each under `## Rules`" : ""),
    },
  ];
  if (tools.includes("claude")) {
    files.push(
      { path: "CLAUDE.md", contents: "first line `@AGENTS.md`, so Claude Code loads the shared instructions" },
      { path: ".claude/settings.json", contents: "valid JSON holding the inventory's Claude Code hooks, or `{}` if there are none" },
    );
  }
  if (tools.includes("codex")) {
    files.push({ path: ".codex/config.toml", contents: "valid TOML with any project settings the specs justify (a comment-only file is fine)" });
  }
  if (agentMode === "multi-agent") {
    files.push({
      path: ".claude/skills",
      contents: "a relative link to `../.agents/skills` so Claude Code reads the shared skills (copy the folder if links are not supported)",
    });
  }
  return files;
}

/** Markdown list of the base harness files for the mode. */
export function renderBaseHarness(agentMode: AgentMode): string {
  return baseHarnessFiles(agentMode)
    .map((file) => `- ${code(file.path)}: ${file.contents}.`)
    .join("\n");
}

/** One bullet per kind: what it is and which specs it comes from. */
export function renderKindGuide(): string {
  return ARTIFACT_KINDS.map((kind) => {
    const info = ARTIFACT_KIND_INFO[kind];
    return `- **${info.plural}**: ${info.purpose}. Derive them from ${info.derivedFrom}.`;
  }).join("\n");
}
