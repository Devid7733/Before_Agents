// The two-step flow in browser history. Generate prompt pushes a "prompt" entry (after marking the
// current one "setup"), so the browser's Back returns to setup and Forward to the prompt. Entries we
// did not write (fragment links like "#contact", the router's own) carry no step and are ignored.
//
// Next.js's app router reloads the page when it traverses to a history entry whose state lacks its own
// marker, and its patched pushState only copies that marker from the *current* entry, which a fragment
// link leaves empty. So every entry we write carries the router's data too: the current state, falling
// back to the state the router wrote at load.

export type Step = "setup" | "prompt";

/** The key this app adds to history.state. */
export const STEP_HISTORY_KEY = "beforeAgentsStep";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The step a history entry was written for, or null for entries this app did not write. */
export function historyStep(state: unknown): Step | null {
  if (!isRecord(state)) return null;
  const step = state[STEP_HISTORY_KEY];
  return step === "setup" || step === "prompt" ? step : null;
}

/**
 * The state to write for `step`: every key of `routerState` (the state the router wrote at load), then
 * every key of `current` (history.state now), then the step. Neither input is changed.
 */
export function withHistoryStep(step: Step, current: unknown, routerState?: unknown): Record<string, unknown> {
  return {
    ...(isRecord(routerState) ? routerState : {}),
    ...(isRecord(current) ? current : {}),
    [STEP_HISTORY_KEY]: step,
  };
}
