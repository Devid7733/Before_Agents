import { describe, expect, it } from "vitest";
import {
  AGENT_MODE_LABELS,
  AGENT_MODE_OPTIONS,
  AGENT_MODES,
  DEFAULT_PASTE_TARGET,
  DEFAULT_PROMPT_OPTIONS,
  formatCharacterCount,
  isPasteTarget,
  normalizeAgentMode,
  normalizeNotes,
  normalizePasteTarget,
  normalizePromptOptions,
  normalizeTopology,
  PASTE_TARGET_OPTIONS,
  PASTE_TARGET_STEPS,
  PASTE_TARGETS,
  PROJECT_NOTES_MAX_LENGTH,
  renderNotes,
  TOPOLOGIES,
  validateProjectNotes,
} from "./config";

describe("normalizeTopology", () => {
  it.each(TOPOLOGIES)("keeps valid value %s", (t) => {
    expect(normalizeTopology(t)).toBe(t);
  });

  it.each([undefined, null, "", "Frontend", "fullstack", 42])("falls back to monorepo for %s", (v) => {
    expect(normalizeTopology(v)).toBe("monorepo");
  });
});

describe("normalizeAgentMode", () => {
  it.each(AGENT_MODES)("keeps valid value %s", (m) => {
    expect(normalizeAgentMode(m)).toBe(m);
  });

  it.each([undefined, null, "", "Claude", "cursor", "windsurf", {}])("falls back to multi-agent for %s", (v) => {
    expect(normalizeAgentMode(v)).toBe("multi-agent");
  });
});

describe("notes", () => {
  it.each(["", "   ", "\n\t \r\n", undefined, null, 7])("renders empty or non-string %j as None yet", (v) => {
    expect(normalizeNotes(v)).toBe("");
    expect(renderNotes(v)).toBe("None yet");
  });

  it("trims populated notes and normalizes line endings", () => {
    expect(normalizeNotes("  Static site\r\nfor docs  ")).toBe("Static site\nfor docs");
    expect(renderNotes("  Static site\r\nfor docs  ")).toBe("Static site\nfor docs");
  });
});

describe("validateProjectNotes", () => {
  it("uses a 3,000-character limit and formats counts with commas", () => {
    expect(PROJECT_NOTES_MAX_LENGTH).toBe(3000);
    expect(formatCharacterCount(0)).toBe("0");
    expect(formatCharacterCount(3000)).toBe("3,000");
    expect(formatCharacterCount(3240)).toBe("3,240");
  });

  it("accepts empty, non-string, and notes up to the exact limit", () => {
    expect(validateProjectNotes("")).toEqual({ length: 0, maxLength: 3000, overBy: 0, isOverLimit: false });
    expect(validateProjectNotes(undefined)).toEqual({ length: 0, maxLength: 3000, overBy: 0, isOverLimit: false });
    expect(validateProjectNotes("a".repeat(3000))).toEqual({
      length: 3000,
      maxLength: 3000,
      overBy: 0,
      isOverLimit: false,
    });
  });

  it("reports overBy when notes exceed 3,000 characters and normalizes CRLF before counting", () => {
    expect(validateProjectNotes("a".repeat(3001))).toEqual({
      length: 3001,
      maxLength: 3000,
      overBy: 1,
      isOverLimit: true,
    });
    expect(validateProjectNotes("a".repeat(3240))).toEqual({
      length: 3240,
      maxLength: 3000,
      overBy: 240,
      isOverLimit: true,
    });
    expect(validateProjectNotes("a\r\n".repeat(1500))).toEqual({
      length: 3000,
      maxLength: 3000,
      overBy: 0,
      isOverLimit: false,
    });
  });
});

describe("normalizePromptOptions", () => {
  it("returns defaults when called with nothing", () => {
    expect(normalizePromptOptions()).toEqual(DEFAULT_PROMPT_OPTIONS);
  });

  it("defaults the paste target to coding-agent", () => {
    expect(DEFAULT_PASTE_TARGET).toBe("coding-agent");
    expect(DEFAULT_PROMPT_OPTIONS.pasteTarget).toBe("coding-agent");
  });

  it("keeps a valid paste target and repairs an invalid one", () => {
    expect(normalizePromptOptions({ pasteTarget: "chatbot" }).pasteTarget).toBe("chatbot");
    expect(normalizePromptOptions({ pasteTarget: "bogus" }).pasteTarget).toBe("coding-agent");
  });

  it("repairs invalid fields independently", () => {
    expect(normalizePromptOptions({ topology: "backend", agentMode: "nope", projectNotes: "  x " })).toEqual({
      projectMode: "new",
      topology: "backend",
      agentMode: "multi-agent",
      pasteTarget: "coding-agent",
      projectNotes: "x",
    });
  });
});

describe("AGENT_MODE_OPTIONS", () => {
  it("has an entry for every agent mode", () => {
    expect(Object.keys(AGENT_MODE_OPTIONS).sort()).toEqual([...AGENT_MODES].sort());
  });

  it("splits multi-agent into a short label and a description", () => {
    expect(AGENT_MODE_OPTIONS["multi-agent"]).toEqual({
      label: "Multi-Agent",
      description: "Claude Code, OpenAI Codex, Google Antigravity",
      badge: "3 tools",
    });
  });

  it.each(AGENT_MODES.filter((m) => m !== "multi-agent"))("uses the prompt label and no description for %s", (m) => {
    expect(AGENT_MODE_OPTIONS[m].label).toBe(AGENT_MODE_LABELS[m]);
    expect(AGENT_MODE_OPTIONS[m].description).toBeUndefined();
  });

  it.each([
    ["multi-agent", "3 tools"],
    ["claude", "Anthropic"],
    ["codex", "OpenAI"],
    ["antigravity", "Google"],
  ] as const)("badges %s as %s", (mode, badge) => {
    expect(AGENT_MODE_OPTIONS[mode].badge).toBe(badge);
  });

  it("gives every agent mode a non-empty badge", () => {
    for (const mode of AGENT_MODES) {
      expect(AGENT_MODE_OPTIONS[mode].badge?.trim()).toBeTruthy();
    }
  });

  it("badges coding-agent as Recommended and leaves AI chat without a badge", () => {
    expect(PASTE_TARGET_OPTIONS["coding-agent"].badge).toBe("Recommended");
    expect(PASTE_TARGET_OPTIONS.chatbot.badge).toBeUndefined();
  });

  it("leaves the prompt label for multi-agent unchanged", () => {
    expect(AGENT_MODE_LABELS["multi-agent"]).toBe("Multi-Agent (Claude Code, OpenAI Codex, Google Antigravity)");
  });
});

describe("normalizePasteTarget", () => {
  it.each(PASTE_TARGETS)("keeps valid value %s", (t) => {
    expect(normalizePasteTarget(t)).toBe(t);
    expect(isPasteTarget(t)).toBe(true);
  });

  it.each([undefined, null, "", "Chatbot", "coding_agent", 42, {}])("falls back to coding-agent for %j", (v) => {
    expect(normalizePasteTarget(v)).toBe("coding-agent");
    expect(isPasteTarget(v)).toBe(false);
  });
});

describe("PASTE_TARGET_OPTIONS", () => {
  it("has an entry for every paste target", () => {
    expect(Object.keys(PASTE_TARGET_OPTIONS).sort()).toEqual([...PASTE_TARGETS].sort());
  });

  it("gives every target a label and a description", () => {
    for (const target of PASTE_TARGETS) {
      expect(PASTE_TARGET_OPTIONS[target].label).not.toBe("");
      expect(PASTE_TARGET_OPTIONS[target].description).toBeTruthy();
    }
    expect(PASTE_TARGET_OPTIONS.chatbot.label).toBe("AI chat");
    expect(PASTE_TARGET_OPTIONS["coding-agent"].label).toBe("Coding agent");
  });
});

describe("PASTE_TARGET_STEPS", () => {
  it("has an entry for every paste target", () => {
    expect(Object.keys(PASTE_TARGET_STEPS).sort()).toEqual([...PASTE_TARGETS].sort());
  });

  it.each(PASTE_TARGETS)("has 4 non-empty steps with balanced backticks for %s", (target) => {
    const steps = PASTE_TARGET_STEPS[target];
    expect(steps).toHaveLength(4);
    for (const step of steps) {
      expect(step.trim()).not.toBe("");
      expect((step.match(/`/g) ?? []).length % 2).toBe(0);
    }
    expect(steps.some((step) => step.includes("START.md"))).toBe(true);
  });
});
