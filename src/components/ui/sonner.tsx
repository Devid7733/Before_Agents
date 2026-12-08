"use client";

import * as React from "react";
import { useSyncExternalStore } from "react";
import { AlertCircle, Check, Lightbulb, Loader2Icon, X } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { resolveTheme, THEME_ATTRIBUTE, type Theme } from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches;
}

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

function Toaster({ position = "top-right", closeButton = true, ...props }: ToasterProps) {
  const theme = useSyncExternalStore<Theme>(subscribe, currentTheme, () => "light");

  return (
    <Sonner
      theme={theme}
      position={position}
      closeButton={closeButton}
      className="toaster group"
      icons={{
        success: (
          <span className="grid size-7 place-items-center rounded-full bg-emerald-500 text-white shadow-xs">
            <Check aria-hidden="true" className="size-4" strokeWidth={2.75} />
          </span>
        ),
        info: (
          <span className="grid size-7 place-items-center rounded-full bg-blue-500 text-white shadow-xs">
            <Lightbulb aria-hidden="true" className="size-4" strokeWidth={2.25} />
          </span>
        ),
        warning: (
          <span className="grid size-7 place-items-center rounded-full bg-amber-400 text-white shadow-xs">
            <AlertCircle aria-hidden="true" className="size-4" strokeWidth={2.5} />
          </span>
        ),
        error: (
          <span className="grid size-7 place-items-center rounded-full bg-rose-500 text-white shadow-xs">
            <X aria-hidden="true" className="size-4" strokeWidth={2.75} />
          </span>
        ),
        loading: (
          <span className="grid size-7 place-items-center rounded-full bg-blue-500 text-white shadow-xs">
            <Loader2Icon aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" strokeWidth={2.5} />
          </span>
        ),
      }}
      toastOptions={{
        classNames: {
          title: "text-sm font-semibold text-foreground",
          description: "text-[13px]/[18px] text-foreground/70",
        },
      }}
      style={
        {
          "--width": "min(420px, calc(100vw - 2rem))",
          "--normal-bg": "var(--background)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "var(--color-card-line)",
          "--border-radius": "0.875rem",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
