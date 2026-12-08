// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { sitePath } from "@/lib/site-paths";
import { FOOTER_HOW_IT_WORKS_HREF, FOOTER_SETUP_HREF, LICENSE_HREF, SiteFooter } from "./SiteFooter";

afterEach(cleanup);

describe("SiteFooter landmarks", () => {
  it("is the contentinfo landmark with a Footer navigation", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Footer" })).toBeTruthy();
  });

  it("has the tagline and the copyright line", () => {
    const { container } = render(<SiteFooter />);
    expect(screen.getByText("Plan and lock your specs before your agent writes code.")).toBeTruthy();
    const copyright = [...container.querySelectorAll("p")].find((p) => p.textContent?.startsWith("© 2026 Before_Agents"));
    expect(copyright).toBeDefined();
  });

  it("marks the giant wordmark aria-hidden", () => {
    const { container } = render(<SiteFooter />);
    const hidden = [...container.querySelectorAll('[aria-hidden="true"]')].filter(
      (el) => el.textContent?.trim() === "Before_Agents",
    );
    expect(hidden.length).toBeGreaterThan(0);
  });

  it("hides every svg from assistive tech", () => {
    const { container } = render(<SiteFooter />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    svgs.forEach((svg) => expect(svg.closest('[aria-hidden="true"]')).not.toBeNull());
  });
});

describe("SiteFooter links", () => {
  it("links How it works to /#how-it-works", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "How it works" }).getAttribute("href")).toBe("/#how-it-works");
  });

  it("has two Start setup links to /#setup: the pill CTA and the Product column", () => {
    render(<SiteFooter />);
    const links = screen.getAllByRole("link", { name: "Start setup" });
    expect(links).toHaveLength(2);
    links.forEach((l) => expect(l.getAttribute("href")).toBe("/#setup"));
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(links.filter((l) => nav.contains(l))).toHaveLength(1);
    expect(within(nav).getByRole("link", { name: "Start setup" })).toBeTruthy();
  });

  it("opens GitHub in a new tab, safely", () => {
    render(<SiteFooter />);
    const link = screen.getByRole("link", { name: /^GitHub\s*\(opens in a new tab\)$/ });
    expect(link.getAttribute("href")).toBe("https://github.com/Devid7733/Before_Agents");
    expect(link.getAttribute("target")).toBe("_blank");
    const rel = link.getAttribute("rel") ?? "";
    expect(rel).toContain("noopener");
    expect(rel).toContain("noreferrer");
  });

  it("opens License and MIT License in the same tab", () => {
    render(<SiteFooter />);
    for (const name of ["License", "MIT License"]) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe("/LICENSE.txt");
      expect(link.hasAttribute("target")).toBe(false);
    }
  });

  it("builds its hrefs with sitePath", () => {
    expect(FOOTER_SETUP_HREF).toBe(sitePath("/#setup"));
    expect(FOOTER_HOW_IT_WORKS_HREF).toBe(sitePath("/#how-it-works"));
    expect(LICENSE_HREF).toBe(sitePath("/LICENSE.txt"));
  });

  it("picks up a base path through sitePath", () => {
    expect(sitePath("/#setup", "/repo")).toBe("/repo/#setup");
    expect(sitePath("/#how-it-works", "repo/")).toBe("/repo/#how-it-works");
    expect(sitePath("/LICENSE.txt", "/repo")).toBe("/repo/LICENSE.txt");
  });
});
