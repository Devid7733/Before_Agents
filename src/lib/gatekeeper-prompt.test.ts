import { describe, expect, it } from "vitest";
import { AGENT_MODE_LABELS, AGENT_MODE_OPTIONS, AGENT_MODES, TOPOLOGIES, TOPOLOGY_LABELS } from "./config";
import { buildGatekeeperPrompt, GATEKEEPER_TARGET_FILES } from "./gatekeeper-prompt";

function notesSection(prompt: string): string {
  const match = prompt.match(/## Project Notes\n([\s\S]*?)\n\n## Target Files/);
  if (!match) throw new Error("Project Notes section not found");
  return match[1];
}

describe("buildGatekeeperPrompt — notes", () => {
  it.each(["", "   ", "\n\t\n"])("renders empty notes %j as None yet", (projectNotes) => {
    const prompt = buildGatekeeperPrompt({ topology: "frontend", agentMode: "claude", projectNotes });
    expect(notesSection(prompt)).toBe("None yet");
  });

  it("renders populated notes verbatim (trimmed) instead of None yet", () => {
    const prompt = buildGatekeeperPrompt({ projectNotes: "  Internal tool for 5 admins.\r\nNo auth in v1.  " });
    expect(notesSection(prompt)).toBe("Internal tool for 5 admins.\nNo auth in v1.");
    expect(prompt).not.toContain("None yet");
  });

  it("never leaks undefined or null placeholders", () => {
    for (const input of [undefined, {}, { projectNotes: undefined }, { projectNotes: null }]) {
      const prompt = buildGatekeeperPrompt(input);
      expect(prompt).not.toMatch(/\bundefined\b|\bnull\b/);
      expect(notesSection(prompt)).toBe("None yet");
    }
  });
});

describe("buildGatekeeperPrompt — configuration", () => {
  it.each(TOPOLOGIES.flatMap((t) => AGENT_MODES.map((m) => [t, m] as const)))(
    "locks topology %s and agent mode %s",
    (topology, agentMode) => {
      const prompt = buildGatekeeperPrompt({ topology, agentMode });
      expect(prompt).toContain(`- **Project Topology:** ${TOPOLOGY_LABELS[topology]}\n`);
      expect(prompt).toContain(`- **Target Agent Mode:** ${AGENT_MODE_LABELS[agentMode]}\n`);
    },
  );

  it.each(AGENT_MODES)("uses the prompt label and never the UI badge for %s", (agentMode) => {
    const prompt = buildGatekeeperPrompt({ agentMode });
    expect(prompt).toContain(`- **Target Agent Mode:** ${AGENT_MODE_LABELS[agentMode]}\n`);
    expect(prompt).not.toContain(`Mode:** ${AGENT_MODE_OPTIONS[agentMode].badge}\n`);
    expect(prompt).not.toContain("3 tools");
    expect(prompt).not.toContain("Anthropic");
  });

  it("falls back to Monorepo + Multi-Agent for invalid selections", () => {
    const prompt = buildGatekeeperPrompt({ topology: "fullstack", agentMode: "cursor" });
    expect(prompt).toContain("- **Project Topology:** Monorepo\n");
    expect(prompt).toContain("- **Target Agent Mode:** Multi-Agent (Claude Code, OpenAI Codex, Google Antigravity)\n");
  });
});

describe("buildGatekeeperPrompt — contract", () => {
  const prompt = buildGatekeeperPrompt();

  it("lists the 7 target files: START.md + 6 docs/*.md", () => {
    expect(GATEKEEPER_TARGET_FILES).toHaveLength(7);
    expect(GATEKEEPER_TARGET_FILES.filter((f) => f.path.startsWith("docs/"))).toHaveLength(6);
    GATEKEEPER_TARGET_FILES.forEach((file, i) => {
      expect(prompt).toContain(`${i + 1}. \`${file.path}\``);
    });
  });

  it("includes anti-guessing and READY / NEEDS INPUT audit rules", () => {
    expect(prompt).toContain("**No guessing.**");
    expect(prompt).toContain("`READY`");
    expect(prompt).toContain("`NEEDS INPUT`");
    expect(prompt).toContain("audit the 6 `docs/*.md` files");
  });

  it("requires a Harness Inventory with one file per item, audited before READY", () => {
    expect(prompt).toContain("## Harness Inventory");
    expect(prompt).toContain("Each item becomes its own file");
    expect(prompt).toContain("Considered, not needed");
    expect(prompt).toContain("`docs/AGENTS_SETUP.md` is `READY` only when every inventory item is confirmed");
    expect(prompt).toContain("create each inventory item as its own file");
  });

  it.each([
    ["claude", ".claude/agents/<name>.md", ".codex/"],
    ["codex", ".codex/agents/<name>.toml", ".claude/"],
    ["antigravity", ".agents/agents/<name>.md", ".codex/"],
  ] as const)("shows only %s item paths", (agentMode, expected, absent) => {
    const modePrompt = buildGatekeeperPrompt({ agentMode });
    expect(modePrompt).toContain(expected);
    expect(modePrompt).not.toContain(absent);
  });

  it("is deterministic", () => {
    const input = { topology: "backend", agentMode: "codex", projectNotes: "API only" };
    expect(buildGatekeeperPrompt(input)).toBe(buildGatekeeperPrompt({ ...input }));
  });

  it("starts with the filename heading and ends with one newline", () => {
    expect(prompt.startsWith("# GATEKEEPER_PROMPT.md\n")).toBe(true);
    expect(prompt.endsWith("\n")).toBe(true);
    expect(prompt.endsWith("\n\n")).toBe(false);
  });

  it("matches the snapshot for a populated configuration", () => {
    expect(
      buildGatekeeperPrompt({ topology: "frontend", agentMode: "multi-agent", projectNotes: "Static docs site." }),
    ).toMatchSnapshot();
  });
});

describe("buildGatekeeperPrompt — paste target", () => {
  const chatbot = buildGatekeeperPrompt({ pasteTarget: "chatbot" });
  const codingAgent = buildGatekeeperPrompt({ pasteTarget: "coding-agent" });
  const rule6 =
    "6. Until I approve the generated files, do not scaffold the project, install dependencies, run setup commands, or create or edit any file other than the target files above.";

  it("defaults to the chatbot prompt", () => {
    expect(buildGatekeeperPrompt()).toBe(chatbot);
    expect(buildGatekeeperPrompt({ pasteTarget: "bogus" })).toBe(chatbot);
  });

  it("chatbot asks for fenced blocks, starts from earlier discussion, and has no rule 6", () => {
    expect(chatbot).toContain("each under a heading with its path and inside its own fenced Markdown block");
    expect(chatbot).toContain("If we have already discussed this project earlier in this conversation");
    // The target-file list also has a line 6, so check the Rules section only.
    expect(chatbot.split("## Rules")[1].split("## Audit")[0]).not.toMatch(/^6\. /m);
    expect(chatbot).not.toContain("Until I approve the generated files");
    expect(chatbot).not.toContain("Do not execute `START.md`");
    expect(chatbot).not.toContain("working as a coding agent");
  });

  it("coding-agent writes files itself, adds rule 6, and does not execute START.md", () => {
    expect(codingAgent).toContain(rule6);
    expect(codingAgent).toContain("write `START.md` and the 6 `docs/*.md` files to those paths in the repository");
    expect(codingAgent).toContain("ask before overwriting it");
    expect(codingAgent).toContain("Do not execute `START.md` until I ask you to.");
    expect(codingAgent).toContain(
      "First read any `README.md`, `START.md`, and `docs/*.md` that already exist in the repository.",
    );
    expect(codingAgent).toContain("working as a coding agent inside my repository");
    expect(codingAgent).not.toContain("fenced Markdown block");
    expect(codingAgent).not.toContain("If we have already discussed this project earlier in this conversation");
  });

  it.each(["chatbot", "coding-agent"] as const)("keeps the shared sections for %s", (pasteTarget) => {
    const prompt = buildGatekeeperPrompt({ pasteTarget, topology: "backend", agentMode: "codex" });
    expect(prompt).toContain("## Harness Inventory");
    expect(prompt).toContain("## Audit");
    expect(prompt).toContain("`READY`");
    expect(prompt).toContain("`NEEDS INPUT`");
    expect(prompt).toContain("## Locked Configuration");
    expect(prompt).toContain("- **Project Topology:** Backend\n");
    expect(prompt).toContain("- **Target Agent Mode:** OpenAI Codex\n");
    GATEKEEPER_TARGET_FILES.forEach((file, i) => {
      expect(prompt).toContain(`${i + 1}. \`${file.path}\``);
    });
  });

  it("matches the snapshot for a coding-agent configuration", () => {
    expect(
      buildGatekeeperPrompt({
        topology: "monorepo",
        agentMode: "multi-agent",
        pasteTarget: "coding-agent",
        projectNotes: "Existing Next.js repo; add an admin area.",
      }),
    ).toMatchSnapshot();
  });
});
