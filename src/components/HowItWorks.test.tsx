// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HowItWorks } from "./HowItWorks";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NAMES = ["Pick your setup", "Paste the prompt", "Answer until every doc is READY", "Run START.md"];
const tabs = () => screen.getAllByRole("tab");
const key = (el: HTMLElement, k: string) => fireEvent.keyDown(el, { key: k });

describe("HowItWorks tabs", () => {
  it("has one vertical tablist with the four step tabs, first selected", () => {
    render(<HowItWorks />);
    const lists = screen.getAllByRole("tablist");
    expect(lists).toHaveLength(1);
    expect(lists[0].getAttribute("aria-orientation")).toBe("vertical");
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    NAMES.forEach((name) => expect(screen.getByRole("tab", { name })).toBeTruthy());
    expect(tabs()).toHaveLength(4);
  });

  it("uses a roving tabindex", () => {
    render(<HowItWorks />);
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    fireEvent.click(tabs()[2]);
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["-1", "-1", "0", "-1"]);
  });

  it("links each tab to a tabpanel and labels the visible panel with the step title", () => {
    const { container } = render(<HowItWorks />);
    tabs().forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls") as string);
      expect(panel?.getAttribute("role")).toBe("tabpanel");
      expect(panel?.getAttribute("aria-labelledby")).toBe(tab.getAttribute("aria-labelledby"));
      expect(container.contains(panel)).toBe(true);
      fireEvent.click(tab);
      expect(screen.getByRole("tabpanel", { name: NAMES[i] })).toBe(panel);
    });
  });

  it("shows exactly one tabpanel; the others are hidden", () => {
    const { container } = render(<HowItWorks />);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(tabs()[i]);
      expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
      const all = [...container.querySelectorAll('[role="tabpanel"]')];
      expect(all).toHaveLength(4);
      expect(all.filter((p) => p.hasAttribute("hidden"))).toHaveLength(3);
      expect(all[i].hasAttribute("hidden")).toBe(false);
    }
  });

  it("selects on click", async () => {
    render(<HowItWorks />);
    await userEvent.setup().click(screen.getByRole("tab", { name: "Paste the prompt" }));
    expect(screen.getByRole("tab", { name: "Paste the prompt" }).getAttribute("aria-selected")).toBe("true");
    expect(tabs()[0].getAttribute("aria-selected")).toBe("false");
  });

  it("moves focus and selection with ArrowDown / ArrowUp, wrapping", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "ArrowDown");
    expect(document.activeElement).toBe(t[1]);
    expect(t[1].getAttribute("aria-selected")).toBe("true");
    key(t[1], "ArrowUp");
    expect(document.activeElement).toBe(t[0]);
    key(t[0], "ArrowUp");
    expect(document.activeElement).toBe(t[3]);
    expect(t[3].getAttribute("aria-selected")).toBe("true");
    key(t[3], "ArrowDown");
    expect(document.activeElement).toBe(t[0]);
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("also supports ArrowRight / ArrowLeft", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "ArrowRight");
    expect(document.activeElement).toBe(t[1]);
    key(t[1], "ArrowLeft");
    expect(document.activeElement).toBe(t[0]);
    key(t[0], "ArrowLeft");
    expect(document.activeElement).toBe(t[3]);
  });

  it("jumps with Home and End", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "End");
    expect(document.activeElement).toBe(t[3]);
    expect(t[3].getAttribute("aria-selected")).toBe("true");
    key(t[3], "Home");
    expect(document.activeElement).toBe(t[0]);
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("ignores other keys", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "a");
    key(t[0], "Tab");
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("describes each tab with its body text", () => {
    render(<HowItWorks />);
    tabs().forEach((tab) => {
      const body = document.getElementById(tab.getAttribute("aria-describedby") as string);
      expect(body?.textContent?.length).toBeGreaterThan(10);
    });
    expect(document.getElementById(tabs()[0].getAttribute("aria-describedby") as string)?.textContent).toContain(
      "project structure",
    );
  });

  it("gives every panel an sr-only text alternative and an aria-hidden visual without focusables", () => {
    render(<HowItWorks />);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(tabs()[i]);
      const panel = screen.getByRole("tabpanel");
      const alt = panel.querySelector(":scope > .sr-only");
      expect(alt?.textContent?.startsWith("Illustration:")).toBe(true);
      const visual = panel.querySelector(':scope > [aria-hidden="true"]') as HTMLElement;
      expect(visual).not.toBeNull();
      expect(visual.children.length).toBeGreaterThan(0);
      expect(visual.querySelectorAll("a, button, input, textarea, select, [tabindex]")).toHaveLength(0);
    }
  });

  it("does not advance by itself", () => {
    vi.useFakeTimers();
    render(<HowItWorks />);
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("HowItWorks section", () => {
  it("has the how-it-works id and is labelled by its heading", () => {
    const { container } = render(<HowItWorks />);
    const section = container.querySelector("section#how-it-works");
    expect(section).not.toBeNull();
    expect(screen.getByRole("region", { name: /Four steps from idea/ })).toBe(section);
  });

  it("links Start setup to #setup with the free / open source caption", () => {
    const { container } = render(<HowItWorks />);
    const link = within(container).getByRole("link", { name: "Start setup" });
    expect(link.getAttribute("href")).toBe("#setup");
    expect(screen.getByText("Free and open source. Runs entirely in your browser.")).toBeTruthy();
  });
});
