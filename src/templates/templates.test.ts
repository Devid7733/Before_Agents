import { describe, expect, it } from "vitest";
import { AGENT_MODES, TOPOLOGIES, type AgentMode, type Topology } from "@/lib/config";
import { BLOCK_ENV_READ_RULE, blockEnvReadScriptPath } from "./block-env-read";
import { WORKFLOW_FILES } from "./spec-driven-dev";
import { HARNESS_FILES, repoTreePaths } from "./harness";
import { buildTemplates, DEFAULT_TEMPLATE_ID, normalizeTemplateId, TEMPLATE_IDS } from "./index";

const ALL_COMBOS = TOPOLOGIES.flatMap((t) => AGENT_MODES.map((m) => [t, m] as const));

const get = (topology: Topology, agentMode: AgentMode, id: string) => {
  const item = buildTemplates({ topology, agentMode }).find((t) => t.id === id);
  if (!item) throw new Error(`missing template ${id}`);
  return item.content;
};

describe("buildTemplates — contract", () => {
  it("returns START.md, AGENTS.md, and the 6 docs/*.md templates in order", () => {
    expect(buildTemplates().map((t) => t.suggestedPath)).toEqual([
      "START.md",
      "AGENTS.md",
      "docs/PRD.md",
      "docs/FLOWS.md",
      "docs/ARCHITECTURE.md",
      "docs/SCHEMA.md",
      "docs/PLAN.md",
      "docs/AGENTS_SETUP.md",
    ]);
  });

  it("derives filename from suggestedPath and keeps ids unique", () => {
    const items = buildTemplates();
    expect(items.map((t) => t.filename)).toEqual(items.map((t) => t.suggestedPath.split("/").pop()));
    expect(new Set(items.map((t) => t.id)).size).toBe(items.length);
    expect(items.map((t) => t.id)).toEqual(TEMPLATE_IDS);
  });

  it.each(ALL_COMBOS)("produces clean Markdown for %s + %s", (topology, agentMode) => {
    for (const item of buildTemplates({ topology, agentMode })) {
      expect(item.content, item.id).toMatch(/^# /);
      expect(item.content.endsWith("\n") && !item.content.endsWith("\n\n"), item.id).toBe(true);
      expect(item.content.replace(/```sh\n[\s\S]*?\n```/g, ""), item.id).not.toMatch(/\bundefined\b|\bnull\b|\[object Object\]|(?<!`)\bfalse\b(?!`)/);
    }
  });

  it("is deterministic and falls back to defaults for invalid input", () => {
    expect(buildTemplates({ topology: "frontend", agentMode: "codex" })).toEqual(
      buildTemplates({ topology: "frontend", agentMode: "codex" }),
    );
    expect(buildTemplates({ topology: "x", agentMode: 1 })).toEqual(
      buildTemplates({ topology: "monorepo", agentMode: "multi-agent" }),
    );
  });
});

describe("normalizeTemplateId", () => {
  it("keeps known ids and falls back to start", () => {
    expect(normalizeTemplateId("plan")).toBe("plan");
    expect(normalizeTemplateId("nope")).toBe(DEFAULT_TEMPLATE_ID);
    expect(normalizeTemplateId(undefined)).toBe("start");
  });
});

describe("agent-mode tailoring", () => {
  it.each(AGENT_MODES)("AGENTS_SETUP.md and START.md list every %s harness file", (agentMode) => {
    const setup = get("frontend", agentMode, "agents-setup");
    const start = get("frontend", agentMode, "start");
    for (const file of HARNESS_FILES[agentMode]) {
      expect(setup).toContain(file.path);
      if (!file.linkTo) expect(start).toContain(`\`${file.path}\``);
    }
  });

  it("only multi-agent links .claude/skills to ../.agents/skills", () => {
    for (const mode of AGENT_MODES) {
      const start = get("frontend", mode, "start");
      const setup = get("frontend", mode, "agents-setup");
      const linked = mode === "multi-agent";
      expect(start.includes("Link `.claude/skills` to `../.agents/skills`"), mode).toBe(linked);
      expect(setup.includes("skills -> ../.agents/skills"), mode).toBe(linked);
    }
  });

  it("omits files the selected agent does not use", () => {
    const codex = get("frontend", "codex", "agents-setup");
    expect(codex).not.toContain("CLAUDE.md");
    expect(codex).not.toContain(".claude/");
    const antigravity = get("frontend", "antigravity", "agents-setup");
    expect(antigravity).not.toContain(".codex/");
    const claude = get("frontend", "claude", "agents-setup");
    expect(claude).not.toContain(".agents/");
    expect(claude).toContain("`.claude/skills/<name>/SKILL.md`");
  });

  it("places the default handoff skill where each mode reads skills", () => {
    expect(repoTreePaths("frontend", "claude")).toContain(".claude/skills/handoff/SKILL.md");
    for (const mode of ["multi-agent", "codex", "antigravity"] as const) {
      expect(repoTreePaths("frontend", mode), mode).toContain(".agents/skills/handoff/SKILL.md");
    }
  });

  it("names the selected agents in START.md and AGENTS.md", () => {
    expect(get("monorepo", "multi-agent", "start")).toContain(
      "Tell your coding agent (Claude Code, OpenAI Codex, and Google Antigravity):",
    );
    expect(get("monorepo", "codex", "start")).toContain("Tell your coding agent (OpenAI Codex):");
    expect(get("monorepo", "claude", "agents")).toContain("Rules for Claude Code working in this repo.");
  });

  it("lists local override ignores and machine-level steps per agent", () => {
    const multi = get("frontend", "multi-agent", "start");
    expect(multi).toContain("`CLAUDE.local.md`, `.claude/settings.local.json`, `.codex/*.local.*`");
    expect(multi).toContain("~/.codex/config.toml");
    expect(multi).toContain("~/.gemini/config/mcp_config.json");
    expect(get("frontend", "antigravity", "start")).toContain("- Create `.gitignore` with build and dependency ignores.");
    expect(get("frontend", "claude", "start")).not.toContain("~/.codex");
  });
});

describe("topology tailoring", () => {
  it.each([
    ["monorepo", "apps/", "packages/"],
    ["frontend", "src/", "public/"],
    ["backend", "src/", "tests/"],
  ] as const)("%s layout shows %s and %s", (topology, a, b) => {
    for (const id of ["agents", "architecture", "agents-setup"]) {
      const content = get(topology, "multi-agent", id);
      expect(content, id).toContain(a);
      expect(content, id).toContain(b);
    }
    expect(get(topology, "multi-agent", "start")).toContain(`(\`${a}\`, \`${b}\`)`);
  });

  it("labels the topology in START.md, PRD.md, ARCHITECTURE.md, and PLAN.md", () => {
    expect(get("backend", "codex", "start")).toContain("## Step 5: Scaffold the Backend Project Skeleton");
    expect(get("backend", "codex", "prd")).toContain("## 3. MVP Scope (Backend)");
    expect(get("backend", "codex", "architecture")).toContain("- **Topology:** Backend");
    expect(get("backend", "codex", "plan")).toContain(
      "Base harness created (`AGENTS.md`, `.codex/`, `.gitignore`), each Harness Inventory item from `docs/AGENTS_SETUP.md` installed with its required assets, and backend project skeleton scaffolded",
    );
  });
});

describe("harness inventory", () => {
  it.each(AGENT_MODES)("AGENTS_SETUP.md has one inventory table per kind for %s", (agentMode) => {
    const setup = get("frontend", agentMode, "agents-setup");
    expect(setup).toContain("## 4. Harness Inventory");
    for (const heading of ["### 4.1 Rules", "### 4.2 Skills", "### 4.3 Agents", "### 4.4 Hooks", "### 4.5 Considered, Not Needed"]) {
      expect(setup).toContain(heading);
    }
    expect(setup).toContain("| `handoff` | Pausing work or passing a slice to another agent | Default (remove if not wanted) |");
    expect(setup).toContain("| `block-env-read` | `PreToolUse` (blocks `.env`/`.env.*`; allows example/sample/template/dist) | Required · §7 |");
    expect(setup).toContain("## 5. Where Each Item Goes");
    expect(setup).toContain("## 7. block-env-read");
    expect(setup).toContain("never merge items into `AGENTS.md`");
  });

  it("points each mode at its own item paths", () => {
    expect(get("frontend", "claude", "agents-setup")).toContain("`.claude/agents/<name>.md`");
    expect(get("frontend", "codex", "agents-setup")).toContain("`.codex/agents/<name>.toml`");
    expect(get("frontend", "antigravity", "agents-setup")).toContain("`.agents/hooks.json`");
    const multi = get("frontend", "multi-agent", "agents-setup");
    for (const path of [".claude/rules/<name>.md", ".codex/hooks.json", ".agents/agents/<name>.md"]) {
      expect(multi).toContain(path);
    }
  });

  it.each(AGENT_MODES)("START.md analyzes the specs, then creates native entry points for %s", (agentMode) => {
    const start = get("frontend", agentMode, "start");
    expect(start).toContain("## Step 3: Analyze the Specs & Confirm the Harness Inventory");
    expect(start).toContain("## Step 4: Install the Inventory");
    expect(start).toContain("Never merge items into `AGENTS.md` or into one combined Markdown file");
    expect(start).toContain("If the specs justify an item the inventory lacks, do NOT create it.");
    expect(start).toContain("execute Steps 1 through 6 in order. Stop after Step 6");
    expect(start.indexOf("## Step 3:")).toBeLessThan(start.indexOf("## Step 4:"));
  });

  it("only multi-agent START.md asks for one rule/agent/hook file per coding agent", () => {
    for (const mode of AGENT_MODES) {
      const start = get("frontend", mode, "start");
      expect(start.includes("once per coding agent"), mode).toBe(mode === "multi-agent");
    }
  });

  it("adds a Harness index to AGENTS.md", () => {
    expect(get("frontend", "claude", "agents")).toContain("## Harness");
  });
});

describe("snapshots", () => {
  it("matches the frontend + multi-agent AGENTS_SETUP.md (mirrors this repo's blueprint)", () => {
    expect(get("frontend", "multi-agent", "agents-setup")).toMatchSnapshot();
  });

  it("matches the backend + claude START.md", () => {
    expect(get("backend", "claude", "start")).toMatchSnapshot();
  });
});

it.each(ALL_COMBOS)("indexes one required skill and block-env-read hook for %s + %s", (topology, agentMode) => {
  const root = agentMode === "claude" ? ".claude" : ".agents";
  const folder = root + "/skills/spec-driven-dev/";
  const setup = get(topology, agentMode, "agents-setup");
  const agents = get(topology, agentMode, "agents");
  const start = get(topology, agentMode, "start");
  expect(setup.match(/^\| `spec-driven-dev` \|/gm)).toHaveLength(1);
  expect(setup).toContain("Required · §6");
  expect(setup).toContain("## 6. spec-driven-dev");
  for (const file of ["SKILL.md", "assets/spec.md", "assets/plan.md", "assets/tasks.md"]) {
    expect(repoTreePaths(topology, agentMode)).toContain(folder + file);
    expect(setup).toContain(folder + file);
  }
  const hookScript = blockEnvReadScriptPath(agentMode);
  expect(repoTreePaths(topology, agentMode)).toContain(hookScript);
  expect(setup.match(/^\| `block-env-read` \|/gm)).toHaveLength(1);
  expect(setup).toContain("Required · §7");
  expect(setup).toContain("## 7. block-env-read");
  expect(setup).toContain(hookScript);
  expect(agents).toContain("Use `spec-driven-dev` for every change after setup. Require explicit approval before implementation.");
  expect(agents).toContain(BLOCK_ENV_READ_RULE);
  expect(agents.split("## Harness")[1]).toContain(folder + "SKILL.md");
  expect(agents.split("## Harness")[1]).toContain(hookScript);
  expect(agents).not.toContain("name: spec-driven-dev");
  expect(start).toContain("without the outer fences");
  expect(start).toContain("verify all four bodies and relative links");
  expect(start).toContain("block-env-read");
  expect(start).not.toContain("## Step 7");
});

it("keeps the entry point linked to all three fillable assets", () => {
  const skill = WORKFLOW_FILES["SKILL.md"];
  expect(skill).toMatch(/^---\nname: spec-driven-dev\ndescription: .+\n---\n/);
  expect([...skill.matchAll(/\]\((assets\/[^)]+)\)/g)].map(([, path]) => path)).toEqual([
    "assets/spec.md", "assets/plan.md", "assets/tasks.md",
  ]);
  expect(WORKFLOW_FILES["assets/spec.md"]).toContain("<change>");
  expect(WORKFLOW_FILES["assets/plan.md"]).toContain("<test>");
  expect(WORKFLOW_FILES["assets/tasks.md"]).toContain("<evidence>");
});

describe("multi-agent parity and verbatim workflow rules", () => {
  it("enforces verbatim workflow rule, adapter note, per-tool index, and parity checks in templates", () => {
    const multiStart = get("monorepo", "multi-agent", "start");
    expect(multiStart).toContain("verbatim (do not paraphrase)");
    expect(multiStart).toContain("skills and hook scripts (taking `claude|codex|antigravity`) are shared");
    expect(multiStart).toContain("never collapse 3 tool files into 1 line");
    expect(multiStart).toContain("Verify 3-tool parity for every Rule, Agent, and Hook");
    expect(get("monorepo", "multi-agent", "agents")).toContain("never collapse 3 tool files into 1 line");
    expect(get("monorepo", "multi-agent", "agents-setup")).toContain("Keep constraints and spec thresholds in Rules");
    expect(get("monorepo", "multi-agent", "agents-setup")).toContain("across all three tools for rules, agents, and hooks");

    const claudeStart = get("monorepo", "claude", "start");
    expect(claudeStart).not.toContain("Verify 3-tool parity");
    expect(claudeStart).not.toContain("claude|codex|antigravity");
  });
});
