import { describe, expect, it } from "vitest";
import { AGENT_MODES, TOPOLOGIES, TOPOLOGY_LABELS } from "./config";
import {
  AGENT_MODE_HELP,
  ARTIFACT_KINDS,
  artifactTarget,
  baseHarnessFiles,
  EXISTING_PROJECT_CATALOG,
  HARNESS_TOOL_LABELS,
  HARNESS_TOOLS,
  itemPath,
  MODE_TOOLS,
  OWNED_OPTIONAL_SKILLS,
  renderBaseHarness,
  renderExistingProjectCatalog,
  renderKindGuide,
  renderStarterCatalog,
  renderTargetFormats,
  renderTargetTable,
  STARTER_CATALOG,
} from "./harness-targets";

const EXPECTED_UPSTREAM_SOURCES: Record<string, { repo: string; branch: string; path: string }> = {
  "test-driven-development": {
    repo: "obra/superpowers",
    branch: "main",
    path: "skills/test-driven-development/SKILL.md",
  },
  "security-and-hardening": {
    repo: "addyosmani/agent-skills",
    branch: "main",
    path: "skills/security-and-hardening/SKILL.md",
  },
  "frontend-design": {
    repo: "anthropics/skills",
    branch: "main",
    path: "skills/frontend-design/SKILL.md",
  },
  "emil-design-eng": {
    repo: "emilkowalski/skills",
    branch: "main",
    path: "skills/emil-design-eng/SKILL.md",
  },
  "web-design-guidelines": {
    repo: "vercel-labs/agent-skills",
    branch: "main",
    path: "skills/web-design-guidelines/SKILL.md",
  },
  supabase: {
    repo: "supabase/agent-skills",
    branch: "main",
    path: "skills/supabase/SKILL.md",
  },
  "better-auth-best-practices": {
    repo: "better-auth/skills",
    branch: "main",
    path: "better-auth/best-practices/SKILL.md",
  },
  "diagram-design": {
    repo: "cathrynlavery/diagram-design",
    branch: "main",
    path: "skills/diagram-design/SKILL.md",
  },
  "playwright-cli": {
    repo: "microsoft/playwright-cli",
    branch: "main",
    path: "skills/playwright-cli/SKILL.md",
  },
  "context7-cli": {
    repo: "upstash/context7",
    branch: "master",
    path: "skills/context7-cli/SKILL.md",
  },
};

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
      expect(artifactTarget("multi-agent", tool, "hook").format).toContain(`.agents/hooks/<name>.sh" ${tool}`);
      expect(artifactTarget(tool, tool, "hook").format).not.toContain(`Pass \`${tool}\``);
    }
    expect(artifactTarget("multi-agent", "claude", "skill").format).toContain("`.claude/skills` link");
    expect(artifactTarget("claude", "claude", "hook").script).toBe(".claude/hooks/<name>.sh");
  });

  it("keeps rules and agents tool-specific in multi-agent mode", () => {
    const rules = HARNESS_TOOLS.map((t) => artifactTarget("multi-agent", t, "rule").path);
    const agents = HARNESS_TOOLS.map((t) => artifactTarget("multi-agent", t, "agent").path);
    expect(new Set(rules).size).toBe(HARNESS_TOOLS.length);
    expect(new Set(agents).size).toBe(HARNESS_TOOLS.length);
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
    expect(formats).toContain("ordered steps, verification checks, and stopping conditions");
    expect(formats).toContain("constraints and spec thresholds in Rules");
    expect(formats).toContain("`.codex/rules/default.rules`, which is a Codex-only Starlark execpolicy");
  });

  it("keeps single-agent output free of other tools' paths", () => {
    expect(renderTargetTable("claude") + renderTargetFormats("claude")).not.toContain(".agents/");
    expect(renderTargetTable("codex") + renderTargetFormats("codex")).not.toContain(".claude/");
    expect(renderTargetTable("antigravity") + renderTargetFormats("antigravity")).not.toContain(".codex/");
    expect(renderTargetFormats("claude")).not.toContain("default.rules");
    expect(renderTargetFormats("antigravity")).not.toContain("default.rules");
  });

  it("describes every kind with its source docs", () => {
    const guide = renderKindGuide();
    for (const label of ["**Rules**", "**Skills**", "**Agents**", "**Hooks**"]) expect(guide).toContain(label);
    expect(guide).toContain("docs/ARCHITECTURE.md");
  });
});

describe("agent mode help", () => {
  it.each(AGENT_MODES)("provides non-empty overview, setup, and note for %s", (mode) => {
    const help = AGENT_MODE_HELP[mode];
    expect(help.overview.trim().length).toBeGreaterThan(0);
    expect(help.setup.trim().length).toBeGreaterThan(0);
    expect(help.note?.trim().length).toBeGreaterThan(0);
  });

  it("matches each mode's actual harness paths without cross-tool leaks", () => {
    const multiText = `${AGENT_MODE_HELP["multi-agent"].overview} ${AGENT_MODE_HELP["multi-agent"].setup} ${AGENT_MODE_HELP["multi-agent"].note}`;
    expect(multiText).toContain("`AGENTS.md`");
    expect(multiText).toContain("`CLAUDE.md`");
    expect(multiText).toContain("`.claude/skills`");
    expect(multiText).toContain("`.codex/config.toml`");
    expect(multiText).toContain("`.agents/`");

    const claudeText = `${AGENT_MODE_HELP.claude.overview} ${AGENT_MODE_HELP.claude.setup} ${AGENT_MODE_HELP.claude.note}`;
    expect(claudeText).toContain("`CLAUDE.md`");
    expect(claudeText).toContain("`.claude/rules/`");
    expect(claudeText).toContain("`.claude/settings.json`");
    expect(claudeText).toContain("`CLAUDE.local.md`");
    expect(claudeText).not.toContain(".codex/");
    expect(claudeText).not.toContain(".agents/");

    const codexText = `${AGENT_MODE_HELP.codex.overview} ${AGENT_MODE_HELP.codex.setup} ${AGENT_MODE_HELP.codex.note}`;
    expect(codexText).toContain("`AGENTS.md`");
    expect(codexText).toContain("`.codex/config.toml`");
    expect(codexText).toContain("`.codex/agents/*.toml`");
    expect(codexText).toContain("`.agents/skills/`");
    expect(codexText).not.toContain(".claude/");
    expect(codexText).not.toContain("CLAUDE.md");

    const agText = `${AGENT_MODE_HELP.antigravity.overview} ${AGENT_MODE_HELP.antigravity.setup} ${AGENT_MODE_HELP.antigravity.note}`;
    expect(agText).toContain("`AGENTS.md`");
    expect(agText).toContain("`.agents/rules/`");
    expect(agText).toContain("`.agents/hooks.json`");
    expect(agText).toContain("`trigger`");
    expect(agText).not.toContain(".claude/");
    expect(agText).not.toContain(".codex/");
  });
});

describe("starter catalog", () => {
  it("ships valid owned optional skill templates", () => {
    expect(OWNED_OPTIONAL_SKILLS.map((s) => s.name)).toEqual(["handoff", "token-efficiency"]);
    for (const skill of OWNED_OPTIONAL_SKILLS) {
      expect(skill.markdown).toMatch(new RegExp(`^---\\nname: ${skill.name}\\ndescription: .+\\n---\\n`));
      expect(skill.markdown.trim().length).toBeGreaterThan(100);
    }
    const handoff = OWNED_OPTIONAL_SKILLS.find((s) => s.name === "handoff")!;
    expect(handoff.markdown).toContain("1.");
    expect(handoff.markdown).toContain("Check before finishing:");
  });

  it("pins all 10 live-verified upstream skills with repo, branch, and path", () => {
    const upstream = EXISTING_PROJECT_CATALOG.skills.filter((s) => s.provenance === "upstream");
    expect(upstream).toHaveLength(10);
    for (const skill of upstream) {
      expect(skill.upstreamSource).toEqual(EXPECTED_UPSTREAM_SOURCES[skill.name]);
    }
    expect(upstream.map((s) => s.name)).not.toContain("pytest-skill");
    expect(upstream.map((s) => s.name)).not.toContain("playwright-skill");
    expect(upstream.map((s) => s.name)).not.toContain("context7");
  });

  it.each(TOPOLOGIES)("renders %s starter agents and skills with kebab-case names, provenance, and universal/conditional groups", (topology) => {
    const catalog = STARTER_CATALOG[topology];
    for (const item of [...catalog.agents, ...catalog.skills]) {
      expect(item.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
    for (const skill of catalog.skills) {
      expect(["owned", "upstream"]).toContain(skill.provenance);
      if (skill.provenance === "upstream") {
        expect(skill.upstreamSource).toEqual(EXPECTED_UPSTREAM_SOURCES[skill.name]);
      }
    }
    expect(catalog.skills.map((s) => s.name)).not.toContain("pytest-skill");
    expect(catalog.skills.map((s) => s.name)).not.toContain("tdd");
    const rendered = renderStarterCatalog(topology);
    expect(rendered).toContain(`### Recommended Starter Catalog (${TOPOLOGY_LABELS[topology]})`);
    expect(rendered).toContain("**Starter Agents:**");
    expect(rendered).toContain("**Starter Skills:**");
    expect(rendered).toContain("- **Universal defaults:**");
    expect(rendered).toContain("- **Optional / stack-conditional (propose only when applicable):**");
    expect(rendered).toContain("*(owned verbatim template)*");
    expect(rendered).toContain("*(upstream: `");
    expect(rendered).toContain("install the full upstream skill folder");
    expect(rendered).toContain("never only `SKILL.md`");
    expect(rendered).toContain("`AGENTS.md` and `spec-driven-dev` win on any conflict");
    expect(rendered).toContain("`handoff`");
    expect(rendered).toContain("`code-reviewer`");
    expect(rendered).toContain("never fake-summarize an upstream skill");
    expect(rendered).not.toMatch(/\.claude\/|\.codex\/|\.agents\/|CLAUDE\.md|config\.toml|None yet/);
  });

  it("separates frontend-only, backend-only, and monorepo catalog items", () => {
    const frontend = renderStarterCatalog("frontend");
    expect(frontend).toContain("`frontend-developer`");
    expect(frontend).toContain("`frontend-design`");
    expect(frontend).toContain("`emil-design-eng`");
    expect(frontend).toContain("`playwright-cli`");
    expect(frontend).not.toContain("`backend-developer`");
    expect(frontend).not.toContain("`api-designer`");
    expect(frontend).not.toContain("`supabase`");
    expect(frontend).not.toContain("`pytest-skill`");
    expect(STARTER_CATALOG.frontend.skills.map((s) => s.name)).not.toContain("security-and-hardening");

    const backend = renderStarterCatalog("backend");
    expect(backend).toContain("`backend-developer`");
    expect(backend).toContain("`api-designer`");
    expect(backend).toContain("`test-driven-development`");
    expect(backend).toContain("`security-and-hardening`");
    expect(backend).toContain("`supabase`");
    expect(backend).toContain("`context7-cli`");
    expect(backend).toContain("upstash/context7@master");
    expect(backend).not.toContain("`frontend-developer`");
    expect(backend).not.toContain("`design-bridge`");
    expect(backend).not.toContain("`emil-design-eng`");

    const monorepo = renderStarterCatalog("monorepo");
    expect(monorepo).toContain("`fullstack-developer`");
    expect(monorepo).toContain("`frontend-developer`");
    expect(monorepo).toContain("`backend-developer`");
    expect(monorepo).toContain("`test-driven-development`");
    expect(monorepo).toContain("`security-and-hardening`");
    expect(monorepo).toContain("`frontend-design`");
    expect(monorepo).toContain("`playwright-cli`");
    expect(monorepo).toContain("`context7-cli`");
  });

  it("renders a topology-agnostic existing-project catalog with universal defaults and conditional stack/structure items", () => {
    for (const item of [...EXISTING_PROJECT_CATALOG.agents, ...EXISTING_PROJECT_CATALOG.skills]) {
      expect(item.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
    for (const skill of EXISTING_PROJECT_CATALOG.skills) {
      expect(["owned", "upstream"]).toContain(skill.provenance);
    }
    const universalAgents = EXISTING_PROJECT_CATALOG.agents.filter((i) => !i.conditional).map((i) => i.name);
    const universalSkills = EXISTING_PROJECT_CATALOG.skills.filter((i) => !i.conditional).map((i) => i.name);
    expect(universalAgents).toEqual(["code-reviewer", "debugger", "security-auditor", "test-automator"]);
    expect(universalSkills).toEqual(["handoff", "token-efficiency"]);

    const rendered = renderExistingProjectCatalog();
    expect(rendered).toContain("### Recommended Default & Candidate Agents and Skills");
    expect(rendered).toContain("unless equivalent coverage already exists in the repository");
    expect(rendered).toContain("when the detected structure or stack matches them");
    expect(rendered).toContain("*(owned verbatim template)*");
    expect(rendered).toContain("*(upstream: `");
    expect(rendered).toContain("`fullstack-developer`");
    expect(rendered).toContain("`frontend-developer`");
    expect(rendered).toContain("`backend-developer`");
    expect(rendered).toContain("`design-bridge`");
    expect(rendered).toContain("`test-driven-development`");
    expect(rendered).toContain("`security-and-hardening`");
    expect(rendered).toContain("`frontend-design`");
    expect(rendered).toContain("`supabase`");
    expect(rendered).toContain("`playwright-cli`");
    expect(rendered).toContain("`context7-cli`");
    expect(rendered).not.toContain("`pytest-skill`");
    expect(rendered).not.toMatch(/\.claude\/|\.codex\/|\.agents\/|CLAUDE\.md|config\.toml|None yet/);
  });
});

describe("base harness", () => {
  const paths = (mode: (typeof AGENT_MODES)[number]) => baseHarnessFiles(mode).map((f) => f.path);

  it.each([
    ["claude", ["AGENTS.md", "CLAUDE.md", ".claude/settings.json", ".gitignore"]],
    ["codex", ["AGENTS.md", ".codex/config.toml", ".gitignore"]],
    ["antigravity", ["AGENTS.md", ".gitignore"]],
    ["multi-agent", ["AGENTS.md", "CLAUDE.md", ".claude/settings.json", ".codex/config.toml", ".claude/skills", ".gitignore"]],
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
    expect(agentsMd("multi-agent").contents).toContain("one line per tool file");
    expect(agentsMd("claude").contents).not.toContain("## Rules");
    expect(agentsMd("antigravity").contents).not.toContain("## Rules");
    for (const mode of AGENT_MODES) expect(agentsMd(mode).contents).toContain("## Harness");
  });

  it("CLAUDE.md starts with @AGENTS.md and the skills link points at .agents/skills", () => {
    const files = baseHarnessFiles("multi-agent");
    expect(files.find((f) => f.path === "CLAUDE.md")!.contents).toContain("`@AGENTS.md`");
    expect(files.find((f) => f.path === ".claude/skills")!.contents).toContain("../.agents/skills");
    expect(files.find((f) => f.path === ".claude/skills")!.contents).toContain("shared hook scripts and Antigravity native files");
  });

  it("includes mode-scoped local override exclusions in .gitignore", () => {
    const gitignore = (mode: (typeof AGENT_MODES)[number]) =>
      baseHarnessFiles(mode).find((f) => f.path === ".gitignore")!.contents;
    expect(gitignore("multi-agent")).toContain("`CLAUDE.local.md`, `.claude/settings.local.json`, `.codex/*.local.*`");
    expect(gitignore("claude")).toContain("`CLAUDE.local.md`, `.claude/settings.local.json`");
    expect(gitignore("claude")).not.toContain(".codex/");
    expect(gitignore("codex")).toContain("`.codex/*.local.*`");
    expect(gitignore("codex")).not.toContain(".claude/");
    expect(gitignore("antigravity")).toBe("build and dependency ignores, creating or appending so existing ignores are kept");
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

it.each(AGENT_MODES)("resolves a single workflow entry point across %s tools", (mode) => {
  const paths = MODE_TOOLS[mode].map((tool) => itemPath(mode, tool, "skill", "spec-driven-dev"));
  const root = mode === "claude" ? ".claude" : ".agents";
  expect([...new Set(paths)]).toEqual([root + "/skills/spec-driven-dev/SKILL.md"]);
});
