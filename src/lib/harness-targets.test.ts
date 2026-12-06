import { describe, expect, it } from "vitest";
import { AGENT_MODES } from "./config";
import {
  ARTIFACT_KINDS,
  artifactTarget,
  HARNESS_TOOL_LABELS,
  HARNESS_TOOLS,
  itemPath,
  MODE_TOOLS,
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
