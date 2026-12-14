// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Hero } from "./Hero";
import { SiteHeader } from "./SiteHeader";

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, "matchMedia");
});

describe("Hero", () => {
  it("has exactly one h1 with the headline text", () => {
    render(<Hero />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe("Plan and lock your specs before your agent writes code.");
  });

  it("is a region labelled by the h1", () => {
    render(<Hero />);
    expect(
      screen.getByRole("region", { name: "Plan and lock your specs before your agent writes code." }),
    ).toBeTruthy();
  });

  it("has the lede right after the h1, explaining the prompt, interview, specs, and START.md", () => {
    const { container } = render(<Hero />);
    const lede = container.querySelector("h1 + p");
    expect(lede).not.toBeNull();
    expect(lede?.textContent).toContain("AI chat or coding agent");
    expect(lede?.textContent).toContain("project specs");
    expect(lede?.textContent).toContain("START.md");
  });

  it("links Start setup to #setup", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: "Start setup" }).getAttribute("href")).toBe("#setup");
  });
});

describe("SiteHeader", () => {
  it("has no open source strip above the nav", () => {
    render(<SiteHeader />);
    expect(screen.queryByText("Open source. Runs entirely in your browser.")).toBeNull();
  });

  it("has no star count next to the GitHub link, and shortens it visually on mobile", () => {
    render(<SiteHeader />);
    const link = screen.getByRole("link", { name: /^Star on GitHub/ });
    expect(link.textContent).toBe("Star on GitHub (opens in a new tab)");
    expect(link.textContent).not.toMatch(/\d/);
    const suffix = within(link).getByText(/on GitHub/);
    expect(suffix.className).toContain("sr-only");
    expect(suffix.className).toContain("sm:not-sr-only");
  });

  it("has no h1 (the hero owns it)", () => {
    render(<SiteHeader />);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });

  it("has a Main navigation inside the banner with the four section links", () => {
    render(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(screen.getByRole("banner").contains(nav)).toBe(true);
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["How it works", "Start setup", "FAQ", "Contact"]);
    expect(within(nav).getByRole("link", { name: "How it works" }).getAttribute("href")).toBe("/#how-it-works");
    expect(within(nav).getByRole("link", { name: "Start setup" }).getAttribute("href")).toBe("/#setup");
    expect(within(nav).getByRole("link", { name: "FAQ" }).getAttribute("href")).toBe("/#faq");
    expect(within(nav).getByRole("link", { name: "Contact" }).getAttribute("href")).toBe("/#contact");
    links.forEach((l) => expect(l.hasAttribute("target")).toBe(false));
  });

  it("keeps the GitHub pill outside the Main nav", () => {
    render(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).queryByRole("link", { name: /GitHub/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Star on GitHub/ })).toBeTruthy();
  });

  it("has the theme toggle in the banner, outside Main nav, before the GitHub pill", () => {
    render(<SiteHeader />);
    const toggle = screen.getByRole("switch", { name: /^Switch (to (dark|light) )?theme$/ });
    expect(screen.getByRole("banner").contains(toggle)).toBe(true);
    expect(screen.getByRole("navigation", { name: "Main" }).contains(toggle)).toBe(false);
    const pill = screen.getByRole("link", { name: /^Star on GitHub/ });
    expect(toggle.compareDocumentPosition(pill) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
