// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "@/lib/theme";
import { ThemeToggle } from "./ThemeToggle";

const root = document.documentElement;

function mockSystem(dark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: dark, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
}

afterEach(() => {
  cleanup();
  root.removeAttribute(THEME_ATTRIBUTE);
  root.removeAttribute("class");
  localStorage.clear();
  Reflect.deleteProperty(window, "matchMedia");
  vi.restoreAllMocks();
});

const button = (name: string) => screen.findByRole("button", { name });

async function click(name: string) {
  const b = await button(name);
  await act(async () => {
    fireEvent.click(b);
  });
}

describe("ThemeToggle", () => {
  it("is a button named for the action; light system -> 'Switch to dark theme'", async () => {
    render(<ThemeToggle />);
    expect(await button("Switch to dark theme")).toBeTruthy();
  });

  it("with a dark system theme starts as 'Switch to light theme'", async () => {
    mockSystem(true);
    render(<ThemeToggle />);
    expect(await button("Switch to light theme")).toBeTruthy();
  });

  it("hides its icon from assistive tech", async () => {
    render(<ThemeToggle />);
    const b = await button("Switch to dark theme");
    const svgs = b.querySelectorAll("svg");
    expect(svgs).toHaveLength(1);
    expect(svgs[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("toggles light -> dark -> light, stores the choice and updates the label", async () => {
    mockSystem(false);
    render(<ThemeToggle />);
    await click("Switch to dark theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    await waitFor(() => expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Switch to light theme"));

    await click("Switch to light theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    await waitFor(() => expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Switch to dark theme"));
  });

  it("from a dark system, one click goes to light", async () => {
    mockSystem(true);
    render(<ThemeToggle />);
    await click("Switch to light theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("applies a stored theme on mount", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeToggle />);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(await button("Switch to light theme")).toBeTruthy();
  });

  it("ignores an invalid stored theme", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "bogus");
    render(<ThemeToggle />);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBeNull();
    expect(await button("Switch to dark theme")).toBeTruthy();
  });

  it("follows an existing data-theme on <html> over the system preference", async () => {
    mockSystem(true);
    root.setAttribute(THEME_ATTRIBUTE, "light");
    render(<ThemeToggle />);
    expect(await button("Switch to dark theme")).toBeTruthy();
  });

  it("still toggles, without crashing or storing, when storage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<ThemeToggle />);
    await click("Switch to dark theme");
    expect(setItem).toHaveBeenCalled();
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    vi.restoreAllMocks();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    await waitFor(() => expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Switch to light theme"));
  });

  it("does not leave the theme-switching class on <html>", async () => {
    render(<ThemeToggle />);
    await click("Switch to dark theme");
    expect(root.classList.contains("theme-switching")).toBe(false);
  });
});
