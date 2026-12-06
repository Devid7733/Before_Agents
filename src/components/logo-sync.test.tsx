// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BrandMark } from "./SiteHeader";

afterEach(cleanup);

const root = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

const SHAPE_ATTRS = ["x", "y", "width", "height", "rx", "d"] as const;
type Shape = { tag: string } & Partial<Record<(typeof SHAPE_ATTRS)[number], string>>;

function shapesOf(svgSource: string): Shape[] {
  const doc = new DOMParser().parseFromString(svgSource, "image/svg+xml");
  return shapesFrom(doc.documentElement);
}

function shapesFrom(svg: Element): Shape[] {
  return [...svg.querySelectorAll("rect, path")].map((el) => {
    const shape: Shape = { tag: el.tagName.toLowerCase() };
    for (const attr of SHAPE_ATTRS) {
      const value = el.getAttribute(attr);
      if (value !== null) shape[attr] = value;
    }
    return shape;
  });
}

const EXPECTED: Shape[] = [
  { tag: "rect", x: "0", y: "88", width: "418", height: "24" },
  { tag: "path", d: "M41 88V63Q41 47 57 47H140L105 88Z" },
  { tag: "path", d: "M377 88V63Q377 47 361 47H278L313 88Z" },
  { tag: "path", d: "M209 0L272 74H243L209 34L175 74H146Z" },
  { tag: "rect", x: "41", y: "130", width: "98", height: "225", rx: "18" },
  { tag: "rect", x: "279", y: "130", width: "98", height: "225", rx: "18" },
  { tag: "rect", x: "196", y: "130", width: "26", height: "225", rx: "5" },
];

describe("logo geometry stays in sync", () => {
  const files = ["public/logo.svg", "public/logo-dark.svg", "src/app/icon.svg"];

  it.each(files)("%s holds the canonical shapes in order", (file) => {
    expect(shapesOf(read(file))).toEqual(EXPECTED);
  });

  it("the rendered BrandMark holds the same shapes", () => {
    const { container } = render(<BrandMark />);
    expect(shapesFrom(container.querySelector("svg") as SVGElement)).toEqual(EXPECTED);
  });

  it.each([...files])("%s has no evenodd fill rule", (file) => {
    expect(read(file).toLowerCase()).not.toContain("evenodd");
  });

  it("BrandMark is a currentColor, decorative svg using the brand-mark colour", () => {
    const svg = render(<BrandMark />).container.querySelector("svg");
    expect(svg?.getAttribute("fill")).toBe("currentColor");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("class")?.split(/\s+/)).toContain("text-brand-mark");
  });
});

describe("logo colours", () => {
  it("logo.svg is the light blue", () => {
    expect(read("public/logo.svg")).toContain('fill="#2B63CF"');
    expect(read("public/logo.svg")).not.toMatch(/#6EA8FE/i);
  });

  it("logo-dark.svg is the dark-mode blue", () => {
    expect(read("public/logo-dark.svg")).toContain('fill="#6EA8FE"');
    expect(read("public/logo-dark.svg")).not.toMatch(/#2B63CF/i);
  });

  it("icon.svg uses both blues and switches on prefers-color-scheme", () => {
    const icon = read("src/app/icon.svg").toLowerCase();
    expect(icon).toContain("#2b63cf");
    expect(icon).toContain("#6ea8fe");
    expect(icon).toContain("prefers-color-scheme");
  });
});
