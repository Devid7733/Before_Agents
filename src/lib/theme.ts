// Light/dark theme: the stored choice wins, otherwise the system preference.
// Pure helpers; the DOM and storage glue lives in src/components/ThemeToggle.tsx and the inline
// <head> script below (src/app/layout.tsx), which applies a stored choice before first paint.

export const THEME_STORAGE_KEY = "before-agents-theme";
/** The attribute on <html> that globals.css keys the tokens (and Tailwind's `dark:`) on. */
export const THEME_ATTRIBUTE = "data-theme";

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** A stored or attribute value as a theme, or null when it is missing or not a known theme. */
export function parseTheme(value: unknown): Theme | null {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value) ? (value as Theme) : null;
}

/** The theme to show: a valid stored choice, else the system preference. */
export function resolveTheme(stored: unknown, systemPrefersDark: boolean): Theme {
  return parseTheme(stored) ?? (systemPrefersDark ? "dark" : "light");
}

export function oppositeTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

/** Accessible name of the toggle: the action it performs. */
export function themeToggleLabel(current: Theme): string {
  return `Switch to ${oppositeTheme(current)} theme`;
}

/**
 * Runs in <head> before first paint: applies a valid stored theme to <html>. Without one, no
 * attribute is set and the CSS follows prefers-color-scheme. Storage errors are ignored.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t)}catch(e){}})()`;
