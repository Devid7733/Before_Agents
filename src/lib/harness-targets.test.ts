import { describe, expect, it } from "vitest";
import { AGENT_MODES } from "./config";
import {
  ARTIFACT_KINDS,
  artifactTarget,
  baseHarnessFiles,
  HARNESS_TOOL_LABELS,
  HARNESS_TOOLS,
  itemPath,
  MODE_TOOLS,
  renderBaseHarness,
  renderKindGuide,
  renderTargetFormats,
  renderTargetTable,
} from "./harness-targets";

describe("artifactTarget", () => {
  it.each([
    ["claude", "rule", ".claude/rules/<name>.md"],
    ["claude", "skill", ".claude/skills/<name>/SKILL.md"],
    ["claude", "agent", ".claude/agents/<name>.md"],
    ["claude", "hook", ".claude/settings.json"],
    ["codex", "rule", "<folder>/AGENTS.md"],
    ["codex", "skill", ".agents/skills/<name>/SKILL.md"],
    ["codex", "agent", ".codex/agents/<name>.toml"],
    ["codex", "hook", ".codex/hooks.json"],
    ["antigravity", "rule", ".agents/rules/<name>.md"],
    ["antigravity", "skill", ".agents/skills/<name>/SKILL.md"],
    ["antigravity", "agent", ".agents/agents/<name>.md"],
    ["antigravity", "hook", ".agents/hooks.json"],
  ] as const)("single-agent %s %s lives at %s", (tool, kind, path) => {
    expect(artifactTarget(tool, tool, kind).path).toBe(path);
  });

  it("multi-agent shares skills and hook scripts under .agents/", () => {
    for (const tool of HARNESS_TOOLS) {
      expect(artifactTarget("multi-agent", tool, "skill").path).toBe(".agents/skills/<name>/SKILL.md");
      expect(artifactTarget("multi-agent", tool, "hook").script).toBe(".agents/hooks/<name>.sh");
    }
    expect(artifactTarget("multi-agent", "claude", "skill").format).toContain("`.claude/skills` link");
    expect(artifactTarget("claude", "claude", "hook").script).toBe(".claude/hooks/<name>.sh");
  });

  it("keeps rules and agents tool-specific in multi-agent mode", () => {
    const rules = HARNESS_TOOLS.map((t) => artifactTarget("multi-agent", t, "rule").path);
    const agents = HARNESS_TOOLS.map((t) => artifactTarget("multi-agent", t, "agent").path);
    expect(new Set(rules).size).toBe(3);
    expect(new Set(agents).size).toBe(3);
  });

  it("fills in the item name", () => {
    expect(itemPath("claude", "claude", "skill", "handoff")).toBe(".claude/skills/handoff/SKILL.md");
    expect(itemPath("multi-agent", "claude", "skill", "handoff")).toBe(".agents/skills/handoff/SKILL.md");
  });
});

describe("rendering", () => {
  it.each(AGENT_MODES)("renders a %s table with one column per tool and one row per kind", (mode) => {
    const lines = renderTargetTable(mode).split("\n");
    expect(lines).toHaveLength(2 + ARTIFACT_KINDS.length);
    for (const tool of MODE_TOOLS[mode]) expect(lines[0]).toContain(HARNESS_TOOL_LABELS[tool]);
    for (const tool of HARNESS_TOOLS.filter((t) => !MODE_TOOLS[mode].includes(t))) {
      expect(lines[0]).not.toContain(HARNESS_TOOL_LABELS[tool]);
    }
  });

  it("lists a format for every tool and kind in the mode", () => {
    const formats = renderTargetFormats("multi-agent");
    expect(formats.split("\n")).toHaveLength(HARNESS_TOOLS.length * (1 + ARTIFACT_KINDS.length));
    expect(formats).toContain("`trigger`");
    expect(formats).toContain("`developer_instructions`");
    expect(formats).toContain("$CLAUDE_PROJECT_DIR");
  });

  it("keeps single-agent output free of other tools' paths", () => {
    expect(renderTargetTable("claude") + renderTargetFormats("claude")).not.toContain(".agents/");
    expect(renderTargetTable("codex") + renderTargetFormats("codex")).not.toContain(".claude/");
    expect(renderTargetTable("antigravity") + renderTargetFormats("antigravity")).not.toContain(".codex/");
  });

  it("describes every kind with its source docs", () => {
    const guide = renderKindGuide();
    for (const label of ["**Rules**", "**Skills**", "**Agents**", "**Hooks**"]) expect(guide).toContain(label);
    expect(guide).toContain("docs/ARCHITECTURE.md");
  });
});

describe("base harness", () => {
  const paths = (mode: (typeof AGENT_MODES)[number]) => baseHarnessFiles(mode).map((f) => f.path);

  it.each([
    ["claude", ["AGENTS.md", "CLAUDE.md", ".claude/settings.json"]],
    ["codex", ["AGENTS.md", ".codex/config.toml"]],
    ["antigravity", ["AGENTS.md"]],
    ["multi-agent", ["AGENTS.md", "CLAUDE.md", ".claude/settings.json", ".codex/config.toml", ".claude/skills"]],
  ] as const)("%s lists exactly its base files", (mode, expected) => {
    expect([...paths(mode)].sort()).toEqual([...expected].sort());
  });

  it("never lists another mode's files", () => {
    expect(paths("codex").some((p) => p.startsWith(".claude") || p === "CLAUDE.md")).toBe(false);
    expect(paths("claude").some((p) => p.startsWith(".codex") || p.startsWith(".agents"))).toBe(false);
    expect(paths("antigravity")).not.toContain(".codex/config.toml");
    expect(paths("claude")).not.toContain(".claude/skills");
  });

  it("only Codex AGENTS.md carries a ## Rules section", () => {
    const agentsMd = (mode: (typeof AGENT_MODES)[number]) => baseHarnessFiles(mode).find((f) => f.path === "AGENTS.md")!;
    expect(agentsMd("codex").contents).toContain("## Rules");
    expect(agentsMd("multi-agent").contents).toContain("## Rules");
    expect(agentsMd("claude").contents).not.toContain("## Rules");
    expect(agentsMd("antigravity").contents).not.toContain("## Rules");
    for (const mode of AGENT_MODES) expect(agentsMd(mode).contents).toContain("## Harness");
  });

  it("CLAUDE.md starts with @AGENTS.md and the skills link points at .agents/skills", () => {
    const files = baseHarnessFiles("multi-agent");
    expect(files.find((f) => f.path === "CLAUDE.md")!.contents).toContain("`@AGENTS.md`");
    expect(files.find((f) => f.path === ".claude/skills")!.contents).toContain("../.agents/skills");
  });

  it.each(AGENT_MODES)("renders %s as one bullet per file", (mode) => {
    const lines = renderBaseHarness(mode).split("\n");
    expect(lines).toHaveLength(baseHarnessFiles(mode).length);
    lines.forEach((line, i) => expect(line.startsWith(`- \`${paths(mode)[i]}\`: `)).toBe(true));
  });
});

describe("hook formats resolve from the project root", () => {
  it("codex and antigravity use the git root", () => {
    for (const tool of ["codex", "antigravity"] as const) {
      expect(artifactTarget(tool, tool, "hook").format).toContain("$(git rev-parse --show-toplevel)");
    }
  });

  it("claude uses $CLAUDE_PROJECT_DIR", () => {
    expect(artifactTarget("claude", "claude", "hook").format).toContain("$CLAUDE_PROJECT_DIR");
  });
});

describe("hook format run form and blocking mechanism", () => {
  const hook = (tool: "claude" | "codex" | "antigravity") => artifactTarget(tool, tool, "hook").format;

  it("claude runs through bash, blocks with exit 2 plus stderr, and guards Stop with stop_hook_active", () => {
    const f = hook("claude");
    expect(f).toContain('bash \\"$CLAUDE_PROJECT_DIR/<script>\\"');
    expect(f).toContain("exiting with code 2 and a reason on stderr");
    expect(f).toContain("stop_hook_active: true");
  });

  it("codex runs through sh from the git root, sets a timeout in seconds, and blocks with exit 2", () => {
    const f = hook("codex");
    expect(f).toContain('sh "$(git rev-parse --show-toplevel)/<script>"');
    expect(f).toContain('"timeout": <seconds>');
    expect(f).not.toContain('"timeout": 30');
    expect(f).toContain("exiting with code 2 and a reason on stderr");
  });

  it("antigravity runs through bash from the git root and blocks by stdout JSON", () => {
    const f = hook("antigravity");
    expect(f).toContain('bash "$(git rev-parse --show-toplevel)/<script>"');
    expect(f).toContain("edit_file|write_file");
    expect(f).toContain("toolCall.args.Path");
    expect(f).toContain('{"decision":"deny"}');
    expect(f).toContain('{"decision":"continue"}');
    expect(f).toContain("continuationActive: true");
    expect(f).toContain("flat list of handlers with no matcher");
    for (const event of ["Stop", "SessionStart", "PreInvocation", "PostInvocation"]) expect(f).toContain(event);
  });

  it("antigravity has no exit-code blocking", () => {
    const f = hook("antigravity");
    expect(f).toContain("not by exit code");
    expect(f).not.toContain("exiting with code 2");
    expect(f).not.toContain("stderr");
    expect(f).not.toContain("stop_hook_active");
  });
});
