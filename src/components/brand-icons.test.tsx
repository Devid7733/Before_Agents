// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ClaudeMark, GoogleMark, OpenAIMark } from "./brand-icons";
import { AGENT_MODES } from "@/lib/config";
import { AGENT_MODE_BADGE_ICONS, AGENT_MODE_BADGE_TONES } from "./option-icons";

afterEach(cleanup);

describe.each([
  ["ClaudeMark", ClaudeMark, "text-claude"],
  ["OpenAIMark", OpenAIMark, "text-openai"],
])("%s", (_name, Mark, brandClass) => {
  it("is a decorative currentColor svg with a single path and no title", () => {
    const { container } = render(<Mark />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("fill")).toBe("currentColor");
    expect(svg?.querySelector("title")).toBeNull();
    expect(svg?.querySelectorAll("path")).toHaveLength(1);
    expect(svg?.textContent).toBe("");
  });

  it("carries its brand class and passes a size className through", () => {
    const { container } = render(<Mark className="size-3" />);
    const list = (container.querySelector("svg")?.getAttribute("class") ?? "").split(/\s+/);
    expect(list).toContain(brandClass);
    expect(list).toContain("size-3");
  });

  it("carries its brand class without a passed className", () => {
    const { container } = render(<Mark />);
    expect(container.querySelector("svg")?.getAttribute("class")?.split(/\s+/)).toContain(brandClass);
  });
});

describe("GoogleMark", () => {
  it("is a decorative svg with four official-colour paths, no currentColor and no title", () => {
    const { container } = render(<GoogleMark />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.hasAttribute("fill")).toBe(false);
    expect(svg?.querySelector("title")).toBeNull();
    expect(svg?.textContent).toBe("");
    const paths = [...(svg?.querySelectorAll("path") ?? [])];
    expect(paths.map((p) => p.getAttribute("fill"))).toEqual(["#4285F4", "#34A853", "#FBBC05", "#EA4335"]);
    expect(container.innerHTML).not.toContain("currentColor");
  });

  it("passes a size className through unchanged", () => {
    const { container } = render(<GoogleMark className="size-3" />);
    expect(container.querySelector("svg")?.getAttribute("class")).toBe("size-3");
  });
});

describe("AGENT_MODE_BADGE_TONES", () => {
  it("covers every agent mode", () => {
    expect(Object.keys(AGENT_MODE_BADGE_TONES).sort()).toEqual([...AGENT_MODES].sort());
  });
});

describe("AGENT_MODE_BADGE_ICONS", () => {
  it("maps each maker's agent mode to its mark and leaves multi-agent out", () => {
    expect(AGENT_MODE_BADGE_ICONS.claude).toBe(ClaudeMark);
    expect(AGENT_MODE_BADGE_ICONS.codex).toBe(OpenAIMark);
    expect(AGENT_MODE_BADGE_ICONS.antigravity).toBe(GoogleMark);
    expect("multi-agent" in AGENT_MODE_BADGE_ICONS).toBe(false);
    expect(Object.keys(AGENT_MODE_BADGE_ICONS).sort()).toEqual(["antigravity", "claude", "codex"]);
  });
});
