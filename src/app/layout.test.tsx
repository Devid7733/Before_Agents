import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import RootLayout from "./layout";

// The layout renders <html>, so check its server markup as a string instead of mounting it.
const html = renderToStaticMarkup(RootLayout({ children: null } as Parameters<typeof RootLayout>[0]));

describe("RootLayout", () => {
  it("puts the theme init script in <head>, before <body>", () => {
    const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
    expect(head).toContain("<script>");
    expect(head).toContain(THEME_INIT_SCRIPT);
    expect(html.indexOf("</head>")).toBeLessThan(html.indexOf("<body"));
  });

  it("renders <html lang=en>", () => {
    expect(html).toMatch(/^<html[^>]* lang="en"/);
  });

  it("renders the header with the theme toggle (neutral label before hydration)", () => {
    expect(html).toContain('aria-label="Switch theme"');
  });
});
