"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  oppositeTheme,
  parseTheme,
  resolveTheme,
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  themeToggleLabel,
  type Theme,
} from "@/lib/theme";
import { focusRingOnHero } from "./styles";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches;
}

function readStoredTheme(): Theme | null {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null; // storage blocked: the theme still works, it just isn't remembered
  }
}

/** The theme on screen: <html data-theme> when set, else the system preference. */
function currentTheme(): Theme {
  return resolveTheme(document.documentElement.getAttribute(THEME_ATTRIBUTE), systemPrefersDark());
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });
  const query = typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : null;
  query?.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    query?.removeEventListener("change", onChange);
  };
}

/** Sets the theme on <html> with transitions off for that frame, so the page doesn't animate. */
function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-switching");
  root.setAttribute(THEME_ATTRIBUTE, theme);
  window.getComputedStyle(root).getPropertyValue("color"); // flush styles before transitions return
  root.classList.remove("theme-switching");
}

/**
 * Light/dark switch for the navbar on the hero. Follows the system until clicked, then remembers the choice.
 * The server and the first client render show a neutral icon; the real state appears after hydration.
 */
export function ThemeToggle() {
  // null on the server and during hydration, so the markup matches; then the theme on screen.
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);

  // The head script set data-theme before paint; re-apply it if React reset <html> (dev remount).
  useLayoutEffect(() => {
    const stored = readStoredTheme();
    if (stored && document.documentElement.getAttribute(THEME_ATTRIBUTE) !== stored) applyTheme(stored);
  }, []);

  const toggle = () => {
    const next = oppositeTheme(currentTheme());
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // storage blocked: keep the switch for this page view only
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === null ? "Switch theme" : themeToggleLabel(theme)}
      className={`grid size-8.5 shrink-0 place-items-center rounded-full border border-hero-line/25 bg-hero-chip text-hero-fg transition-colors duration-150 hover:border-grad-a hover:bg-grad-a/10 active:bg-grad-a/15 motion-reduce:transition-none sm:size-9 ${focusRingOnHero}`}
    >
      {theme === null ? <ContrastIcon /> : theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

const svgProps = {
  "aria-hidden": true,
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Shown in dark: the action is "switch to light". */
function SunIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

/** Shown in light: the action is "switch to dark". */
function MoonIcon() {
  return (
    <svg {...svgProps}>
      <path d="M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a6.6 6.6 0 0 0 10.6 10.6z" />
    </svg>
  );
}

/** Neutral icon before the theme is known (server render and hydration). */
function ContrastIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none" />
    </svg>
  );
}
