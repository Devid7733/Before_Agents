import { describe, expect, it } from "vitest";
import { buildStartTemplate } from "@/templates/start";
import { buildSceneTimeline, nextSceneChange, restingFrame, SCENE_HOLD_S, sceneFrameAt } from "./scene-timeline";
import { parseStartScene } from "./start-scene";

const PROMPT = parseStartScene(buildStartTemplate({ topology: "monorepo", agentMode: "multi-agent" })).prompt;
const tl = buildSceneTimeline(PROMPT, 3);
const mid = (a: number, b: number) => (a + b) / 2;

describe("buildSceneTimeline", () => {
  it("has one strictly increasing time per prompt character", () => {
    expect(tl.charTimes).toHaveLength(PROMPT.length);
    for (let i = 1; i < tl.charTimes.length; i++) expect(tl.charTimes[i]).toBeGreaterThan(tl.charTimes[i - 1]);
  });

  it("orders the events", () => {
    const last = tl.charTimes[tl.charTimes.length - 1];
    const order = [
      tl.focusAt,
      tl.charTimes[0],
      last,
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
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
  });

  it("makes cycle > fadeAt > doneAt", () => {
    expect(tl.cycle).toBeGreaterThan(tl.fadeAt);
    expect(tl.fadeAt).toBeGreaterThan(tl.doneAt);
  });

  it("makes one tool row per requested tool (default 3)", () => {
    expect(tl.toolAt).toHaveLength(3);
    expect(buildSceneTimeline(PROMPT).toolAt).toHaveLength(3);
    expect(buildSceneTimeline(PROMPT, 5).toolAt).toHaveLength(5);
    expect(buildSceneTimeline("x", 0).toolAt).toEqual([]);
  });

  it("handles an empty prompt", () => {
    expect(buildSceneTimeline("").charTimes).toEqual([]);
  });
});

describe("sceneFrameAt", () => {
  it("gives the resting frame during the hold (t < 0)", () => {
    expect(sceneFrameAt(-SCENE_HOLD_S, tl)).toEqual(restingFrame(tl));
    expect(sceneFrameAt(-0.001, tl)).toEqual(restingFrame(tl));
  });

  it("gives the resting frame at and after the end of the loop, and for NaN", () => {
    expect(sceneFrameAt(tl.cycle, tl)).toEqual(restingFrame(tl));
    expect(sceneFrameAt(tl.cycle + 100, tl)).toEqual(restingFrame(tl));
    expect(sceneFrameAt(Number.NaN, tl)).toEqual(restingFrame(tl));
  });

  it("resting frame: sent, all tools shown, working, nothing running", () => {
    expect(restingFrame(tl)).toMatchObject({
      sent: true,
      reply: true,
      tools: 3,
      running: -1,
      working: true,
      fading: false,
      typed: 0,
      pointer: "off",
      highlight: "step",
    });
  });

  it("t = 0 is the empty reset frame", () => {
    expect(sceneFrameAt(0, tl)).toEqual({
      typed: 0,
      inputFocused: false,
      sent: false,
      send: "disabled",
      pointer: "off",
      reply: false,
      tools: 0,
      running: -1,
      working: false,
      fading: false,
      highlight: "none",
    });
  });

  it("focuses the input and highlights the prompt line at focusAt", () => {
    const f = sceneFrameAt(tl.focusAt, tl);
    expect(f.inputFocused).toBe(true);
    expect(f.highlight).toBe("prompt");
    expect(f.typed).toBe(0);
  });

  it("types a growing prefix", () => {
    expect(sceneFrameAt(tl.charTimes[0], tl).typed).toBe(1);
    expect(sceneFrameAt(tl.charTimes[9], tl).typed).toBe(10);
    expect(sceneFrameAt(tl.charTimes[9] - 0.0001, tl).typed).toBe(9);
    expect(sceneFrameAt(tl.charTimes[PROMPT.length - 1], tl).typed).toBe(PROMPT.length);
    const counts = [0.25, 0.5, 0.75].map((p) => sceneFrameAt(tl.charTimes[Math.floor((PROMPT.length - 1) * p)], tl).typed);
    expect(counts[1]).toBeGreaterThan(counts[0]);
    expect(counts[2]).toBeGreaterThan(counts[1]);
  });

  it("walks the send button disabled -> ready -> hover -> pressed -> disabled", () => {
    expect(sceneFrameAt(tl.focusAt + 0.01, tl).send).toBe("disabled");
    expect(sceneFrameAt(tl.charTimes[0], tl).send).toBe("ready");
    expect(sceneFrameAt(tl.pointerStartAt, tl).send).toBe("ready");
    expect(sceneFrameAt(tl.hoverAt, tl).send).toBe("hover");
    expect(sceneFrameAt(tl.pressAt, tl).send).toBe("pressed");
    expect(sceneFrameAt(mid(tl.pressAt, tl.sentAt), tl).send).toBe("pressed");
    expect(sceneFrameAt(tl.sentAt, tl).send).toBe("disabled");
  });

  it("moves the pointer start -> send -> away", () => {
    expect(sceneFrameAt(tl.pointerStartAt - 0.01, tl).pointer).toBe("off");
    expect(sceneFrameAt(tl.pointerStartAt, tl).pointer).toBe("start");
    expect(sceneFrameAt(tl.pointerSendAt, tl).pointer).toBe("send");
    expect(sceneFrameAt(tl.pointerAwayAt, tl).pointer).toBe("away");
  });

  it("sends: the prompt leaves the input and the field blurs", () => {
    const before = sceneFrameAt(tl.sentAt - 0.01, tl);
    expect(before.sent).toBe(false);
    expect(before.typed).toBe(PROMPT.length);
    expect(before.inputFocused).toBe(true);
    const after = sceneFrameAt(tl.sentAt, tl);
    expect(after.sent).toBe(true);
    expect(after.typed).toBe(0);
    expect(after.inputFocused).toBe(false);
  });

  it("shows the reply and switches the highlight to the first step", () => {
    expect(sceneFrameAt(tl.replyAt - 0.01, tl)).toMatchObject({ reply: false, highlight: "prompt" });
    expect(sceneFrameAt(tl.replyAt, tl)).toMatchObject({ reply: true, highlight: "step" });
  });

  it("adds tool rows one by one, with the latest still running until done", () => {
    expect(sceneFrameAt(tl.toolAt[0] - 0.01, tl)).toMatchObject({ tools: 0, running: -1 });
    tl.toolAt.forEach((at, i) => {
      expect(sceneFrameAt(at, tl)).toMatchObject({ tools: i + 1, running: i, working: false });
    });
  });

  it("shows the working dots once all tools are done", () => {
    expect(sceneFrameAt(tl.doneAt - 0.01, tl)).toMatchObject({ tools: 3, running: 2, working: false });
    expect(sceneFrameAt(tl.doneAt, tl)).toMatchObject({ tools: 3, running: -1, working: true });
  });

  it("fades only at fadeAt", () => {
    expect(sceneFrameAt(tl.fadeAt - 0.01, tl).fading).toBe(false);
    expect(sceneFrameAt(tl.fadeAt, tl).fading).toBe(true);
    expect(sceneFrameAt(tl.cycle - 0.01, tl).fading).toBe(true);
  });
});

describe("nextSceneChange", () => {
  it("returns 0 during the hold", () => {
    expect(nextSceneChange(-SCENE_HOLD_S, tl)).toBe(0);
    expect(nextSceneChange(-0.5, tl)).toBe(0);
  });

  it("steps strictly forward from 0 and ends at cycle", () => {
    const seen: number[] = [];
    let t = 0;
    while (t < tl.cycle) {
      const next = nextSceneChange(t, tl);
      expect(next).toBeGreaterThan(t);
      seen.push(next);
      t = next;
    }
    expect(t).toBe(tl.cycle);
    expect(seen[0]).toBe(tl.focusAt);
    expect(seen.length).toBeGreaterThan(PROMPT.length);
  });

  it("changes the frame at every step it reports (except the last)", () => {
    let t = 0;
    let prev = sceneFrameAt(t, tl);
    for (let guard = 0; guard < 1000; guard++) {
      const next = nextSceneChange(t, tl);
      if (next >= tl.cycle) break;
      const frame = sceneFrameAt(next, tl);
      expect(frame).not.toEqual(prev);
      prev = frame;
      t = next;
    }
  });

  it("returns cycle once past the last event", () => {
    expect(nextSceneChange(tl.fadeAt, tl)).toBe(tl.cycle);
    expect(nextSceneChange(tl.cycle, tl)).toBe(tl.cycle);
  });
});
