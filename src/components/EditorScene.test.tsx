// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENE_HOLD_S } from "@/lib/scene-timeline";
import { parseStartScene } from "@/lib/start-scene";
import { buildStartTemplate } from "@/templates/start";
import { EDITOR_SCENE_DESCRIPTION, EditorScene, START_SCENE } from "./EditorScene";

const SENTENCE = parseStartScene(buildStartTemplate({ topology: "monorepo", agentMode: "multi-agent" })).prompt;
const ORIGINAL_MATCH_MEDIA = Object.getOwnPropertyDescriptor(window, "matchMedia");

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
}
function removeMatchMedia() {
  Reflect.deleteProperty(window, "matchMedia");
}

/** Fires pending timers one at a time (each in its own act) until `done()`; fails if the scene stalls. */
const advanceUntil = (done: () => boolean) => {
  for (let guard = 0; !done(); guard++) {
    if (guard > 5000 || vi.getTimerCount() === 0) throw new Error("scene stalled before the condition held");
    act(() => {
      vi.advanceTimersToNextTimer();
    });
  }
};
const win = (container: HTMLElement) => container.querySelector('[aria-hidden="true"].scene-window') as HTMLElement;
/** The paragraph that holds the typed input text (the only <p> that starts with the prompt's first word). */
const inputText = (container: HTMLElement) =>
  [...win(container).querySelectorAll("p")].map((p) => p.textContent ?? "").find((t) => t.startsWith("Read `")) ?? "";
/** The sent message bubble: a div whose whole text is the sentence. */
const sentMessages = (container: HTMLElement) =>
  [...win(container).querySelectorAll("div")].filter((d) => d.textContent === SENTENCE);
// The clock re-arms its timeout after each render, so step in small slices, one act per slice.
const advance = (ms: number) => {
  for (let left = ms; left > 0; left -= 25) {
    act(() => {
      vi.advanceTimersByTime(Math.min(25, left));
    });
  }
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  if (ORIGINAL_MATCH_MEDIA) Object.defineProperty(window, "matchMedia", ORIGINAL_MATCH_MEDIA);
  else removeMatchMedia();
});

describe("START_SCENE", () => {
  it("equals the sentence parsed from the real START.md template", () => {
    expect(START_SCENE.prompt).toBe(SENTENCE);
    expect(START_SCENE.firstReads).toEqual(["START.md", "docs/AGENTS_SETUP.md", "docs/ARCHITECTURE.md"]);
  });
});

describe("EditorScene text alternative and window", () => {
  beforeEach(() => mockMatchMedia(false));

  it("hides the window from assistive tech and holds nothing focusable", () => {
    const { container } = render(<EditorScene />);
    const w = win(container);
    expect(w).not.toBeNull();
    expect(w.getAttribute("aria-hidden")).toBe("true");
    expect(w.querySelectorAll("a, button, input, textarea, select, [tabindex]")).toHaveLength(0);
  });

  it("has an sr-only text alternative that names START.md and the three read files", () => {
    const { container } = render(<EditorScene />);
    const alt = container.querySelector(".sr-only");
    expect(alt?.textContent).toBe(EDITOR_SCENE_DESCRIPTION);
    expect(win(container).contains(alt)).toBe(false);
    for (const name of ["START.md", "docs/AGENTS_SETUP.md", "docs/ARCHITECTURE.md"]) {
      expect(EDITOR_SCENE_DESCRIPTION).toContain(name);
    }
  });
});

describe("EditorScene with reduced motion or no matchMedia", () => {
  it.each([
    ["prefers-reduced-motion", () => mockMatchMedia(true)],
    ["no matchMedia", removeMatchMedia],
  ])("shows a still frame (%s)", (_name, setup) => {
    setup();
    const { container } = render(<EditorScene />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(sentMessages(container).length).toBeGreaterThan(0);
    expect(inputText(container)).toBe("");
  });

  it("stays still when time passes", () => {
    mockMatchMedia(true);
    const { container } = render(<EditorScene />);
    const before = container.innerHTML;
    advance(60_000);
    expect(container.innerHTML).toBe(before);
  });
});

describe("EditorScene with motion allowed", () => {
  beforeEach(() => mockMatchMedia(false));

  it("has a Pause button outside the aria-hidden window", () => {
    const { container } = render(<EditorScene />);
    const button = screen.getByRole("button", { name: "Pause animation" });
    expect(button.textContent).toBe("Pause");
    expect(win(container).contains(button)).toBe(false);
    expect(button.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("toggles between Pause and Play", () => {
    render(<EditorScene />);
    fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
    const play = screen.getByRole("button", { name: "Play animation" });
    expect(play.textContent).toBe("Play");
    fireEvent.click(play);
    expect(screen.getByRole("button", { name: "Pause animation" }).textContent).toBe("Pause");
  });

  it("holds the still frame for 2.5 s, then starts from an empty input", () => {
    const { container } = render(<EditorScene />);
    expect(vi.getTimerCount()).toBe(1);
    expect(sentMessages(container).length).toBeGreaterThan(0);
    advance(SCENE_HOLD_S * 1000 - 1);
    expect(sentMessages(container).length).toBeGreaterThan(0);
    advance(1);
    expect(sentMessages(container)).toHaveLength(0);
    expect(inputText(container)).toBe("");
  });

  it("types a prefix of the START.md sentence", () => {
    const { container } = render(<EditorScene />);
    advance(SCENE_HOLD_S * 1000 + 2000);
    const typed = inputText(container);
    expect(typed.length).toBeGreaterThan(0);
    expect(typed.length).toBeLessThan(SENTENCE.length);
    expect(SENTENCE.startsWith(typed)).toBe(true);
  });

  it("ends typing with the whole sentence, then shows it as the sent message", () => {
    const { container } = render(<EditorScene />);
    advanceUntil(() => inputText(container) === SENTENCE);
    expect(sentMessages(container)).toHaveLength(0);
    advanceUntil(() => sentMessages(container).length > 0);
    expect(inputText(container)).toBe("");
  });

  it("pauses: no timers pending and time does not change anything", () => {
    const { container } = render(<EditorScene />);
    advance(SCENE_HOLD_S * 1000 + 2000);
    expect(vi.getTimerCount()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
    expect(vi.getTimerCount()).toBe(0);
    const before = container.innerHTML;
    advance(60_000);
    expect(container.innerHTML).toBe(before);
  });

  it("resumes after Play", () => {
    const { container } = render(<EditorScene />);
    advance(SCENE_HOLD_S * 1000 + 2000);
    fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
    const typed = inputText(container);
    fireEvent.click(screen.getByRole("button", { name: "Play animation" }));
    expect(vi.getTimerCount()).toBe(1);
    advance(1000);
    expect(inputText(container).length).toBeGreaterThan(typed.length);
  });

  it("loops: after the cycle the scene restarts from an empty input", () => {
    const { container } = render(<EditorScene />);
    advanceUntil(() => inputText(container) !== ""); // typing has started (past the hold)
    advanceUntil(() => sentMessages(container).length > 0); // sent
    // Run on until the sent message disappears again: that is the wrap back to t = 0.
    advanceUntil(() => sentMessages(container).length === 0);
    expect(inputText(container)).toBe("");
    expect(vi.getTimerCount()).toBe(1);
  });

  it("clears its timer on unmount", () => {
    const { unmount } = render(<EditorScene />);
    advance(SCENE_HOLD_S * 1000 + 1000);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("pauses timers when scrolled offscreen or tab is hidden", () => {
    let observerCallback: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
    class FakeIO {
      observe = vi.fn();
      disconnect = vi.fn();
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        observerCallback = cb;
      }
    }
    let visibility: "visible" | "hidden" = "visible";
    Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, writable: true, value: FakeIO });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
    try {
      render(<EditorScene />);
      expect(vi.getTimerCount()).toBe(1);

      act(() => observerCallback?.([{ isIntersecting: false }]));
      expect(vi.getTimerCount()).toBe(0);

      act(() => observerCallback?.([{ isIntersecting: true }]));
      expect(vi.getTimerCount()).toBe(1);

      visibility = "hidden";
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(vi.getTimerCount()).toBe(0);

      visibility = "visible";
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(vi.getTimerCount()).toBe(1);
    } finally {
      Reflect.deleteProperty(globalThis, "IntersectionObserver");
      Reflect.deleteProperty(document, "visibilityState");
    }
  });
});

describe('EditorScene variant="compact"', () => {
  it("never animates and has no Pause button, even with motion allowed", () => {
    mockMatchMedia(false);
    const { container } = render(<EditorScene variant="compact" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(sentMessages(container).length).toBeGreaterThan(0);
    const before = container.innerHTML;
    advance(60_000);
    expect(container.innerHTML).toBe(before);
  });

  it("still hides its window and has no focusables", () => {
    mockMatchMedia(false);
    const { container } = render(<EditorScene variant="compact" />);
    const w = win(container);
    expect(w.querySelectorAll("a, button, input, textarea, select, [tabindex]")).toHaveLength(0);
  });
});
