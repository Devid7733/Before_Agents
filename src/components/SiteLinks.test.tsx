// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SiteFooter } from "./SiteFooter";
import { GITHUB_URL, SiteHeader } from "./SiteHeader";

afterEach(cleanup);

// \s* because dom-accessibility-api drops the leading space of the sr-only span; browsers keep it.
function expectExternal(link: HTMLElement) {
  expect(link.getAttribute("href")).toBe("https://github.com/Devid7733/Before_Agents");
  expect(link.getAttribute("target")).toBe("_blank");
  const rel = link.getAttribute("rel") ?? "";
  expect(rel).toContain("noopener");
  expect(rel).toContain("noreferrer");
}

describe("SiteHeader", () => {
  it("exports the GitHub URL", () => {
    expect(GITHUB_URL).toBe("https://github.com/Devid7733/Before_Agents");
  });

  it("has a safe new-tab GitHub link announced as such", () => {
    render(<SiteHeader />);
    expectExternal(screen.getByRole("link", { name: /^Star on GitHub\s*\(opens in a new tab\)$/ }));
  });

  it("hides every decorative svg from assistive tech", () => {
    const { container } = render(<SiteHeader />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    svgs.forEach((svg) => expect(svg.getAttribute("aria-hidden")).toBe("true"));
  });
});

describe("SiteFooter", () => {
  it("has a safe new-tab GitHub link announced as such", () => {
    render(<SiteFooter />);
    expectExternal(screen.getByRole("link", { name: /^GitHub\s*\(opens in a new tab\)$/ }));
  });
});

describe("brand mark", () => {
  it.each([
    ["header", () => render(<SiteHeader />)],
    ["footer", () => render(<SiteFooter />)],
  ])("%s brand reads Before_Agents with one decorative svg and no B_ tile", (_where, draw) => {
    const { container } = draw();
    const brand = [...container.querySelectorAll("p")].find((p) => p.textContent === "Before_Agents");
    expect(brand).toBeDefined();
    const svgs = brand!.querySelectorAll("svg");
    expect(svgs).toHaveLength(1);
    expect(svgs[0].getAttribute("aria-hidden")).toBe("true");
    expect(svgs[0].querySelector("title")).toBeNull();
    expect(svgs[0].textContent).toBe("");
    expect(container.textContent).not.toContain("B_");
  });
});
