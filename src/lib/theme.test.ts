import { describe, expect, it } from "vitest";
import {
  oppositeTheme,
  parseTheme,
  resolveTheme,
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
  themeToggleLabel,
} from "./theme";

describe("theme constants", () => {
  it("has the storage key, attribute and themes the CSS and script rely on", () => {
    expect(THEME_STORAGE_KEY).toBe("before-agents-theme");
    expect(THEME_ATTRIBUTE).toBe("data-theme");
    expect([...THEMES]).toEqual(["light", "dark"]);
  });
});

describe("parseTheme", () => {
  it.each(["light", "dark"])("accepts %s", (v) => expect(parseTheme(v)).toBe(v));
  it.each<unknown>(["", "Dark", "system", " dark", null, undefined, 1, {}, ["dark"], true])("rejects %j", (v) =>
    expect(parseTheme(v)).toBeNull(),
  );
});

describe("resolveTheme", () => {
  it("a valid stored theme wins over the system preference", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("falls back to the system preference for missing or invalid values", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(undefined, false)).toBe("light");
    expect(resolveTheme("bogus", true)).toBe("dark");
    expect(resolveTheme("Dark", false)).toBe("light");
  });
});

describe("oppositeTheme and themeToggleLabel", () => {
  it("flips the theme", () => {
    expect(oppositeTheme("light")).toBe("dark");
    expect(oppositeTheme("dark")).toBe("light");
  });
  it("names the action, not the state", () => {
    expect(themeToggleLabel("light")).toBe("Switch to dark theme");
    expect(themeToggleLabel("dark")).toBe("Switch to light theme");
  });
});
