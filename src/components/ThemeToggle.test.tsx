// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "@/lib/theme";
import { ThemeToggle } from "./ThemeToggle";

const root = document.documentElement;

function mockSystem(dark: boolean) {
  let matches = dark;
  const listeners = new Set<() => void>();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
    })),
  });
  return {
    setDark(next: boolean) {
      matches = next;
      act(() => {
        listeners.forEach((listener) => listener());
      });
    },
  };
}

afterEach(() => {
  cleanup();
  root.removeAttribute(THEME_ATTRIBUTE);
  root.removeAttribute("class");
  localStorage.clear();
  Reflect.deleteProperty(window, "matchMedia");
  vi.restoreAllMocks();
});

const switchControl = (name: string) => screen.findByRole("switch", { name });

async function click(name: string) {
  const control = await switchControl(name);
  await act(async () => {
    fireEvent.click(control);
  });
}

describe("ThemeToggle", () => {
  it("is a switch named for the action; light system -> 'Switch to dark theme'", async () => {
    render(<ThemeToggle />);
    const control = await switchControl("Switch to dark theme");
    expect(control.getAttribute("aria-checked")).toBe("false");
  });

  it("with a dark system theme starts checked as 'Switch to light theme'", async () => {
    mockSystem(true);
    render(<ThemeToggle />);
    const control = await switchControl("Switch to light theme");
    expect(control.getAttribute("aria-checked")).toBe("true");
  });

  it("follows system preference changes automatically until the user changes it", async () => {
    const sys = mockSystem(false);
    render(<ThemeToggle />);
    const control = await switchControl("Switch to dark theme");
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBeNull();

    sys.setDark(true);
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect(control.getAttribute("aria-label")).toBe("Switch to light theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBeNull();

    await click("Switch to light theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("light");
    sys.setDark(false);
    sys.setDark(true);
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.getAttribute("aria-label")).toBe("Switch to dark theme");
  });

  it("hides all decorative icons from assistive tech", async () => {
    render(<ThemeToggle />);
    const control = await switchControl("Switch to dark theme");
    const svgs = control.querySelectorAll("svg");
    expect(svgs).toHaveLength(3);
    svgs.forEach((svg) => {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    });
  });

  it("toggles light -> dark -> light, stores the choice and updates the label and state", async () => {
    mockSystem(false);
    render(<ThemeToggle />);
    await click("Switch to dark theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    await waitFor(() => {
      const control = screen.getByRole("switch");
      expect(control.getAttribute("aria-label")).toBe("Switch to light theme");
      expect(control.getAttribute("aria-checked")).toBe("true");
    });

    await click("Switch to light theme");
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    await waitFor(() => {
      const control = screen.getByRole("switch");
      expect(control.getAttribute("aria-label")).toBe("Switch to dark theme");
      expect(control.getAttribute("aria-checked")).toBe("false");
    });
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
    expect(await switchControl("Switch to light theme")).toBeTruthy();
  });

  it("ignores an invalid stored theme", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "bogus");
    render(<ThemeToggle />);
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBeNull();
    expect(await switchControl("Switch to dark theme")).toBeTruthy();
  });

  it("follows an existing data-theme on <html> over the system preference", async () => {
    mockSystem(true);
    root.setAttribute(THEME_ATTRIBUTE, "light");
    render(<ThemeToggle />);
    expect(await switchControl("Switch to dark theme")).toBeTruthy();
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
    await waitFor(() => expect(screen.getByRole("switch").getAttribute("aria-label")).toBe("Switch to light theme"));
  });

  it("does not leave the theme-switching class on <html>", async () => {
    render(<ThemeToggle />);
    await click("Switch to dark theme");
    expect(root.classList.contains("theme-switching")).toBe(false);
  });
});
