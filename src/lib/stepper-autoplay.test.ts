import { describe, expect, it } from "vitest";
import {
  AUTOPLAY_STEP_MS,
  autoplayReducer,
  initialAutoplayState,
  isAutoplayRunning,
  nextStep,
  previousStep,
  remainingMs,
  stepForKey,
  type AutoplayAction,
  type AutoplayState,
} from "./stepper-autoplay";

const run = (state: AutoplayState, ...actions: AutoplayAction[]) => actions.reduce(autoplayReducer, state);
const hold = (reason: "reduced-motion" | "hover" | "focus" | "offscreen" | "hidden", on: boolean, now: number) =>
  ({ type: "hold", reason, on, now }) as const;

/** Playing and running since `at` (both default holds released). */
const running = (at = 0, count = 4) =>
  run(initialAutoplayState(count), hold("reduced-motion", false, at), hold("offscreen", false, at));

describe("constants", () => {
  it("advances every 5 seconds", () => {
    expect(AUTOPLAY_STEP_MS).toBe(5000);
  });
});

describe("initialAutoplayState", () => {
  it("starts on step 0, playing, with reduced-motion and offscreen holds on, and not running", () => {
    const s = initialAutoplayState(4);
    expect(s).toEqual({
      count: 4,
      active: 0,
      playing: true,
      holds: { "reduced-motion": true, hover: false, focus: false, offscreen: true, hidden: false },
      elapsed: 0,
      since: null,
      epoch: 0,
    });
    expect(isAutoplayRunning(s)).toBe(false);
  });

  it("accepts custom holds, merged over all-false", () => {
    const s = initialAutoplayState(3, { hover: true });
    expect(s.holds).toEqual({ "reduced-motion": false, hover: true, focus: false, offscreen: false, hidden: false });
    expect(s.count).toBe(3);
  });

  it("with no holds is running only after the first action settles it", () => {
    const s = initialAutoplayState(4, {});
    expect(isAutoplayRunning(s)).toBe(true);
    // since is still null until an action settles it; a tick is ignored.
    expect(autoplayReducer(s, { type: "tick", now: 10 })).toBe(s);
  });
});

describe("helpers", () => {
  it("nextStep wraps from the last to the first", () => {
    expect(nextStep(0, 4)).toBe(1);
    expect(nextStep(2, 4)).toBe(3);
    expect(nextStep(3, 4)).toBe(0);
  });

  it("previousStep wraps from the first to the last", () => {
    expect(previousStep(3, 4)).toBe(2);
    expect(previousStep(1, 4)).toBe(0);
    expect(previousStep(0, 4)).toBe(3);
  });

  it("stepForKey maps the arrows (wrapping), Home and End; other keys give null", () => {
    expect(stepForKey("ArrowDown", 1, 4)).toBe(2);
    expect(stepForKey("ArrowRight", 3, 4)).toBe(0);
    expect(stepForKey("ArrowUp", 1, 4)).toBe(0);
    expect(stepForKey("ArrowLeft", 0, 4)).toBe(3);
    expect(stepForKey("Home", 2, 4)).toBe(0);
    expect(stepForKey("End", 1, 4)).toBe(3);
    for (const k of ["a", "Tab", "Enter", " ", "PageDown", ""]) expect(stepForKey(k, 1, 4)).toBeNull();
  });

  it("isAutoplayRunning needs playing and no hold at all", () => {
    const base = initialAutoplayState(4, {});
    expect(isAutoplayRunning(base)).toBe(true);
    expect(isAutoplayRunning({ ...base, playing: false })).toBe(false);
    for (const reason of ["reduced-motion", "hover", "focus", "offscreen", "hidden"] as const) {
      expect(isAutoplayRunning({ ...base, holds: { ...base.holds, [reason]: true } })).toBe(false);
    }
  });

  it("remainingMs is the step time minus elapsed, never below 0", () => {
    const base = initialAutoplayState(4);
    expect(remainingMs(base)).toBe(5000);
    expect(remainingMs({ ...base, elapsed: 1200 })).toBe(3800);
    expect(remainingMs({ ...base, elapsed: 5000 })).toBe(0);
    expect(remainingMs({ ...base, elapsed: 9000 })).toBe(0);
  });
});

describe("reducer: hold", () => {
  it("starts running (since = now) once the last hold is released", () => {
    const afterMotion = autoplayReducer(initialAutoplayState(4), hold("reduced-motion", false, 50));
    expect(afterMotion.since).toBeNull();
    const s = autoplayReducer(afterMotion, hold("offscreen", false, 100));
    expect(s.since).toBe(100);
    expect(s.elapsed).toBe(0);
    expect(isAutoplayRunning(s)).toBe(true);
  });

  it("returns the same object for a hold that is already in that state", () => {
    const s = running(0);
    expect(autoplayReducer(s, hold("hover", false, 10))).toBe(s);
    expect(autoplayReducer(s, hold("reduced-motion", false, 10))).toBe(s);
    const held = autoplayReducer(s, hold("hover", true, 10));
    expect(autoplayReducer(held, hold("hover", true, 20))).toBe(held);
  });

  it("adds the run time to elapsed when a hold stops the run", () => {
    const s = autoplayReducer(running(1000), hold("hover", true, 2200));
    expect(s.since).toBeNull();
    expect(s.elapsed).toBe(1200);
    expect(remainingMs(s)).toBe(3800);
  });

  it("resumes from the remaining time and accumulates across several holds", () => {
    let s = running(0);
    s = run(s, hold("hover", true, 1000)); // 1000 spent
    s = run(s, hold("hover", false, 4000)); // resume at 4000
    expect(s.since).toBe(4000);
    expect(s.elapsed).toBe(1000);
    expect(remainingMs(s)).toBe(4000);
    s = run(s, hold("focus", true, 6500)); // 2500 more
    expect(s.elapsed).toBe(3500);
    expect(remainingMs(s)).toBe(1500);
  });

  it("stays stopped while another hold is still on", () => {
    let s = running(0);
    s = run(s, hold("hover", true, 1000), hold("focus", true, 1500));
    expect(s.elapsed).toBe(1000); // the second hold did not add time: nothing was running
    s = run(s, hold("hover", false, 3000));
    expect(s.since).toBeNull();
    s = run(s, hold("focus", false, 4000));
    expect(s.since).toBe(4000);
    expect(s.elapsed).toBe(1000);
  });

  it("does not run while the user has paused, even when holds clear", () => {
    let s = running(0);
    s = run(s, { type: "toggle", now: 500 }, hold("hover", true, 600), hold("hover", false, 700));
    expect(s.playing).toBe(false);
    expect(s.since).toBeNull();
    expect(s.elapsed).toBe(500);
  });

  it("never lets a clock that went backwards give negative elapsed", () => {
    const s = autoplayReducer(running(1000), hold("hover", true, 400));
    expect(s.elapsed).toBe(0);
  });
});

describe("reducer: tick", () => {
  it("moves to the next step, resets elapsed, bumps the epoch and keeps running", () => {
    const s = autoplayReducer(running(0), { type: "tick", now: 5000 });
    expect(s.active).toBe(1);
    expect(s.elapsed).toBe(0);
    expect(s.since).toBe(5000);
    expect(s.epoch).toBe(1);
    expect(s.playing).toBe(true);
    expect(isAutoplayRunning(s)).toBe(true);
  });

  it("starts the next step from zero even after a held first step", () => {
    let s = run(running(0), hold("hover", true, 2000), hold("hover", false, 3000));
    expect(remainingMs(s)).toBe(3000);
    s = autoplayReducer(s, { type: "tick", now: 6000 });
    expect(s.elapsed).toBe(0);
    expect(remainingMs(s)).toBe(5000);
  });

  it("wraps from the last step to the first", () => {
    let s = running(0);
    const seen = [s.active];
    for (let i = 1; i <= 4; i++) {
      s = autoplayReducer(s, { type: "tick", now: i * 5000 });
      seen.push(s.active);
    }
    expect(seen).toEqual([0, 1, 2, 3, 0]);
    expect(s.epoch).toBe(4);
  });

  it("is ignored (same object) when autoplay is not running", () => {
    const initial = initialAutoplayState(4);
    expect(autoplayReducer(initial, { type: "tick", now: 1 })).toBe(initial);
    const held = autoplayReducer(running(0), hold("hidden", true, 100));
    expect(autoplayReducer(held, { type: "tick", now: 5000 })).toBe(held);
    const paused = autoplayReducer(running(0), { type: "toggle", now: 100 });
    expect(autoplayReducer(paused, { type: "tick", now: 5000 })).toBe(paused);
  });
});

describe("reducer: select", () => {
  it("selects the step, stops autoplay and restarts the step's time", () => {
    const s = autoplayReducer(running(0), { type: "select", index: 2 });
    expect(s.active).toBe(2);
    expect(s.playing).toBe(false);
    expect(s.elapsed).toBe(0);
    expect(s.since).toBeNull();
    expect(s.epoch).toBe(1);
  });

  it("also resets the time that was banked by an earlier hold", () => {
    const held = autoplayReducer(running(0), hold("hover", true, 3000));
    expect(held.elapsed).toBe(3000);
    expect(autoplayReducer(held, { type: "select", index: 1 }).elapsed).toBe(0);
  });

  it("stays stopped when holds clear afterwards; only toggle (Play) resumes", () => {
    let s = run(running(0), { type: "select", index: 1 }, hold("hover", true, 10), hold("hover", false, 20));
    expect(s.since).toBeNull();
    s = autoplayReducer(s, { type: "toggle", now: 100 });
    expect(s.playing).toBe(true);
    expect(s.since).toBe(100);
    expect(s.elapsed).toBe(0);
    expect(s.active).toBe(1);
  });
});

describe("reducer: toggle", () => {
  it("pausing banks the run time", () => {
    const s = autoplayReducer(running(1000), { type: "toggle", now: 3000 });
    expect(s.playing).toBe(false);
    expect(s.since).toBeNull();
    expect(s.elapsed).toBe(2000);
    expect(s.epoch).toBe(0);
  });

  it("resuming after a button pause keeps the elapsed time", () => {
    const paused = autoplayReducer(running(1000), { type: "toggle", now: 3000 });
    const s = autoplayReducer(paused, { type: "toggle", now: 9000 });
    expect(s.playing).toBe(true);
    expect(s.since).toBe(9000);
    expect(s.elapsed).toBe(2000);
    expect(remainingMs(s)).toBe(3000);
  });

  it("resuming while a hold is on does not start running", () => {
    let s = run(running(0), { type: "toggle", now: 100 }, hold("hover", true, 200));
    s = autoplayReducer(s, { type: "toggle", now: 300 });
    expect(s.playing).toBe(true);
    expect(s.since).toBeNull();
    s = autoplayReducer(s, hold("hover", false, 400));
    expect(s.since).toBe(400);
    expect(s.elapsed).toBe(100);
  });

  it("pausing while held banks nothing extra", () => {
    const held = autoplayReducer(running(0), hold("hover", true, 700));
    const s = autoplayReducer(held, { type: "toggle", now: 900 });
    expect(s.elapsed).toBe(700);
    expect(s.since).toBeNull();
  });
});
