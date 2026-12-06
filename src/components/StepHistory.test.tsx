// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { historyStep, withHistoryStep } from "@/lib/step-history";
import { Configurator } from "./Configurator";
import { AGENT_MODE_BADGE_TONES } from "./option-icons";

const HAD_SCROLL = "scrollIntoView" in Element.prototype;
const ORIGINAL_SCROLL = Element.prototype.scrollIntoView;

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  Element.prototype.scrollIntoView = vi.fn() as unknown as typeof Element.prototype.scrollIntoView;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});

afterEach(() => {
  cleanup();
  if (HAD_SCROLL) Element.prototype.scrollIntoView = ORIGINAL_SCROLL;
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  Reflect.deleteProperty(window, "matchMedia");
  window.history.replaceState(null, "", "/");
});

const generateButton = () => screen.queryByRole("button", { name: "Generate prompt" });
const promptHeading = () => screen.queryByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ });
const radio = (name: RegExp | string) => screen.getByRole("radio", { name }) as HTMLInputElement;

async function pickNonDefaultsAndGenerate() {
  const user = userEvent.setup();
  render(<Configurator />);
  await user.click(radio("Backend"));
  await user.click(radio("Claude Code"));
  await user.click(radio("Coding agent"));
  await user.type(screen.getByLabelText(/Project notes/), "Some notes");
  await user.click(screen.getByRole("button", { name: "Generate prompt" }));
  expect(promptHeading()).not.toBeNull();
  return user;
}

function expectChoicesKept() {
  expect(radio("Backend").checked).toBe(true);
  expect(radio("Claude Code").checked).toBe(true);
  expect(radio("Coding agent").checked).toBe(true);
  expect((screen.getByLabelText(/Project notes/) as HTMLTextAreaElement).value).toBe("Some notes");
}

function expectFocusOnCheckedRadio() {
  const active = document.activeElement as HTMLInputElement;
  expect(active.type).toBe("radio");
  expect(active.checked).toBe(true);
}

describe("browser history for the two steps", () => {
  it("Generate marks the current entry setup and pushes a prompt entry", async () => {
    const before = window.history.length;
    await pickNonDefaultsAndGenerate();
    expect(historyStep(window.history.state)).toBe("prompt");
    expect(window.history.length).toBe(before + 1);
  });

  it.each(["Back to setup", "Edit setup"])("%s returns to setup, keeps choices and focuses a checked radio", async (name) => {
    const user = await pickNonDefaultsAndGenerate();
    await user.click(screen.getByRole("button", { name }));
    await waitFor(() => expect(generateButton()).not.toBeNull());
    expectChoicesKept();
    await waitFor(expectFocusOnCheckedRadio);
    expect(historyStep(window.history.state)).toBe("setup");
  });

  it.each(["Back to setup", "Edit setup"])(
    "%s switches directly (replaceState, no traversal) when the entry is not ours",
    async (name) => {
      const user = await pickNonDefaultsAndGenerate();
      // A fragment link leaves an entry without our key; pushState fires no popstate.
      window.history.pushState(null, "", "#contact");
      expect(historyStep(window.history.state)).toBeNull();
      const length = window.history.length;

      await user.click(screen.getByRole("button", { name }));

      expect(generateButton()).not.toBeNull();
      expectChoicesKept();
      expectFocusOnCheckedRadio();
      expect(historyStep(window.history.state)).toBe("setup");
      expect(window.history.length).toBe(length);
    },
  );

  it("Back and Forward move between the steps", async () => {
    await pickNonDefaultsAndGenerate();
    act(() => window.history.back());
    await waitFor(() => expect(generateButton()).not.toBeNull());
    expectChoicesKept();
    await waitFor(expectFocusOnCheckedRadio);

    act(() => window.history.forward());
    expect(await screen.findByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ })).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("GATEKEEPER_PROMPT.md preview")));
  });

  it("a reload on a prompt entry shows setup and rewrites the entry to setup", () => {
    window.history.replaceState(withHistoryStep("prompt", null), "");
    render(<Configurator />);
    expect(generateButton()).not.toBeNull();
    expect(historyStep(window.history.state)).toBe("setup");
  });

  it("a popstate without our step key leaves the prompt step showing", async () => {
    await pickNonDefaultsAndGenerate();
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
      window.dispatchEvent(new PopStateEvent("popstate", { state: { other: 1 } }));
    });
    expect(promptHeading()).not.toBeNull();
    expect(generateButton()).toBeNull();
  });
});

describe("option icons", () => {
  const groups: [string, string[]][] = [
    ["Project structure", ["Monorepo", "Frontend", "Backend"]],
    ["Where will you paste the prompt?", ["AI chat", "Coding agent"]],
  ];

  it.each(groups)("%s radios keep label-only names and carry a decorative svg", (legend, labels) => {
    render(<Configurator />);
    const group = within(screen.getByRole("group", { name: legend }));
    const radios = group.getAllByRole("radio");
    expect(radios).toHaveLength(labels.length);
    for (const label of labels) {
      const input = group.getByRole("radio", { name: label }) as HTMLInputElement;
      const svg = input.closest("label")?.querySelector("svg");
      expect(svg, label).toBeTruthy();
      expect(svg?.getAttribute("aria-hidden")).toBe("true");
      expect(svg?.querySelector("title")).toBeNull();
    }
  });

  it("Target agent setup radios keep label-only names; tool marks sit inside the badge", () => {
    render(<Configurator />);
    const group = within(screen.getByRole("group", { name: "Target agent setup" }));
    const labels = ["Multi-Agent", "Claude Code", "OpenAI Codex", "Google Antigravity"];
    expect(group.getAllByRole("radio")).toHaveLength(labels.length);
    for (const label of labels) {
      const input = group.getByRole("radio", { name: label }) as HTMLInputElement;
      const svgs = input.closest("label")!.querySelectorAll("svg");
      if (label === "Multi-Agent") {
        expect(svgs, label).toHaveLength(0);
        continue;
      }
      expect(svgs, label).toHaveLength(1);
      const svg = svgs[0];
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.querySelector("title")).toBeNull();
      const badge = document.getElementById(input.getAttribute("aria-describedby")!.split(" ")[0]);
      expect(badge?.contains(svg), label).toBe(true);
    }
  });
});

describe("agent mode badges", () => {
  const expected: [string, string][] = [
    ["Multi-Agent", "3 tools Claude Code, OpenAI Codex, Google Antigravity"],
    ["Claude Code", "Anthropic"],
    ["OpenAI Codex", "OpenAI"],
    ["Google Antigravity", "Google"],
  ];

  it.each(expected)("%s keeps a label-only name and is described by its badge", (label, description) => {
    render(<Configurator />);
    const group = within(screen.getByRole("group", { name: "Target agent setup" }));
    const input = group.getByRole("radio", { name: label });
    const ids = (input.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    expect(ids.length).toBeGreaterThan(0);
    const text = ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
    expect(text).toBe(description);
    const name = (input.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    expect(name).toBe(label);
  });
});

describe("agent mode badge brand colours", () => {
  const agentBadge = (label: string) => {
    render(<Configurator />);
    const group = within(screen.getByRole("group", { name: "Target agent setup" }));
    const input = group.getByRole("radio", { name: label });
    const badge = document.getElementById(input.getAttribute("aria-describedby")!.split(" ")[0]) as HTMLElement;
    expect(badge).toBeTruthy();
    return { input, badge };
  };

  it.each([
    ["Multi-Agent", "multi-agent"],
    ["Claude Code", "claude"],
    ["OpenAI Codex", "codex"],
    ["Google Antigravity", "antigravity"],
  ] as const)("%s badge carries its tone classes", (label, mode) => {
    const { badge } = agentBadge(label);
    const list = badge.className.split(/\s+/);
    for (const cls of AGENT_MODE_BADGE_TONES[mode].split(" ")) expect(list, cls).toContain(cls);
    expect(list).toContain("border");
  });

  it("keeps the pill the same when the selection moves", async () => {
    const user = userEvent.setup();
    const { badge } = agentBadge("Claude Code");
    const before = badge.className;
    await user.click(radio("Claude Code"));
    expect(badge.className).toBe(before);
  });

  it("colours Claude's mark with text-claude and Codex's with text-openai", () => {
    expect(agentBadge("Claude Code").badge.querySelector("svg")?.getAttribute("class")?.split(/\s+/)).toContain("text-claude");
    cleanup();
    expect(agentBadge("OpenAI Codex").badge.querySelector("svg")?.getAttribute("class")?.split(/\s+/)).toContain("text-openai");
  });

  it("gives Google's mark four coloured paths", () => {
    const svg = agentBadge("Google Antigravity").badge.querySelector("svg");
    expect([...(svg?.querySelectorAll("path") ?? [])].map((p) => p.getAttribute("fill"))).toEqual([
      "#4285F4",
      "#34A853",
      "#FBBC05",
      "#EA4335",
    ]);
  });

  it("gives Multi-Agent's badge no mark, and radio names stay label-only", () => {
    const { input, badge } = agentBadge("Multi-Agent");
    expect(badge.querySelector("svg")).toBeNull();
    const name = (input.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    expect(name).toBe("Multi-Agent");
  });
});

describe("setup workspace content", () => {
  it("no longer lists the files you'll get", () => {
    render(<Configurator />);
    const setup = document.getElementById("setup") as HTMLElement;
    expect(setup).not.toBeNull();
    expect(within(setup).queryByRole("heading", { name: /you.ll get/i })).toBeNull();
    expect(setup.textContent).not.toMatch(/you.ll get/i);
    expect(setup.textContent).not.toContain("AGENTS_SETUP.md");
    expect(setup.textContent).not.toContain("SCHEMA.md");
  });
});
