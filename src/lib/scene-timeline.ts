// Timeline of the hero's editor scene: the user types the START.md prompt into the agent panel,
// sends it, and the agent starts reading files. Pure: the component asks for the frame at time `t`
// (seconds into the loop) and for the next time anything changes, so it only re-renders on changes.

/** Seconds the resting frame is held before the first loop starts. */
export const SCENE_HOLD_S = 2.5;

export type SendState = "disabled" | "ready" | "hover" | "pressed";
export type PointerState = "off" | "start" | "send" | "away";
export type LineHighlight = "none" | "prompt" | "step";

export interface SceneFrame {
  /** Characters of the prompt typed into the input so far. */
  typed: number;
  inputFocused: boolean;
  /** The prompt has left the input and sits in the conversation. */
  sent: boolean;
  send: SendState;
  pointer: PointerState;
  /** The agent's first reply line is shown. */
  reply: boolean;
  /** Number of tool rows ("Read <file>") shown. */
  tools: number;
  /** Index of the tool row still running (its file is highlighted in the explorer), or -1. */
  running: number;
  /** The "working" dots after the last tool row. */
  working: boolean;
  /** The conversation is fading out before the loop restarts. */
  fading: boolean;
  /** Which editor lines are highlighted: the prompt line while typing, the first step once the agent replies. */
  highlight: LineHighlight;
}

export interface SceneTimeline {
  /** Seconds from loop start at which each prompt character appears. */
  charTimes: number[];
  focusAt: number;
  pointerStartAt: number;
  pointerSendAt: number;
  hoverAt: number;
  pressAt: number;
  sentAt: number;
  pointerAwayAt: number;
  replyAt: number;
  /** Start time of each tool row. */
  toolAt: number[];
  /** All tools done; the working dots appear. */
  doneAt: number;
  fadeAt: number;
  /** Loop length; time wraps to 0 here. */
  cycle: number;
}

const TYPE_AT = 0.9;

/** Steady keys with a little jitter, a longer beat after spaces and a pause after a full stop. */
function keyDelay(ch: string, i: number): number {
  if (ch === ".") return 0.18;
  if (ch === " ") return 0.045;
  return 0.024 + ((i * 7) % 5) * 0.004;
}

export function buildSceneTimeline(prompt: string, toolCount = 3): SceneTimeline {
  const charTimes: number[] = [];
  let acc = 0;
  for (let i = 0; i < prompt.length; i++) {
    charTimes.push(TYPE_AT + acc);
    acc += keyDelay(prompt[i], i);
  }
  const typeEnd = TYPE_AT + acc;
  const sentAt = typeEnd + 1.75;
  const toolAt = Array.from({ length: toolCount }, (_, i) => sentAt + 1.5 + i * 0.8);
  const cycle = sentAt + 7.4;
  return {
    charTimes,
    focusAt: 0.45,
    pointerStartAt: typeEnd + 0.3,
    pointerSendAt: typeEnd + 0.45,
    hoverAt: typeEnd + 1.35,
    pressAt: typeEnd + 1.5,
    sentAt,
    pointerAwayAt: sentAt + 0.35,
    replyAt: sentAt + 0.9,
    toolAt,
    doneAt: sentAt + 1.5 + toolCount * 0.8,
    fadeAt: cycle - 0.4,
    cycle,
  };
}

/** The frame at time `t`. Any `t` below 0 (the hold) or outside the loop gives the resting frame. */
export function sceneFrameAt(t: number, tl: SceneTimeline): SceneFrame {
  if (!(t >= 0 && t < tl.cycle)) return restingFrame(tl);

  const sent = t >= tl.sentAt;
  const typed = sent ? 0 : countAtOrBefore(tl.charTimes, t);
  const tools = countAtOrBefore(tl.toolAt, t);
  const running = tools > 0 && t < tl.doneAt ? tools - 1 : -1;

  let send: SendState = "disabled";
  if (!sent) {
    if (t >= tl.pressAt) send = "pressed";
    else if (t >= tl.hoverAt) send = "hover";
    else if (typed > 0) send = "ready";
  }

  let pointer: PointerState = "off";
  if (t >= tl.pointerAwayAt) pointer = "away";
  else if (t >= tl.pointerSendAt) pointer = "send";
  else if (t >= tl.pointerStartAt) pointer = "start";

  return {
    typed,
    inputFocused: t >= tl.focusAt && !sent,
    sent,
    send,
    pointer,
    reply: t >= tl.replyAt,
    tools,
    running,
    working: t >= tl.doneAt,
    fading: t >= tl.fadeAt,
    highlight: t >= tl.replyAt ? "step" : t >= tl.focusAt ? "prompt" : "none",
  };
}

/** The still frame (also the reduced-motion frame): prompt sent, every tool shown, the agent working. */
export function restingFrame(tl: SceneTimeline): SceneFrame {
  return {
    typed: 0,
    inputFocused: false,
    sent: true,
    send: "disabled",
    pointer: "off",
    reply: true,
    tools: tl.toolAt.length,
    running: -1,
    working: true,
    fading: false,
    highlight: "step",
  };
}

/**
 * The next time after `t` at which the frame can change. Before the loop (the hold) that is 0;
 * at the end of the loop it is `cycle`, where the caller wraps back to 0.
 */
export function nextSceneChange(t: number, tl: SceneTimeline): number {
  if (t < 0) return 0;
  const times = [
    tl.focusAt,
    ...tl.charTimes,
    tl.pointerStartAt,
    tl.pointerSendAt,
    tl.hoverAt,
    tl.pressAt,
    tl.sentAt,
    tl.pointerAwayAt,
    tl.replyAt,
    ...tl.toolAt,
    tl.doneAt,
    tl.fadeAt,
    tl.cycle,
  ];
  let next = tl.cycle;
  for (const time of times) if (time > t && time < next) next = time;
  return next;
}

function countAtOrBefore(sorted: readonly number[], t: number): number {
  let n = 0;
  while (n < sorted.length && sorted[n] <= t) n++;
  return n;
}
