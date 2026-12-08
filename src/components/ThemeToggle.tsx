"use client";

import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Contrast, Moon, Sun } from "lucide-react";
import {
  oppositeTheme,
  parseTheme,
  resolveTheme,
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  themeToggleLabel,
  type Theme,
} from "@/lib/theme";
import { Switch } from "./ui/switch";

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
 * Light/dark switch for the navbar on the hero (shadcn Switch with sliding Sun/Moon thumb).
 * Follows the system until clicked, then remembers the choice. The server and first client
 * render show a neutral icon; the real state appears after hydration.
 */
export function ThemeToggle() {
  // null on the server and during hydration, so the markup matches; then the theme on screen.
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);
  // Avoid sliding the thumb across the track during initial hydration in dark mode; animate once toggled.
  const [animateThumb, setAnimateThumb] = useState(false);

  // The head script set data-theme before paint; re-apply it if React reset <html> (dev remount).
  useLayoutEffect(() => {
    const stored = readStoredTheme();
    if (stored && document.documentElement.getAttribute(THEME_ATTRIBUTE) !== stored) applyTheme(stored);
  }, []);

  const toggle = () => {
    setAnimateThumb(true);
    const next = oppositeTheme(currentTheme());
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // storage blocked: keep the switch for this page view only
    }
  };

  return (
    <Switch
      checked={theme === "dark"}
      onCheckedChange={toggle}
      aria-label={theme === null ? "Switch theme" : themeToggleLabel(theme)}
      className="h-8.5 w-15.5 border-hero-line/25 bg-hero-chip p-[3px] text-hero-fg hover:border-grad-a hover:bg-grad-a/10 focus-visible:outline-hero-ring data-[state=checked]:border-hero-line/25 data-[state=checked]:bg-hero-chip data-[state=checked]:hover:border-grad-a sm:h-9 sm:w-16"
      thumbClassName={`relative z-10 size-6.5 bg-hero-action text-on-hero-action data-[state=checked]:translate-x-7 data-[state=checked]:bg-hero-action data-[state=checked]:text-on-hero-action sm:size-7 ${animateThumb ? "transition-transform duration-200 ease-out" : "transition-none"}`}
      thumbChildren={
        theme === null ? (
          <Contrast aria-hidden="true" className="size-3.5" strokeWidth={2} />
        ) : theme === "dark" ? (
          <Moon aria-hidden="true" className="size-3.5" strokeWidth={2} />
        ) : (
          <Sun aria-hidden="true" className="size-3.5" strokeWidth={2} />
        )
      }
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-2 place-items-center px-[3px]">
        <Sun className="size-3.5 text-hero-lede/75" strokeWidth={2} />
        <Moon className="size-3.5 text-hero-lede/75" strokeWidth={2} />
      </span>
    </Switch>
  );
}
