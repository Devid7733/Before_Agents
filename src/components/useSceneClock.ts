"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { nextSceneChange, SCENE_HOLD_S, type SceneTimeline } from "@/lib/scene-timeline";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

const canMatchMedia = () => typeof window !== "undefined" && typeof window.matchMedia === "function";

function subscribeReducedMotion(onChange: () => void) {
  if (!canMatchMedia()) return () => {};
  const query = window.matchMedia(REDUCE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * True when the user asks for reduced motion. Also true on the server and wherever matchMedia is
 * missing, so the still frame is the default and motion only starts once the browser allows it.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => !canMatchMedia() || window.matchMedia(REDUCE_QUERY).matches,
    () => true,
  );
}

/**
 * True while the target element is on screen and the browser tab is visible, so off-screen or
 * background animations don't waste CPU/battery. Defaults to true when IntersectionObserver is unavailable.
 */
export function useSceneActive(target: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const sync = () => setTabVisible(document.visibilityState !== "hidden");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [enabled]);

  useEffect(() => {
    const el = target.current;
    if (!enabled || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setOnScreen(entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, target]);

  return onScreen && tabVisible;
}

/**
 * Scene time in seconds. Starts at -SCENE_HOLD_S (the resting frame is held first), then steps
 * from one change to the next with a single timeout, wrapping to 0 at the end of the loop.
 * While `running` is false the time stands still and no timer is pending.
 */
export function useSceneClock(timeline: SceneTimeline, running: boolean): number {
  const [t, setT] = useState(-SCENE_HOLD_S);

  useEffect(() => {
    if (!running) return;
    const next = nextSceneChange(t, timeline);
    const id = window.setTimeout(
      () => setT(next >= timeline.cycle ? 0 : next),
      Math.max(0, (next - t) * 1000),
    );
    return () => window.clearTimeout(id);
  }, [t, running, timeline]);

  return t;
}
