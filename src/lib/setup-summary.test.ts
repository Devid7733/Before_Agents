import { describe, expect, it } from "vitest";
import {
  AGENT_MODE_OPTIONS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  EMPTY_NOTES_TEXT,
  PASTE_TARGET_OPTIONS,
  PASTE_TARGETS,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  type PromptOptions,
} from "./config";
import {
  formatSetupChoices,
  NOTES_ADDED_TEXT,
  SETUP_SUMMARY_SEPARATOR,
  setupSummary,
} from "./setup-summary";

const withOptions = (overrides: Partial<PromptOptions>): PromptOptions => ({
  ...DEFAULT_PROMPT_OPTIONS,
  ...overrides,
});

describe("setupSummary", () => {
  it("summarizes the default options in form order with short labels", () => {
    const summary = setupSummary(DEFAULT_PROMPT_OPTIONS);
    expect(summary.choices).toEqual([
      TOPOLOGY_LABELS[DEFAULT_PROMPT_OPTIONS.topology],
      AGENT_MODE_OPTIONS[DEFAULT_PROMPT_OPTIONS.agentMode].label,
      PASTE_TARGET_OPTIONS[DEFAULT_PROMPT_OPTIONS.pasteTarget].label,
    ]);
    expect(summary.notes).toBe(EMPTY_NOTES_TEXT);
    expect(summary.notes).toBe("None yet");
  });

  it.each(TOPOLOGIES)("maps topology %s to its label in the first slot", (topology) => {
    expect(setupSummary(withOptions({ topology })).choices[0]).toBe(TOPOLOGY_LABELS[topology]);
  });

  it.each(AGENT_MODES)("maps agent mode %s to its short label in the second slot", (agentMode) => {
    expect(setupSummary(withOptions({ agentMode })).choices[1]).toBe(AGENT_MODE_OPTIONS[agentMode].label);
  });

  it("uses the short Multi-Agent label, not the long one", () => {
    const [, agent] = setupSummary(withOptions({ agentMode: "multi-agent" })).choices;
    expect(agent).toBe("Multi-Agent");
    expect(agent).not.toContain("(");
  });

  it.each(PASTE_TARGETS)("maps paste target %s to its label in the third slot", (pasteTarget) => {
    expect(setupSummary(withOptions({ pasteTarget })).choices[2]).toBe(PASTE_TARGET_OPTIONS[pasteTarget].label);
  });

  it.each([
    ["empty", ""],
    ["whitespace-only", "   \t  "],
    ["newline-only", "\n\n"],
    ["CRLF-only", "\r\n\r\n"],
    ["mixed whitespace and CRLF", " \r\n \t\r\n "],
  ])("reports no notes for %s notes", (_name, projectNotes) => {
    expect(setupSummary(withOptions({ projectNotes })).notes).toBe(EMPTY_NOTES_TEXT);
  });

  it.each([
    ["plain text", "Uses Stripe"],
    ["text with surrounding whitespace", "  \n Uses Stripe \r\n "],
    ["multi-line CRLF text", "line one\r\nline two"],
  ])("reports notes as added for %s", (_name, projectNotes) => {
    expect(setupSummary(withOptions({ projectNotes })).notes).toBe(NOTES_ADDED_TEXT);
    expect(NOTES_ADDED_TEXT).toBe("Added");
  });

  it("does not mutate its input", () => {
    const input = withOptions({ projectNotes: "  keep me \r\n" });
    const snapshot = { ...input };
    setupSummary(input);
    expect(input).toEqual(snapshot);

    const defaultsSnapshot = { ...DEFAULT_PROMPT_OPTIONS };
    setupSummary(DEFAULT_PROMPT_OPTIONS);
    expect(DEFAULT_PROMPT_OPTIONS).toEqual(defaultsSnapshot);
  });
});

describe("formatSetupChoices", () => {
  it("joins the default choices into one line", () => {
    expect(formatSetupChoices(setupSummary(DEFAULT_PROMPT_OPTIONS))).toBe("Monorepo · Multi-Agent · AI chat");
  });

  it("joins with the shared separator", () => {
    const summary = setupSummary(withOptions({ topology: "backend", agentMode: "codex", pasteTarget: "coding-agent" }));
    expect(formatSetupChoices(summary)).toBe(summary.choices.join(SETUP_SUMMARY_SEPARATOR));
    expect(formatSetupChoices(summary)).toBe("Backend · OpenAI Codex · Coding agent");
  });
});
