import { describe, expect, it } from "vitest";
import { PASTE_TARGET_STEPS, PASTE_TARGETS } from "./config";
import { splitInlineCode } from "./inline-code";

const rejoin = (text: string) =>
  splitInlineCode(text)
    .map((s) => (s.code ? `\`${s.text}\`` : s.text))
    .join("");

describe("splitInlineCode", () => {
  it("returns one plain segment for text without backticks", () => {
    expect(splitInlineCode("just text")).toEqual([{ text: "just text", code: false }]);
  });

  it("splits code spans out of a sentence", () => {
    expect(splitInlineCode("Save `START.md` and the `docs/` files")).toEqual([
      { text: "Save ", code: false },
      { text: "START.md", code: true },
      { text: " and the ", code: false },
      { text: "docs/", code: true },
      { text: " files", code: false },
    ]);
  });

  it("handles code at the start and end", () => {
    expect(splitInlineCode("`a` mid `b`")).toEqual([
      { text: "a", code: true },
      { text: " mid ", code: false },
      { text: "b", code: true },
    ]);
  });

  it("handles adjacent code spans", () => {
    expect(splitInlineCode("`a``b`")).toEqual([
      { text: "a", code: true },
      { text: "b", code: true },
    ]);
  });

  it("keeps an unmatched trailing backtick literal", () => {
    expect(splitInlineCode("a `b` c `d")).toEqual([
      { text: "a ", code: false },
      { text: "b", code: true },
      { text: " c `d", code: false },
    ]);
  });

  it("keeps a lone backtick as plain text", () => {
    expect(splitInlineCode("`")).toEqual([{ text: "`", code: false }]);
  });

  it("returns no segments for an empty string", () => {
    expect(splitInlineCode("")).toEqual([]);
  });

  it.each(["plain", "a `b` c", "`a` b `c`", "`a``b`"])("round-trips balanced input %j", (text) => {
    expect(rejoin(text)).toBe(text);
  });

  it.each(PASTE_TARGETS)("splits every %s step without leaving backticks in a segment", (target) => {
    for (const step of PASTE_TARGET_STEPS[target]) {
      const segments = splitInlineCode(step);
      expect(segments.some((s) => s.text.includes("`"))).toBe(false);
      expect(rejoin(step)).toBe(step);
    }
  });
});
