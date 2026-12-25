// Where each kind of harness item (rule, skill, agent, hook) lives per coding agent
// (docs/SCHEMA.md §3). Shared by the gatekeeper prompt and the starter templates so
// both use the same native entry points.
//
// Paths and formats verified against vendor docs (2026-12):
// - Claude Code: code.claude.com/docs/en/{memory,skills,sub-agents,hooks}
// - OpenAI Codex: developers.openai.com/codex/{skills,subagents,hooks}
// - Google Antigravity: antigravity.google/docs/{rules,subagents,hooks}
import { HANDOFF_SKILL } from "@/templates/handoff";
import { TOKEN_EFFICIENCY_SKILL } from "@/templates/token-efficiency";
import { TOPOLOGY_LABELS, type AgentMode, type Topology } from "./config";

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

export interface AgentModeHelp {
  overview: string;
  setup: string;
  note?: string;
}

/** Concise inline help shown when clicking the `?` disclosure on each Target agent setup card. */
export const AGENT_MODE_HELP: Record<AgentMode, AgentModeHelp> = {
  "multi-agent": {
    overview:
      "Configures Claude Code, OpenAI Codex, and Google Antigravity together so you can switch agents without duplicating skills or hook scripts.",
    setup:
      "`AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), `.claude/skills` -> `../.agents/skills`, `.claude/settings.json`, `.codex/config.toml`, plus native rules, agents, and hooks per tool.",
    note: "`.agents/` holds shared skills, shared hook scripts, and Antigravity's native rules, agents, and hooks; Claude Code and Codex keep their own rules, agent definitions, and hook configs.",
  },
  claude: {
    overview:
      "Targets Anthropic Claude Code only, keeping shared repository rules in `AGENTS.md` imported via `CLAUDE.md`.",
    setup:
      "`AGENTS.md`, `CLAUDE.md`, `.claude/rules/`, `.claude/skills/`, `.claude/agents/`, `.claude/settings.json`, and `.claude/hooks/`.",
    note: "Adds `CLAUDE.local.md` and `.claude/settings.local.json` to `.gitignore`.",
  },
  codex: {
    overview:
      "Targets OpenAI Codex with repo-wide rules in `AGENTS.md`, scoped nested `AGENTS.md` rules, and TOML subagents.",
    setup:
      "`AGENTS.md`, `<folder>/AGENTS.md`, `.codex/config.toml`, `.codex/agents/*.toml`, `.codex/hooks.json`, `.codex/hooks/`, and `.agents/skills/`.",
    note: "Project agents and hooks load once the repo is trusted in `~/.codex/config.toml`; ignores `.codex/*.local.*`.",
  },
  antigravity: {
    overview:
      "Targets Google Antigravity using `.agents/` for rules, skills, subagents, and JSON lifecycle hooks.",
    setup:
      "`AGENTS.md`, `.agents/rules/`, `.agents/skills/`, `.agents/agents/`, `.agents/hooks.json`, and `.agents/hooks/`.",
    note: "Rules use `trigger` frontmatter (`always_on`, `glob`, `model_decision`, or `manual`).",
  },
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

const SKILL_FORMAT =
  "Frontmatter `name` and `description` (when to use it), followed by self-contained ordered steps, verification checks, and stopping conditions. Put always-on or path-scoped constraints and spec thresholds in Rules (citing the relevant spec or repo docs), not inside Skills.";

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
        "A nested `AGENTS.md` in the folder the rule governs; a repo-wide rule is one line in the root `AGENTS.md`. Not `.codex/rules/default.rules`, which is a Codex-only Starlark execpolicy for command approvals (not Markdown rules).",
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

const MULTI_AGENT_HOOK_ADAPTER_NOTE: Record<HarnessTool, string> = {
  claude: `Pass \`claude\` to \`${SHARED_HOOK_SCRIPT}\` (\`bash "$CLAUDE_PROJECT_DIR/${SHARED_HOOK_SCRIPT}" claude\`) so it parses Claude input and blocks with exit 2 + stderr.`,
  codex: `Pass \`codex\` to \`${SHARED_HOOK_SCRIPT}\` (\`sh "$(git rev-parse --show-toplevel)/${SHARED_HOOK_SCRIPT}" codex\`) so it parses Codex input and blocks with exit 2 + stderr.`,
  antigravity: `Pass \`antigravity\` to \`${SHARED_HOOK_SCRIPT}\` (\`bash "$(git rev-parse --show-toplevel)/${SHARED_HOOK_SCRIPT}" antigravity\`) so it reads \`toolCall.args.Path\` and blocks via stdout JSON.`,
};

export function artifactTarget(agentMode: AgentMode, tool: HarnessTool, kind: ArtifactKind): ArtifactTarget {
  const target = TARGETS[tool][kind];
  if (agentMode !== "multi-agent") return target;
  if (kind === "skill") {
    return tool === "claude"
      ? { path: SHARED_SKILL_PATH, format: `${SKILL_FORMAT} Claude Code reads it through the \`.claude/skills\` link.` }
      : { ...target, path: SHARED_SKILL_PATH };
  }
  if (kind === "hook") {
    return {
      ...target,
      script: SHARED_HOOK_SCRIPT,
      format: `${target.format.replaceAll("<script>", SHARED_HOOK_SCRIPT)} ${MULTI_AGENT_HOOK_ADAPTER_NOTE[tool]}`,
    };
  }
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
 * loads, config, and `.gitignore` exclusions for local overrides.
 */
export function baseHarnessFiles(agentMode: AgentMode): BaseHarnessFile[] {
  const tools = MODE_TOOLS[agentMode];
  const localIgnores = LOCAL_IGNORES[agentMode];
  const agentsContents =
    agentMode === "multi-agent"
      ? "a short project summary, the verification commands from `docs/ARCHITECTURE.md`, links to the six docs, and a `## Harness` section listing one line per tool file (kind, name, and path; never its content or collapsing 3 tool files into 1 line); Codex repo-wide rules go here too, one line each under `## Rules` (path-scoped rules still use nested `<folder>/AGENTS.md`)"
      : "a short project summary, the verification commands from `docs/ARCHITECTURE.md`, links to the six docs, and a `## Harness` section listing every inventory item's kind, name, and path (never its content)" +
        (tools.includes("codex") ? "; Codex repo-wide rules go here too, one line each under `## Rules`" : "");
  const files: BaseHarnessFile[] = [
    {
      path: "AGENTS.md",
      contents: agentsContents,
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
      contents:
        "a relative link to `../.agents/skills` so Claude Code reads the shared skills (`.agents/` also holds shared hook scripts and Antigravity native files; preserve existing directories and get explicit approval for any fallback)",
    });
  }
  files.push({
    path: ".gitignore",
    contents:
      localIgnores.length > 0
        ? `build/dependency ignores and local override exclusions (${localIgnores.map(code).join(", ")}), creating or appending so existing ignores are kept`
        : "build and dependency ignores, creating or appending so existing ignores are kept",
  });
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

export interface OwnedSkillTemplate {
  readonly name: string;
  readonly description: string;
  readonly markdown: string;
}

/** Optional verbatim skill templates shipped by this app (in addition to required `spec-driven-dev`). */
export const OWNED_OPTIONAL_SKILLS: readonly OwnedSkillTemplate[] = [
  HANDOFF_SKILL,
  TOKEN_EFFICIENCY_SKILL,
];

export type SkillProvenance = "owned" | "upstream";

export interface UpstreamSource {
  repo: string;
  branch: string;
  path: string;
}

export interface StarterCatalogItem {
  name: string;
  description: string;
  /** True when only proposed if the project's stack or scope matches; false for universal topology defaults. */
  conditional?: boolean;
  /** Only set on skills: `owned` uses a verbatim template shipped here; `upstream` installs from a pinned or user-confirmed repo. */
  provenance?: SkillProvenance;
  /** Verified upstream GitHub repo, branch, and SKILL.md path for starter catalog skills. */
  upstreamSource?: UpstreamSource;
}

export interface TopologyStarterCatalog {
  agents: readonly StarterCatalogItem[];
  skills: readonly StarterCatalogItem[];
}

const SHARED_UNIVERSAL_AGENTS: readonly StarterCatalogItem[] = [
  { name: "code-reviewer", description: "reviews diffs for correctness, regressions, edge cases, and repo rules (read-only and search tools)" },
  { name: "debugger", description: "isolates root causes of failing tests, stack traces, and runtime bugs" },
  { name: "security-auditor", description: "audits auth, access control, input validation, secrets handling, and dependencies (read-only tools)" },
  { name: "test-automator", description: "writes and maintains automated unit, integration, and verification tests" },
];

const PERFORMANCE_ENGINEER: StarterCatalogItem = {
  name: "performance-engineer",
  description: "profiles slow queries, rendering, bundle size, caching, and runtime bottlenecks (when performance budgets apply)",
  conditional: true,
};

const FULLSTACK_AGENT: StarterCatalogItem = {
  name: "fullstack-developer",
  description: "builds end-to-end vertical slices spanning database, API, shared types, and UI",
};

const BACKEND_AGENT: StarterCatalogItem = {
  name: "backend-developer",
  description: "implements server endpoints, business logic, data access, and migrations",
};

const FRONTEND_AGENT: StarterCatalogItem = {
  name: "frontend-developer",
  description: "builds UI components, client state, routing, accessibility, and API integration",
};

const API_DESIGNER_CORE: StarterCatalogItem = {
  name: "api-designer",
  description: "designs REST/GraphQL/RPC contracts, validation schemas, auth patterns, and versioning",
};

const DESIGN_BRIDGE_AGENT: StarterCatalogItem = {
  name: "design-bridge",
  description: "translates an external design spec or brand reference into UI styling tokens and guidelines (when matching an existing design system)",
  conditional: true,
};

const SHARED_UNIVERSAL_SKILLS: readonly StarterCatalogItem[] = [
  { name: HANDOFF_SKILL.name, description: "writes concise session handoff notes when pausing work or passing a slice to another agent", provenance: "owned" },
  { ...TOKEN_EFFICIENCY_SKILL, provenance: "owned" },
];

const BACKEND_UNIVERSAL_SKILLS: readonly StarterCatalogItem[] = [
  {
    name: "test-driven-development",
    description: "strict red-green-refactor workflow for building features and fixing bugs test-first",
    provenance: "upstream",
    upstreamSource: { repo: "obra/superpowers", branch: "main", path: "skills/test-driven-development/SKILL.md" },
  },
  {
    name: "security-and-hardening",
    description: "OWASP hardening workflow for untrusted input, auth/sessions, data storage, and dependency audits",
    provenance: "upstream",
    upstreamSource: { repo: "addyosmani/agent-skills", branch: "main", path: "skills/security-and-hardening/SKILL.md" },
  },
];

const BACKEND_CONDITIONAL_SKILLS: readonly StarterCatalogItem[] = [
  {
    name: "supabase",
    description: "Supabase database, Auth, RLS, Edge Functions, Storage, and SSR client patterns (if using Supabase)",
    conditional: true,
    provenance: "upstream",
    upstreamSource: { repo: "supabase/agent-skills", branch: "main", path: "skills/supabase/SKILL.md" },
  },
  {
    name: "better-auth-best-practices",
    description: "Better Auth server/client config, database adapters, sessions, and plugins (if using Better Auth)",
    conditional: true,
    provenance: "upstream",
    upstreamSource: { repo: "better-auth/skills", branch: "main", path: "better-auth/best-practices/SKILL.md" },
  },
  {
    name: "context7-cli",
    description: "current library and framework docs lookup via the `ctx7` CLI (if Context7 is used)",
    conditional: true,
    provenance: "upstream",
    upstreamSource: { repo: "upstash/context7", branch: "master", path: "skills/context7-cli/SKILL.md" },
  },
];

const FRONTEND_UNIVERSAL_SKILLS: readonly StarterCatalogItem[] = [
  {
    name: "frontend-design",
    description: "intentional visual direction, typography, layout hierarchy, and avoiding templated UI defaults",
    provenance: "upstream",
    upstreamSource: { repo: "anthropics/skills", branch: "main", path: "skills/frontend-design/SKILL.md" },
  },
  {
    name: "emil-design-eng",
    description: "UI polish, micro-interactions, transitions, hover/press states, and component feel",
    provenance: "upstream",
    upstreamSource: { repo: "emilkowalski/skills", branch: "main", path: "skills/emil-design-eng/SKILL.md" },
  },
  {
    name: "web-design-guidelines",
    description: "UI accessibility, semantic HTML, keyboard navigation, and web UX review",
    provenance: "upstream",
    upstreamSource: { repo: "vercel-labs/agent-skills", branch: "main", path: "skills/web-design-guidelines/SKILL.md" },
  },
];

const FRONTEND_CONDITIONAL_SKILLS: readonly StarterCatalogItem[] = [
  {
    name: "playwright-cli",
    description: "browser E2E automation, responsive checks, screenshots, and flow verification (if using Playwright)",
    conditional: true,
    provenance: "upstream",
    upstreamSource: { repo: "microsoft/playwright-cli", branch: "main", path: "skills/playwright-cli/SKILL.md" },
  },
  {
    name: "diagram-design",
    description: "architecture, flow, state, and ER diagrams as clean HTML/SVG (if the project creates diagrams)",
    conditional: true,
    provenance: "upstream",
    upstreamSource: { repo: "cathrynlavery/diagram-design", branch: "main", path: "skills/diagram-design/SKILL.md" },
  },
];

/** Curated starter Agents and Skills per topology, used by GATEKEEPER_PROMPT.md. */
export const STARTER_CATALOG: Record<Topology, TopologyStarterCatalog> = {
  monorepo: {
    agents: [
      FULLSTACK_AGENT,
      FRONTEND_AGENT,
      BACKEND_AGENT,
      ...SHARED_UNIVERSAL_AGENTS,
      { ...API_DESIGNER_CORE, description: `${API_DESIGNER_CORE.description} (when API surface is large)`, conditional: true },
      PERFORMANCE_ENGINEER,
    ],
    skills: [
      ...SHARED_UNIVERSAL_SKILLS,
      ...BACKEND_UNIVERSAL_SKILLS,
      ...FRONTEND_UNIVERSAL_SKILLS,
      ...FRONTEND_CONDITIONAL_SKILLS,
      ...BACKEND_CONDITIONAL_SKILLS,
    ],
  },
  frontend: {
    agents: [
      FRONTEND_AGENT,
      ...SHARED_UNIVERSAL_AGENTS,
      DESIGN_BRIDGE_AGENT,
      PERFORMANCE_ENGINEER,
    ],
    skills: [
      ...SHARED_UNIVERSAL_SKILLS,
      ...FRONTEND_UNIVERSAL_SKILLS,
      ...FRONTEND_CONDITIONAL_SKILLS,
    ],
  },
  backend: {
    agents: [
      BACKEND_AGENT,
      API_DESIGNER_CORE,
      ...SHARED_UNIVERSAL_AGENTS,
      PERFORMANCE_ENGINEER,
    ],
    skills: [
      ...SHARED_UNIVERSAL_SKILLS,
      ...BACKEND_UNIVERSAL_SKILLS,
      ...BACKEND_CONDITIONAL_SKILLS,
    ],
  },
};

/** Topology-agnostic starter Agents and Skills for Existing Project mode. */
export const EXISTING_PROJECT_CATALOG: TopologyStarterCatalog = {
  agents: [
    ...SHARED_UNIVERSAL_AGENTS,
    { ...FULLSTACK_AGENT, description: `${FULLSTACK_AGENT.description} (if monorepo or full-stack)`, conditional: true },
    { ...FRONTEND_AGENT, description: `${FRONTEND_AGENT.description} (if the repo has frontend UI)`, conditional: true },
    { ...BACKEND_AGENT, description: `${BACKEND_AGENT.description} (if the repo has backend services)`, conditional: true },
    { ...API_DESIGNER_CORE, description: `${API_DESIGNER_CORE.description} (when API surface is large)`, conditional: true },
    DESIGN_BRIDGE_AGENT,
    PERFORMANCE_ENGINEER,
  ],
  skills: [
    ...SHARED_UNIVERSAL_SKILLS,
    ...BACKEND_UNIVERSAL_SKILLS.map((item) => ({
      ...item,
      description: `${item.description} (when backend, core logic, or auth/security workflows apply)`,
      conditional: true,
    })),
    ...FRONTEND_UNIVERSAL_SKILLS.map((item) => ({
      ...item,
      description: `${item.description} (when the repo has frontend UI)`,
      conditional: true,
    })),
    ...FRONTEND_CONDITIONAL_SKILLS,
    ...BACKEND_CONDITIONAL_SKILLS,
  ],
};

function catalogItemLine(item: StarterCatalogItem): string {
  const tag =
    item.provenance === "owned"
      ? " *(owned verbatim template)*"
      : item.provenance === "upstream" && item.upstreamSource
        ? ` *(upstream: \`${item.upstreamSource.repo}@${item.upstreamSource.branch}\`, \`${item.upstreamSource.path}\`)*`
        : item.provenance === "upstream"
          ? " *(upstream/external)*"
          : "";
  return `  - ${code(item.name)}${tag} — ${item.description}`;
}

function renderCatalogGroup(label: string, items: readonly StarterCatalogItem[]): string[] {
  const universal = items.filter((item) => !item.conditional);
  const conditional = items.filter((item) => item.conditional);
  const lines = [`**Starter ${label}:**`];
  if (universal.length > 0) {
    lines.push("- **Universal defaults:**");
    for (const item of universal) lines.push(catalogItemLine(item));
  }
  if (conditional.length > 0) {
    lines.push("- **Optional / stack-conditional (propose only when applicable):**");
    for (const item of conditional) lines.push(catalogItemLine(item));
  }
  return lines;
}

const PROVENANCE_RULES =
  "For skills marked *(owned verbatim template)*, copy the matching template section below verbatim only when confirmed. For skills marked *(upstream: `repo@branch`, `path`)*, install the full upstream skill folder (including `references/`, `assets/`, `scripts/`, companion Markdown, and `LICENSE.txt` — never only `SKILL.md`) from that pinned source during setup after checking availability, license (note when a repo has no root `LICENSE`), and cross-tool compatibility (strip or ignore tool-specific frontmatter such as `allowed-tools` outside Claude Code; `AGENTS.md` and `spec-driven-dev` win on any conflict). For any extra unpinned upstream skill outside this catalog, require a user-confirmed official source first. Never silently install and never fake-summarize an upstream skill into a short stub — stop and ask if the source is unavailable or incompatible. Keep hard security invariants in always-on or path-scoped Rules plus the `security-auditor` Agent even when `security-and-hardening` is installed.";

/** Markdown starter catalog filtered to the locked project topology. */
export function renderStarterCatalog(topology: Topology): string {
  const label = TOPOLOGY_LABELS[topology];
  const catalog = STARTER_CATALOG[topology];
  return [
    `### Recommended Starter Catalog (${label})`,
    `Use this ${label.toLowerCase()} catalog as starting candidates alongside anything else the specs justify. Include **Universal defaults** when proposing Agents and Skills, and propose **Optional / stack-conditional** items only when the project's stack or scope matches them. Never add any catalog item silently: confirm or drop each one with me by number (or as a delegated group under rule 4), cite its source doc section (or confirmed workflow), and list skipped candidates under "Considered, not needed". ${PROVENANCE_RULES} When writing each confirmed project-authored item, make its file self-contained in the target format above (inline needed checklists or steps instead of referencing external helper files, keep constraints and spec thresholds in Rules rather than Skills, and omit another coding agent's tool or model fields).`,
    "",
    ...renderCatalogGroup("Agents", catalog.agents),
    "",
    ...renderCatalogGroup("Skills", catalog.skills),
  ].join("\n");
}

/** Topology-agnostic starter catalog for Existing Project mode. */
export function renderExistingProjectCatalog(): string {
  return [
    "### Recommended Default & Candidate Agents and Skills",
    `Use these topology-agnostic defaults alongside repository-specific rules, hooks, and any other items the codebase justifies. Propose **Universal defaults** unless equivalent coverage already exists in the repository, and propose **Optional / stack-conditional** items only when the detected structure or stack matches them. Never add any candidate silently: present each candidate (or delegated group) with its evidence and let me accept, revise, or decline it. ${PROVENANCE_RULES} When writing each confirmed project-authored item, make its file self-contained in the target format above (inline needed checklists or steps instead of referencing external helper files, keep constraints and spec thresholds in Rules rather than Skills, and omit another coding agent's tool or model fields).`,
    "",
    ...renderCatalogGroup("Agents", EXISTING_PROJECT_CATALOG.agents),
    "",
    ...renderCatalogGroup("Skills", EXISTING_PROJECT_CATALOG.skills),
  ].join("\n");
}
