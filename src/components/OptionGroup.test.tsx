// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OptionGroup } from "./OptionGroup";

afterEach(cleanup);

const OPTIONS = ["a", "b"] as const;
const LABELS = { a: "Multi-Agent", b: "Solo" };

function renderGroup(onChange = vi.fn()) {
  render(
    <OptionGroup
      legend="Agent setup"
      name="agent"
      options={OPTIONS}
      labels={LABELS}
      descriptions={{ a: "Claude Code, Codex" }}
      value="b"
      onChange={onChange}
    />,
  );
  return onChange;
}

describe("OptionGroup", () => {
  it("names the group with the legend", () => {
    renderGroup();
    expect(screen.getByRole("group", { name: "Agent setup" })).toBeTruthy();
  });

  it("names a described radio by its short label only and links the description", () => {
    renderGroup();
    const radio = screen.getByRole("radio", { name: "Multi-Agent" });
    const describedBy = radio.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)?.textContent).toBe("Claude Code, Codex");
  });

  it("gives radios without a description their label as name and no aria-describedby", () => {
    renderGroup();
    const radio = screen.getByRole("radio", { name: "Solo" });
    expect(radio.hasAttribute("aria-describedby")).toBe(false);
    expect(radio.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("reflects the current value", () => {
    renderGroup();
    expect((screen.getByRole("radio", { name: "Solo" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("radio", { name: "Multi-Agent" }) as HTMLInputElement).checked).toBe(false);
  });

  it("calls onChange with the option value on click", async () => {
    const onChange = renderGroup();
    await userEvent.setup().click(screen.getByRole("radio", { name: "Multi-Agent" }));
    expect(onChange).toHaveBeenCalledWith("a");
  });
});
