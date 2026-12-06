// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_ATTRIBUTE, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

const run = () => new Function(THEME_INIT_SCRIPT)();
const attr = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("THEME_INIT_SCRIPT", () => {
  it("is a string", () => {
    expect(typeof THEME_INIT_SCRIPT).toBe("string");
  });

  it.each(["dark", "light"])("applies a stored %s theme to <html>", (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    run();
    expect(attr()).toBe(theme);
  });

  it.each(["bogus", "Dark", ""])("sets nothing for a stored %j", (value) => {
    localStorage.setItem(THEME_STORAGE_KEY, value);
    run();
    expect(attr()).toBeNull();
  });

  it("sets nothing when nothing is stored", () => {
    run();
    expect(attr()).toBeNull();
  });

  it("does not throw and sets nothing when localStorage.getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(run).not.toThrow();
    expect(attr()).toBeNull();
  });
});
