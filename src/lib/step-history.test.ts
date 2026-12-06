import { describe, expect, it } from "vitest";
import { historyStep, STEP_HISTORY_KEY, withHistoryStep } from "./step-history";

describe("historyStep", () => {
  it.each(["setup", "prompt"] as const)("returns %s for an entry carrying it", (step) => {
    expect(historyStep({ [STEP_HISTORY_KEY]: step })).toBe(step);
    expect(historyStep({ other: 1, [STEP_HISTORY_KEY]: step })).toBe(step);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["an array", [STEP_HISTORY_KEY, "setup"]],
    ["a string", "setup"],
    ["a number", 1],
    ["a boolean", true],
    ["an object without the key", { other: "setup" }],
    ["an unknown step", { [STEP_HISTORY_KEY]: "other" }],
    ["a non-string step", { [STEP_HISTORY_KEY]: 1 }],
    ["a null step", { [STEP_HISTORY_KEY]: null }],
  ])("returns null for %s", (_name, state) => {
    expect(historyStep(state)).toBeNull();
  });
});

describe("withHistoryStep", () => {
  it("sets the step on empty state", () => {
    expect(withHistoryStep("prompt", null)).toEqual({ [STEP_HISTORY_KEY]: "prompt" });
  });

  it("keeps every key of routerState and current, with current winning clashes", () => {
    const result = withHistoryStep("setup", { a: "current", c: 3 }, { a: "router", b: 2 });
    expect(result).toEqual({ a: "current", b: 2, c: 3, [STEP_HISTORY_KEY]: "setup" });
  });

  it("sets the step last, overriding an existing step", () => {
    const result = withHistoryStep("setup", { [STEP_HISTORY_KEY]: "prompt" }, { [STEP_HISTORY_KEY]: "prompt" });
    expect(result[STEP_HISTORY_KEY]).toBe("setup");
    expect(Object.keys(result).at(-1)).toBe(STEP_HISTORY_KEY);
  });

  it.each([null, undefined, "x", 5, true, ["a"]])("ignores non-object input %j", (value) => {
    expect(withHistoryStep("prompt", value, value)).toEqual({ [STEP_HISTORY_KEY]: "prompt" });
    expect(withHistoryStep("prompt", value)).toEqual({ [STEP_HISTORY_KEY]: "prompt" });
  });

  it("does not mutate its inputs", () => {
    const current = { a: 1, [STEP_HISTORY_KEY]: "prompt" };
    const router = { b: 2 };
    const result = withHistoryStep("setup", current, router);
    expect(current).toEqual({ a: 1, [STEP_HISTORY_KEY]: "prompt" });
    expect(router).toEqual({ b: 2 });
    expect(result).not.toBe(current);
    expect(result).not.toBe(router);
  });

  it("round-trips through historyStep", () => {
    expect(historyStep(withHistoryStep("prompt", { x: 1 }))).toBe("prompt");
  });
});
