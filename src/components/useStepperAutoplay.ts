"use client";

import { useCallback, useEffect, useReducer, type FocusEvent, type PointerEvent, type RefObject } from "react";
import {
  autoplayReducer,
  initialAutoplayState,
  remainingMs,
  type AutoplayHold,
} from "@/lib/stepper-autoplay";
import { usePrefersReducedMotion } from "./useSceneClock";

/** The section counts as on screen while some of it is inside the middle 60% of the viewport. */
const ON_SCREEN_MARGIN = "-20% 0px";

interface AutoplayElements {
  /** The section: watched for being on screen; focus inside it holds autoplay. */
  section: RefObject<HTMLElement | null>;
  /** The Pause / Play button: focusing it does not hold autoplay, or Play could never start it. */
  control: RefObject<HTMLButtonElement | null>;
}

/**
 * Wires the pure autoplay reducer to the page: reduced motion, the section's visibility, the tab's
 * visibility, hover over the stepper and focus inside the section. One timeout at a time; every
 * timer, observer and listener is removed on unmount. It never moves focus or scrolls.
 */
export function useStepperAutoplay(count: number, { section: sectionRef, control: controlRef }: AutoplayElements) {
  const reduced = usePrefersReducedMotion();
  const [state, dispatch] = useReducer(autoplayReducer, count, (n: number) => initialAutoplayState(n));

  const hold = useCallback(
    (reason: AutoplayHold, on: boolean) => dispatch({ type: "hold", reason, on, now: Date.now() }),
    [],
  );

  useEffect(() => {
    hold("reduced-motion", reduced);
  }, [hold, reduced]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") {
      hold("offscreen", false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) hold("offscreen", !entry.isIntersecting);
      },
      { rootMargin: ON_SCREEN_MARGIN },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [hold, sectionRef]);

  useEffect(() => {
    const sync = () => hold("hidden", document.visibilityState === "hidden");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [hold]);

  const delay = state.since === null ? null : remainingMs(state);
  useEffect(() => {
    if (delay === null) return;
    const id = window.setTimeout(() => dispatch({ type: "tick", now: Date.now() }), delay);
    return () => window.clearTimeout(id);
  }, [state.since, delay]);

  const select = useCallback((index: number) => dispatch({ type: "select", index }), []);
  const toggle = useCallback(() => dispatch({ type: "toggle", now: Date.now() }), []);

  return {
    state,
    /** Autoplay is allowed at all (no reduced motion): show the Pause / Play button and the progress ring. */
    motion: !reduced,
    /** Autoplay is counting down right now. */
    running: state.since !== null,
    select,
    toggle,
    /** For the section: focus anywhere in it except the Pause / Play button holds autoplay. */
    onFocus: (event: FocusEvent<HTMLElement>) => hold("focus", !controlRef.current?.contains(event.target)),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      const to = event.relatedTarget;
      hold("focus", to instanceof Node && event.currentTarget.contains(to) && !controlRef.current?.contains(to));
    },
    /** For the tabs and the illustration: a mouse or pen over them holds autoplay; touch does not. */
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch") hold("hover", true);
    },
    onPointerLeave: () => hold("hover", false),
  };
}
