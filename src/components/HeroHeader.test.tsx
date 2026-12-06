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
    expect(h1s[0].textContent).toBe("A spec gate before your agent writes code.");
  });

  it("is a region labelled by the h1", () => {
    render(<Hero />);
    expect(screen.getByRole("region", { name: "A spec gate before your agent writes code." })).toBeTruthy();
  });

  it("has the lede right after the h1, naming the prompt file and both statuses", () => {
    const { container } = render(<Hero />);
    const lede = container.querySelector("h1 + p");
    expect(lede).not.toBeNull();
    expect(lede?.textContent).toContain("GATEKEEPER_PROMPT.md");
    expect(lede?.textContent).toContain("READY");
    expect(lede?.textContent).toContain("NEEDS INPUT");
  });

  it("links Start setup to #setup", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: "Start setup" }).getAttribute("href")).toBe("#setup");
  });
});

describe("SiteHeader", () => {
  it("shows the open source strip text", () => {
    render(<SiteHeader />);
    expect(screen.getByText("Open source. Runs entirely in your browser.")).toBeTruthy();
  });

  it("has no star count next to the GitHub link", () => {
    render(<SiteHeader />);
    const link = screen.getByRole("link", { name: /^Star on GitHub/ });
    expect(link.textContent).toBe("Star on GitHub (opens in a new tab)");
    expect(link.textContent).not.toMatch(/\d/);
  });

  it("has no h1 (the hero owns it)", () => {
    render(<SiteHeader />);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });

  it("has a Main navigation inside the banner with the three section links", () => {
    render(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(screen.getByRole("banner").contains(nav)).toBe(true);
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["How it works", "Start setup", "Contact"]);
    expect(within(nav).getByRole("link", { name: "How it works" }).getAttribute("href")).toBe("/#how-it-works");
    expect(within(nav).getByRole("link", { name: "Start setup" }).getAttribute("href")).toBe("/#setup");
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
    const toggle = screen.getByRole("button", { name: /^Switch (to (dark|light) )?theme$/ });
    expect(screen.getByRole("banner").contains(toggle)).toBe(true);
    expect(screen.getByRole("navigation", { name: "Main" }).contains(toggle)).toBe(false);
    const pill = screen.getByRole("link", { name: /^Star on GitHub/ });
    expect(toggle.compareDocumentPosition(pill) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
