// Harness and layout facts per agent mode / topology, derived from the canonical
// multi-agent blueprint (docs/AGENTS_SETUP.md, START.md). The base harness holds
// only entry points and config files; project-specific rules, skills, agents, and
// hooks come from the Harness Inventory (src/lib/harness-targets.ts).
import type { AgentMode, Topology } from "@/lib/config";
import { GATEKEEPER_TARGET_FILES } from "@/lib/gatekeeper-prompt";
import { itemPath, MODE_TOOLS } from "@/lib/harness-targets";

export interface HarnessFile {
  path: string;
  /** Set for symlinks: the relative link target. */
  linkTo?: string;
  description: string;
}

const AGENTS_MD: HarnessFile = {
  path: "AGENTS.md",
  description: "lean repo rules, commands, boundaries, `docs/` index, and a one-line index of harness items",
};
const CLAUDE_MD: HarnessFile = { path: "CLAUDE.md", description: "imports the repo rules with `@AGENTS.md`" };
const CLAUDE_SKILLS_LINK: HarnessFile = {
  path: ".claude/skills",
  linkTo: "../.agents/skills",
  description: "relative symlink to the shared skills",
};
const CLAUDE_SETTINGS: HarnessFile = {
  path: ".claude/settings.json",
  description: "Claude Code project settings, permissions, and hooks",
};
const CODEX_CONFIG: HarnessFile = { path: ".codex/config.toml", description: "Codex project config" };

/** Base harness: entry points and config files every project in the mode gets. */
export const HARNESS_FILES: Record<AgentMode, readonly HarnessFile[]> = {
  "multi-agent": [AGENTS_MD, CLAUDE_MD, CLAUDE_SKILLS_LINK, CLAUDE_SETTINGS, CODEX_CONFIG],
  claude: [AGENTS_MD, CLAUDE_MD, CLAUDE_SETTINGS],
  codex: [AGENTS_MD, CODEX_CONFIG],
  antigravity: [AGENTS_MD],
};

/** Skill pre-filled in every Harness Inventory; the user may remove it. */
export const DEFAULT_SKILL = {
  name: "handoff",
  whenToUse: "Pausing work or passing a slice to another agent",
} as const;

/** Path of the default skill for the mode (shared under `.agents/` unless Claude Code only). */
export function defaultSkillPath(agentMode: AgentMode): string {
  return itemPath(agentMode, MODE_TOOLS[agentMode][0], "skill", DEFAULT_SKILL.name);
}

export const AGENT_NAMES: Record<AgentMode, readonly string[]> = {
  "multi-agent": ["Claude Code", "OpenAI Codex", "Google Antigravity"],
  claude: ["Claude Code"],
  codex: ["OpenAI Codex"],
  antigravity: ["Google Antigravity"],
};

const CLAUDE_IGNORES = ["CLAUDE.local.md", ".claude/settings.local.json"];
const CODEX_IGNORES = [".codex/*.local.*"];

/** Local override files each agent mode should keep out of Git. */
export const LOCAL_IGNORES: Record<AgentMode, readonly string[]> = {
  "multi-agent": [...CLAUDE_IGNORES, ...CODEX_IGNORES],
  claude: CLAUDE_IGNORES,
  codex: CODEX_IGNORES,
  antigravity: [],
};

const CODEX_TRUST =
  "Codex repo trust in `~/.codex/config.toml` (project agents and hooks load only in a trusted project)";
const ANTIGRAVITY_MCP = "Antigravity MCP servers in `~/.gemini/config/mcp_config.json` (only if MCP is used)";

/** One-time setup outside the repo, per agent mode. */
export const MACHINE_STEPS: Record<AgentMode, readonly string[]> = {
  "multi-agent": [CODEX_TRUST, ANTIGRAVITY_MCP],
  claude: [],
  codex: [CODEX_TRUST],
  antigravity: [ANTIGRAVITY_MCP],
};

export interface LayoutDir {
  path: string;
  description: string;
}

/** Minimal top-level source folders per topology; refined in docs/ARCHITECTURE.md. */
export const TOPOLOGY_DIRS: Record<Topology, readonly LayoutDir[]> = {
  monorepo: [
    { path: "apps/", description: "deployable applications" },
    { path: "packages/", description: "shared packages" },
  ],
  frontend: [
    { path: "src/", description: "application source" },
    { path: "public/", description: "static assets" },
  ],
  backend: [
    { path: "src/", description: "service source" },
    { path: "tests/", description: "automated tests" },
  ],
};

export const DOC_FILES = GATEKEEPER_TARGET_FILES.filter((f) => f.path.startsWith("docs/"));

/**
 * Ordered paths for the target repo tree: root files, source folders, docs, then harness
 * folders (the default skill first, then base harness files). Other inventory items are
 * project-specific, so the tree does not guess them.
 */
export function repoTreePaths(topology: Topology, agentMode: AgentMode): string[] {
  const harness = HARNESS_FILES[agentMode];
  const rootHarness = harness.filter((f) => !f.path.includes("/")).map((f) => f.path);
  const nestedHarness = [
    defaultSkillPath(agentMode),
    ...harness.filter((f) => f.path.includes("/")).map((f) => (f.linkTo ? `${f.path} -> ${f.linkTo}` : f.path)),
  ];

  return [
    "START.md",
    ...rootHarness,
    ".gitignore",
    ...TOPOLOGY_DIRS[topology].map((d) => d.path),
    ...DOC_FILES.map((f) => f.path),
    ...nestedHarness,
  ];
}
