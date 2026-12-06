"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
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
