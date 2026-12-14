// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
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
    expect(screen.getByRole("radio", { name: "Solo" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Multi-Agent" }).getAttribute("aria-checked")).toBe("false");
  });

  describe("badges", () => {
    const BADGE_OPTIONS = ["a", "b", "c"] as const;
    const BADGE_LABELS = { a: "Multi-Agent", b: "Claude Code", c: "Plain" };

    function renderBadged(value: "a" | "b" | "c" = "b") {
      render(
        <OptionGroup
          legend="Agent setup"
          name="agent"
          options={BADGE_OPTIONS}
          labels={BADGE_LABELS}
          descriptions={{ a: "Three tools" }}
          badges={{ a: "3 tools", b: "Anthropic" }}
          value={value}
          onChange={() => {}}
        />,
      );
    }

    /** Resolves a space-separated id list to the element texts, as assistive tech would. */
    function resolveIds(ids: string | null): string[] {
      return (ids ?? "")
        .split(" ")
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "");
    }

    it("keeps the label-only accessible name and points the description at the badge", () => {
      renderBadged();
      const radio = screen.getByRole("radio", { name: "Claude Code" });
      const describedBy = radio.getAttribute("aria-describedby");
      expect(describedBy).toBeTruthy();
      expect(describedBy!.split(" ")).toHaveLength(1);
      expect(document.getElementById(describedBy!)?.textContent).toBe("Anthropic");
      expect(resolveIds(radio.getAttribute("aria-labelledby"))).toEqual(["Claude Code"]);
    });

    it("lists the badge id before the description id and reads both", () => {
      renderBadged();
      const radio = screen.getByRole("radio", { name: "Multi-Agent" });
      const ids = radio.getAttribute("aria-describedby")!.split(" ");
      expect(ids).toHaveLength(2);
      expect(ids[0]).toMatch(/-badge$/);
      expect(ids[1]).toMatch(/-description$/);
      expect(resolveIds(radio.getAttribute("aria-describedby")).join(" ")).toBe("3 tools Three tools");
    });

    it("lists no ids for an option with neither badge nor description", () => {
      renderBadged();
      const radio = screen.getByRole("radio", { name: "Plain" });
      expect(radio.hasAttribute("aria-describedby")).toBe(false);
      expect(radio.hasAttribute("aria-labelledby")).toBe(false);
    });

    const NEUTRAL = ["border-badge-neutral-line", "bg-badge-neutral"];
    const classes = (el: HTMLElement) => el.className.split(/\s+/);

    it("uses the neutral tone for a badge without a tone, and keeps border and py-px", () => {
      renderBadged("b");
      for (const text of ["Anthropic", "3 tools"]) {
        const list = classes(screen.getByText(text));
        expect(list).toEqual(expect.arrayContaining([...NEUTRAL, "border", "py-px", "text-foreground/80"]));
      }
    });

    it("appends the tone from badgeTones to the pill, only for the options that have one", () => {
      render(
        <OptionGroup
          legend="Agent setup"
          name="agent"
          options={BADGE_OPTIONS}
          labels={BADGE_LABELS}
          badges={{ a: "3 tools", b: "Anthropic" }}
          badgeTones={{ b: "border-badge-claude-line bg-badge-claude" }}
          value="a"
          onChange={() => {}}
        />,
      );
      const toned = classes(screen.getByText("Anthropic"));
      expect(toned).toEqual(expect.arrayContaining(["border", "py-px", "border-badge-claude-line", "bg-badge-claude"]));
      expect(toned).not.toContain("bg-badge-neutral");
      const plain = classes(screen.getByText("3 tools"));
      expect(plain).toEqual(expect.arrayContaining(NEUTRAL));
      expect(plain).not.toContain("bg-badge-claude");
    });

    it("renders the same pill classes whether its option is checked or not, including after a click", async () => {
      function Harness() {
        const [value, setValue] = useState<"a" | "b" | "c">("b");
        return (
          <OptionGroup
            legend="Agent setup"
            name="agent"
            options={BADGE_OPTIONS}
            labels={BADGE_LABELS}
            badges={{ a: "3 tools", b: "Anthropic" }}
            badgeTones={{ a: "border-badge-accent-line bg-badge-accent", b: "border-badge-claude-line bg-badge-claude" }}
            value={value}
            onChange={setValue}
          />
        );
      }
      render(<Harness />);
      const before = { a: screen.getByText("3 tools").className, b: screen.getByText("Anthropic").className };
      await userEvent.setup().click(screen.getByRole("radio", { name: "Multi-Agent" }));
      expect(screen.getByRole("radio", { name: "Multi-Agent" }).getAttribute("aria-checked")).toBe("true");
      expect(screen.getByText("3 tools").className).toBe(before.a);
      expect(screen.getByText("Anthropic").className).toBe(before.b);
      expect(before.a).toContain("bg-badge-accent");
      expect(before.b).toContain("bg-badge-claude");
    });

    describe("badgeIcons", () => {
      const Mark = ({ className }: { className?: string }) => (
        <svg data-testid="mark" aria-hidden="true" className={className}>
          <path d="M0 0" />
        </svg>
      );

      function renderWithIcons() {
        render(
          <OptionGroup
            legend="Agent setup"
            name="agent"
            options={BADGE_OPTIONS}
            labels={BADGE_LABELS}
            badges={{ a: "3 tools", b: "Anthropic" }}
            // "c" has an icon but no badge; "a" has a badge but no icon.
            badgeIcons={{ b: Mark, c: Mark }}
            value="b"
            onChange={() => {}}
          />,
        );
      }

      it("renders the mark inside the badge, aria-hidden, before the text", () => {
        renderWithIcons();
        const badge = screen.getByText("Anthropic");
        const svg = badge.querySelector("svg");
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute("aria-hidden")).toBe("true");
        expect(badge.firstElementChild).toBe(svg);
        expect(badge.firstChild).toBe(svg);
        expect(badge.lastChild?.textContent).toBe("Anthropic");
      });

      it("keeps the label-only name and the exact badge text as the description", () => {
        renderWithIcons();
        const radio = screen.getByRole("radio", { name: "Claude Code" });
        const describedBy = radio.getAttribute("aria-describedby")!;
        expect(document.getElementById(describedBy)?.textContent).toBe("Anthropic");
        expect(screen.getAllByTestId("mark")).toHaveLength(1);
      });

      it("renders no mark for an option without a badge, or a badge without an entry", () => {
        renderWithIcons();
        const label = (name: string) => screen.getByRole("radio", { name }).closest("label")!;
        expect(label("Plain").querySelector("svg")).toBeNull();
        expect(label("Multi-Agent").querySelector("svg")).toBeNull();
      });
    });
  });

  describe("inline help disclosures", () => {
    it("toggles FAQ-style animated overview and setup outside the radio label without changing selection", async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(
        <OptionGroup
          legend="Target agent setup"
          name="agent"
          options={OPTIONS}
          labels={LABELS}
          helps={{
            a: {
              overview: "Shares skills across tools.",
              setup: "`AGENTS.md` and `.agents/skills/`.",
              note: "Keeps rules tool-native.",
            },
          }}
          value="b"
          onChange={onChange}
        />,
      );

      const helpBtn = screen.getByRole("button", { name: "About Multi-Agent" });
      expect(helpBtn.closest("label")).toBeNull();
      expect(helpBtn.getAttribute("aria-expanded")).toBe("false");
      expect(helpBtn.getAttribute("data-state")).toBe("closed");
      expect(screen.queryByRole("button", { name: "About Solo" })).toBeNull();
      expect(screen.queryByText("Shares skills across tools.")).toBeNull();

      await user.click(helpBtn);
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByRole("radio", { name: "Solo" }).getAttribute("aria-checked")).toBe("true");
      expect(helpBtn.getAttribute("aria-expanded")).toBe("true");
      expect(helpBtn.getAttribute("data-state")).toBe("open");
      const panelId = helpBtn.getAttribute("aria-controls")!;
      const panel = document.getElementById(panelId)!;
      expect(panel.getAttribute("data-state")).toBe("open");
      expect(panel.className).toContain("data-[state=open]:animate-accordion-down");
      expect(panel.className).toContain("data-[state=closed]:animate-accordion-up");
      expect(panel.className).toContain("overflow-hidden");
      expect(panel.textContent).toContain("Shares skills across tools.");
      expect(panel.textContent).toContain("Keeps rules tool-native.");
      expect(panel.querySelector("code")?.textContent).toBe("AGENTS.md");

      await user.click(helpBtn);
      expect(helpBtn.getAttribute("aria-expanded")).toBe("false");
      expect(helpBtn.getAttribute("data-state")).toBe("closed");
      expect(screen.queryByText("Shares skills across tools.")).toBeNull();
    });

    it("keeps arrow-key radio navigation working alongside accordion triggers", async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(
        <OptionGroup
          legend="Target agent setup"
          name="agent"
          options={OPTIONS}
          labels={LABELS}
          helps={{
            a: { overview: "A", setup: "`AGENTS.md`" },
            b: { overview: "B", setup: "`CLAUDE.md`" },
          }}
          value="a"
          onChange={onChange}
        />,
      );

      const firstRadio = screen.getByRole("radio", { name: "Multi-Agent" });
      const secondRadio = screen.getByRole("radio", { name: "Solo" });
      await user.click(firstRadio);
      // Radix moves focus on a timer and selects the focused radio while the arrow is down.
      await user.keyboard("{ArrowRight>}");
      await waitFor(() => expect(document.activeElement).toBe(secondRadio));
      await user.keyboard("{/ArrowRight}");
      expect(onChange).toHaveBeenCalledWith("b");
    });
  });

  it("calls onChange with the option value on click", async () => {
    const onChange = renderGroup();
    await userEvent.setup().click(screen.getByRole("radio", { name: "Multi-Agent" }));
    expect(onChange).toHaveBeenCalledWith("a");
  });
});
