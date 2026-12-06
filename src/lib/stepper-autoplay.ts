// Autoplay for the "How it works" stepper: the selected step moves on every AUTOPLAY_STEP_MS and
// wraps from the last step to the first. Pure: the component reports what happened (with the time
// it happened) and, while isAutoplayRunning() holds, arms one timeout for remainingMs().

/** How long each step stays selected before autoplay moves on. */
export const AUTOPLAY_STEP_MS = 5000;

/**
 * Why autoplay is on hold right now, apart from the user's own choice: reduced motion is asked for,
 * the pointer is over the stepper, focus is inside the section, the section is off screen, or the
 * browser tab is hidden. Each hold ends on its own (for example when the pointer leaves).
 */
export type AutoplayHold = "reduced-motion" | "hover" | "focus" | "offscreen" | "hidden";

export interface AutoplayState {
  /** Number of steps. */
  count: number;
  /** The selected step. */
  active: number;
  /**
   * The user's choice: true until they press Pause, pick a step or move with the keys (they have
   * taken control). Only Play turns it back on.
   */
  playing: boolean;
  holds: Readonly<Record<AutoplayHold, boolean>>;
  /** Time already spent on the active step in earlier runs (ms). */
  elapsed: number;
  /** When the current run started (a ms timestamp), or null while autoplay is not running. */
  since: number | null;
  /** Bumped each time the active step's time restarts from zero, so its progress restarts too. */
  epoch: number;
}

export type AutoplayAction =
  /** The timeout armed for remainingMs() fired. */
  | { type: "tick"; now: number }
  /** The user picked a step (click or keys): select it and stop autoplay. */
  | { type: "select"; index: number }
  /** The Pause / Play button. */
  | { type: "toggle"; now: number }
  | { type: "hold"; reason: AutoplayHold; on: boolean; now: number };

const NO_HOLDS: Readonly<Record<AutoplayHold, boolean>> = {
  "reduced-motion": false,
  hover: false,
  focus: false,
  offscreen: false,
  hidden: false,
};

/**
 * Starts on the first step, playing. Holds the component cannot know before it mounts default to on
 * (reduced motion, off screen), so nothing runs until the browser says it may.
 */
export function initialAutoplayState(
  count: number,
  holds: Partial<Record<AutoplayHold, boolean>> = { "reduced-motion": true, offscreen: true },
): AutoplayState {
  return { count, active: 0, playing: true, holds: { ...NO_HOLDS, ...holds }, elapsed: 0, since: null, epoch: 0 };
}

/** The step after `index`, wrapping from the last to the first. */
export function nextStep(index: number, count: number): number {
  return index >= count - 1 ? 0 : index + 1;
}

/** The step before `index`, wrapping from the first to the last. */
export function previousStep(index: number, count: number): number {
  return index <= 0 ? count - 1 : index - 1;
}

/**
 * The step a key moves to in the vertical tablist (the arrows wrap; Home and End jump), or null for
 * any other key.
 */
export function stepForKey(key: string, index: number, count: number): number | null {
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return nextStep(index, count);
    case "ArrowUp":
    case "ArrowLeft":
      return previousStep(index, count);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

/** True when the user wants autoplay and nothing holds it. */
export function isAutoplayRunning(state: AutoplayState): boolean {
  return state.playing && !Object.values(state.holds).some(Boolean);
}

/** Time left on the active step, counting only the runs that have ended. */
export function remainingMs(state: AutoplayState): number {
  return Math.max(0, AUTOPLAY_STEP_MS - state.elapsed);
}

/** Keeps `since` and `elapsed` true to whether `next` runs: a run that ends adds its time to `elapsed`. */
function settle(next: AutoplayState, now: number): AutoplayState {
  const run = isAutoplayRunning(next);
  if (run && next.since === null) return { ...next, since: now };
  if (!run && next.since !== null) return { ...next, elapsed: next.elapsed + Math.max(0, now - next.since), since: null };
  return next;
}

export function autoplayReducer(state: AutoplayState, action: AutoplayAction): AutoplayState {
  switch (action.type) {
    case "tick":
      // A late timeout after autoplay stopped changes nothing.
      if (state.since === null) return state;
      return {
        ...state,
        active: nextStep(state.active, state.count),
        elapsed: 0,
        since: action.now,
        epoch: state.epoch + 1,
      };
    case "select":
      return { ...state, active: action.index, playing: false, elapsed: 0, since: null, epoch: state.epoch + 1 };
    case "toggle":
      return settle({ ...state, playing: !state.playing }, action.now);
    case "hold":
      if (state.holds[action.reason] === action.on) return state;
      return settle({ ...state, holds: { ...state.holds, [action.reason]: action.on } }, action.now);
  }
}
