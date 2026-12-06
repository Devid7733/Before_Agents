import { describe, expect, it } from "vitest";
import {
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  normalizeAgentMode,
  normalizeNotes,
  normalizePromptOptions,
  normalizeTopology,
  renderNotes,
  TOPOLOGIES,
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

  it.each([undefined, null, "", "Claude", "cursor", {}])("falls back to multi-agent for %s", (v) => {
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

describe("normalizePromptOptions", () => {
  it("returns defaults when called with nothing", () => {
    expect(normalizePromptOptions()).toEqual(DEFAULT_PROMPT_OPTIONS);
  });

  it("repairs invalid fields independently", () => {
    expect(normalizePromptOptions({ topology: "backend", agentMode: "nope", projectNotes: "  x " })).toEqual({
      topology: "backend",
      agentMode: "multi-agent",
      projectNotes: "x",
    });
  });
});
