// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTOPLAY_STEP_MS } from "@/lib/stepper-autoplay";
import { HowItWorks } from "./HowItWorks";
import { AGENT_MODE_BADGE_TONES, PASTE_TARGET_BADGE_TONES } from "./option-icons";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NAMES = ["Pick your setup", "Paste the prompt", "Answer until every doc is READY", "Add the files, then run START.md"];
const tabs = () => screen.getAllByRole("tab");
const key = (el: HTMLElement, k: string) => fireEvent.keyDown(el, { key: k });

describe("HowItWorks tabs", () => {
  it("has one vertical tablist with the four step tabs, first selected", () => {
    render(<HowItWorks />);
    const lists = screen.getAllByRole("tablist");
    expect(lists).toHaveLength(1);
    expect(lists[0].getAttribute("aria-orientation")).toBe("vertical");
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    NAMES.forEach((name) => expect(screen.getByRole("tab", { name })).toBeTruthy());
    expect(tabs()).toHaveLength(4);
  });

  it("uses a roving tabindex", () => {
    render(<HowItWorks />);
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1", "-1"]);
    fireEvent.click(tabs()[2]);
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["-1", "-1", "0", "-1"]);
  });

  it("links each tab to a tabpanel and labels the visible panel with the step title", () => {
    const { container } = render(<HowItWorks />);
    tabs().forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls") as string);
      expect(panel?.getAttribute("role")).toBe("tabpanel");
      expect(panel?.getAttribute("aria-labelledby")).toBe(tab.getAttribute("aria-labelledby"));
      expect(container.contains(panel)).toBe(true);
      fireEvent.click(tab);
      expect(screen.getByRole("tabpanel", { name: NAMES[i] })).toBe(panel);
    });
  });

  it("shows exactly one tabpanel; the others are hidden", () => {
    const { container } = render(<HowItWorks />);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(tabs()[i]);
      expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
      const all = [...container.querySelectorAll('[role="tabpanel"]')];
      expect(all).toHaveLength(4);
      expect(all.filter((p) => p.hasAttribute("hidden"))).toHaveLength(3);
      expect(all[i].hasAttribute("hidden")).toBe(false);
    }
  });

  it("selects on click", async () => {
    render(<HowItWorks />);
    await userEvent.setup().click(screen.getByRole("tab", { name: "Paste the prompt" }));
    expect(screen.getByRole("tab", { name: "Paste the prompt" }).getAttribute("aria-selected")).toBe("true");
    expect(tabs()[0].getAttribute("aria-selected")).toBe("false");
  });

  it("moves focus and selection with ArrowDown / ArrowUp, wrapping", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "ArrowDown");
    expect(document.activeElement).toBe(t[1]);
    expect(t[1].getAttribute("aria-selected")).toBe("true");
    key(t[1], "ArrowUp");
    expect(document.activeElement).toBe(t[0]);
    key(t[0], "ArrowUp");
    expect(document.activeElement).toBe(t[3]);
    expect(t[3].getAttribute("aria-selected")).toBe("true");
    key(t[3], "ArrowDown");
    expect(document.activeElement).toBe(t[0]);
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("also supports ArrowRight / ArrowLeft", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "ArrowRight");
    expect(document.activeElement).toBe(t[1]);
    key(t[1], "ArrowLeft");
    expect(document.activeElement).toBe(t[0]);
    key(t[0], "ArrowLeft");
    expect(document.activeElement).toBe(t[3]);
  });

  it("jumps with Home and End", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "End");
    expect(document.activeElement).toBe(t[3]);
    expect(t[3].getAttribute("aria-selected")).toBe("true");
    key(t[3], "Home");
    expect(document.activeElement).toBe(t[0]);
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("ignores other keys", () => {
    render(<HowItWorks />);
    const t = tabs();
    key(t[0], "a");
    key(t[0], "Tab");
    expect(t[0].getAttribute("aria-selected")).toBe("true");
  });

  it("describes each tab with its body text", () => {
    render(<HowItWorks />);
    tabs().forEach((tab) => {
      const body = document.getElementById(tab.getAttribute("aria-describedby") as string);
      expect(body?.textContent?.length).toBeGreaterThan(10);
    });
    expect(document.getElementById(tabs()[0].getAttribute("aria-describedby") as string)?.textContent).toContain(
      "project structure",
    );
  });

  it("gives every panel an sr-only text alternative and an aria-hidden visual without focusables", () => {
    render(<HowItWorks />);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(tabs()[i]);
      const panel = screen.getByRole("tabpanel");
      const alt = panel.querySelector(":scope > .sr-only");
      expect(alt?.textContent?.startsWith("Illustration:")).toBe(true);
      const visual = panel.querySelector(':scope > [aria-hidden="true"]') as HTMLElement;
      expect(visual).not.toBeNull();
      expect(visual.children.length).toBeGreaterThan(0);
      expect(visual.querySelectorAll("a, button, input, textarea, select, [tabindex]")).toHaveLength(0);
    }
  });

  describe("step 1 illustration", () => {
    const miniCards = (legend: string) => {
      const visual = screen.getByRole("tabpanel", { name: NAMES[0] }).querySelector(':scope > [aria-hidden="true"]') as HTMLElement;
      const title = [...visual.querySelectorAll("p")].find((p) => p.textContent === legend) as HTMLElement;
      expect(title, legend).toBeTruthy();
      return [...(title.nextElementSibling as HTMLElement).children] as HTMLElement[];
    };

    it("shows the maker badge on each agent mini card, with its mark inside the badge", () => {
      render(<HowItWorks />);
      const cards = miniCards("Target agent setup");
      expect(cards).toHaveLength(4);
      const expected: [string, string, boolean][] = [
        ["Multi-Agent", "3 tools", false],
        ["Claude Code", "Anthropic", true],
        ["OpenAI Codex", "OpenAI", true],
        ["Google Antigravity", "Google", true],
      ];
      cards.forEach((card, i) => {
        const [label, badgeText, hasMark] = expected[i];
        expect(card.textContent).toContain(label);
        const badge = [...card.querySelectorAll("span")].find((el) => el.textContent === badgeText) as HTMLElement;
        expect(badge, badgeText).toBeTruthy();
        const svgs = card.querySelectorAll("svg");
        expect(svgs, label).toHaveLength(hasMark ? 1 : 0);
        // No svg anywhere on the card outside its badge.
        svgs.forEach((svg) => expect(badge.contains(svg), label).toBe(true));
        expect(badge.querySelectorAll("svg"), label).toHaveLength(hasMark ? 1 : 0);
      });
    });

    it("tints each agent mini badge with the same tone as the setup form", () => {
      render(<HowItWorks />);
      const cards = miniCards("Target agent setup");
      const modes = ["multi-agent", "claude", "codex", "antigravity"] as const;
      const badges = ["3 tools", "Anthropic", "OpenAI", "Google"];
      cards.forEach((card, i) => {
        const badge = [...card.querySelectorAll("span")].find((el) => el.textContent === badges[i]) as HTMLElement;
        const list = badge.className.split(/\s+/);
        for (const cls of AGENT_MODE_BADGE_TONES[modes[i]].split(" ")) expect(list, `${modes[i]} ${cls}`).toContain(cls);
      });
    });

    it("shows the Recommended badge on the Coding agent mini card with the same tone as the setup form", () => {
      render(<HowItWorks />);
      const cards = miniCards("Where will you paste the prompt?");
      expect(cards).toHaveLength(2);
      const codingCard = cards[1];
      expect(codingCard.textContent).toContain("Coding agent");
      const badge = [...codingCard.querySelectorAll("span")].find((el) => el.textContent === "Recommended") as HTMLElement;
      expect(badge).toBeTruthy();
      const list = badge.className.split(/\s+/);
      for (const cls of PASTE_TARGET_BADGE_TONES["coding-agent"]!.split(" ")) expect(list, cls).toContain(cls);
    });

    it("keeps svg icons on the structure and paste mini cards", () => {
      render(<HowItWorks />);
      for (const legend of ["Project structure", "Where will you paste the prompt?"]) {
        const cards = miniCards(legend);
        expect(cards.length).toBeGreaterThan(0);
        cards.forEach((card) => expect(card.querySelector("svg"), legend).not.toBeNull());
      }
    });
  });

  // Without matchMedia (as here) the stepper assumes reduced motion: it behaves as a manual stepper.
  it("does not advance by itself under reduced motion, and has no Pause button", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    render(<HowItWorks />);
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
    expect(vi.getTimerCount()).toBe(0);
    expect(screen.queryByRole("button", { name: /^(Pause|Play) steps$/ })).toBeNull();
  });
});

describe("HowItWorks section", () => {
  it("has the how-it-works id and is labelled by its heading", () => {
    const { container } = render(<HowItWorks />);
    const section = container.querySelector("section#how-it-works");
    expect(section).not.toBeNull();
    expect(screen.getByRole("region", { name: /Four steps from idea/ })).toBe(section);
  });

  it("links Start setup to #setup with the free / open source caption", () => {
    const { container } = render(<HowItWorks />);
    const link = within(container).getByRole("link", { name: "Start setup" });
    expect(link.getAttribute("href")).toBe("#setup");
    expect(screen.getByText("Free and open source. Runs entirely in your browser.")).toBeTruthy();
  });
});

/* ───────── Autoplay ───────── */

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);
  constructor(public callback: (entries: { isIntersecting: boolean }[]) => void) {
    FakeIntersectionObserver.instances.push(this);
  }
  fire(isIntersecting: boolean) {
    this.callback([{ isIntersecting }]);
  }
}

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
}

let visibility = "visible";
const setVisibility = (value: "visible" | "hidden") => {
  visibility = value;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const selected = () => tabs().findIndex((t) => t.getAttribute("aria-selected") === "true");
const control = () => screen.getByRole("button", { name: /^(Pause|Play) steps$/ });
const frame = () => screen.getAllByRole("tabpanel", { hidden: true })[0].parentElement as HTMLElement;
const observer = () => FakeIntersectionObserver.instances[FakeIntersectionObserver.instances.length - 1];
const pointer = (el: Element, type: "pointerEnter" | "pointerLeave", pointerType = "mouse") =>
  act(() => {
    fireEvent[type](el, { pointerType });
  });
const focus = (el: HTMLElement) => act(() => el.focus());
const blur = (el: HTMLElement) => act(() => el.blur());

/** Renders with motion allowed and the section on screen, so the first step's clock is running. */
function renderPlaying(ui = <HowItWorks />) {
  const result = render(ui);
  act(() => observer().fire(true));
  return result;
}

describe("HowItWorks autoplay", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    visibility = "visible";
    FakeIntersectionObserver.instances = [];
    mockMatchMedia(false);
    Object.defineProperty(globalThis, "IntersectionObserver", {
      configurable: true,
      writable: true,
      value: FakeIntersectionObserver,
    });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(window, "matchMedia");
    Reflect.deleteProperty(globalThis, "IntersectionObserver");
    Reflect.deleteProperty(document, "visibilityState");
    vi.restoreAllMocks();
  });

  it("shows a Pause button before the tablist when motion is allowed", () => {
    render(<HowItWorks />);
    const button = control();
    expect(button.getAttribute("aria-label")).toBe("Pause steps");
    expect(button.textContent).toBe("Pause");
    const list = screen.getByRole("tablist");
    expect(button.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("advances the selected step every 5000 ms", () => {
    renderPlaying();
    expect(AUTOPLAY_STEP_MS).toBe(5000);
    advance(4999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
    advance(4999);
    expect(selected()).toBe(1);
    advance(1);
    expect(selected()).toBe(2);
  });

  it("wraps from step 4 to step 1", () => {
    renderPlaying();
    for (const expected of [1, 2, 3, 0]) {
      advance(5000);
      expect(selected()).toBe(expected);
    }
  });

  it("does not advance before the section is reported on screen", () => {
    render(<HowItWorks />);
    expect(vi.getTimerCount()).toBe(0);
    advance(30_000);
    expect(selected()).toBe(0);
    act(() => observer().fire(true));
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("observes the section and stops advancing when it scrolls off screen", () => {
    const { container } = renderPlaying();
    expect(observer().observe).toHaveBeenCalledWith(container.querySelector("section#how-it-works"));
    advance(2000);
    act(() => observer().fire(false));
    advance(30_000);
    expect(selected()).toBe(0);
    act(() => observer().fire(true));
    advance(2999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
  });

  it("treats the section as visible when IntersectionObserver does not exist", () => {
    Reflect.deleteProperty(globalThis, "IntersectionObserver");
    render(<HowItWorks />);
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("holds while a mouse is over the tablist and resumes with the remaining time", () => {
    renderPlaying();
    advance(2000);
    pointer(screen.getByRole("tablist"), "pointerEnter");
    expect(vi.getTimerCount()).toBe(0);
    advance(30_000);
    expect(selected()).toBe(0);
    pointer(screen.getByRole("tablist"), "pointerLeave");
    advance(2999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
  });

  it("holds while the pointer is over the illustration frame, and a pen counts as a pointer", () => {
    renderPlaying();
    pointer(frame(), "pointerEnter", "pen");
    advance(30_000);
    expect(selected()).toBe(0);
    pointer(frame(), "pointerLeave");
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("does not hold for a touch pointer", () => {
    renderPlaying();
    pointer(screen.getByRole("tablist"), "pointerEnter", "touch");
    pointer(frame(), "pointerEnter", "touch");
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("holds while focus is inside the section and resumes when it leaves", () => {
    renderPlaying(
      <>
        <HowItWorks />
        <button type="button">Outside</button>
      </>,
    );
    advance(1000);
    focus(tabs()[0]);
    advance(30_000);
    expect(selected()).toBe(0);
    // Moving focus between two controls of the section keeps the hold.
    focus(frame().querySelector('[role="tabpanel"]:not([hidden])') as HTMLElement);
    advance(30_000);
    expect(selected()).toBe(0);
    focus(screen.getByRole("button", { name: "Outside" }));
    advance(3999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
  });

  it("resumes when focus is blurred to nothing", () => {
    renderPlaying();
    focus(tabs()[0]);
    advance(10_000);
    expect(selected()).toBe(0);
    blur(tabs()[0]);
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("does not hold when the Pause button is focused, and releases a hold when focus moves onto it", () => {
    renderPlaying();
    focus(control());
    advance(5000);
    expect(selected()).toBe(1);
    focus(tabs()[1]);
    advance(30_000);
    expect(selected()).toBe(1);
    focus(control());
    advance(5000);
    expect(selected()).toBe(2);
  });

  it("toggles the Pause / Play label and runs no timers while paused", () => {
    renderPlaying();
    advance(1000);
    fireEvent.click(control());
    expect(control().getAttribute("aria-label")).toBe("Play steps");
    expect(control().textContent).toBe("Play");
    expect(vi.getTimerCount()).toBe(0);
    advance(30_000);
    expect(selected()).toBe(0);
    fireEvent.click(control());
    expect(control().getAttribute("aria-label")).toBe("Pause steps");
    expect(control().textContent).toBe("Pause");
    // 1000 ms were already spent before the pause.
    advance(3999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
  });

  it("stops for good after a tab click, and Play resumes from the clicked step", () => {
    renderPlaying();
    fireEvent.click(tabs()[2]);
    expect(selected()).toBe(2);
    expect(control().getAttribute("aria-label")).toBe("Play steps");
    advance(30_000);
    expect(selected()).toBe(2);
    fireEvent.click(control());
    advance(5000);
    expect(selected()).toBe(3);
  });

  it.each([
    ["ArrowDown", 1],
    ["ArrowRight", 1],
    ["ArrowUp", 3],
    ["ArrowLeft", 3],
    ["Home", 0],
    ["End", 3],
  ])("stops for good after %s on a tab, and Play resumes", (k, expected) => {
    renderPlaying();
    key(tabs()[0], k);
    expect(selected()).toBe(expected);
    expect(control().getAttribute("aria-label")).toBe("Play steps");
    advance(30_000);
    expect(selected()).toBe(expected);
    // A real click on Play moves focus to the button, which releases the focus hold the key press set.
    focus(control());
    fireEvent.click(control());
    advance(5000);
    expect(selected()).toBe((expected + 1) % 4);
  });

  it("ignores keys that are not navigation keys", () => {
    renderPlaying();
    key(tabs()[0], "a");
    expect(control().getAttribute("aria-label")).toBe("Pause steps");
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("holds while the document is hidden and resumes when it is visible again", () => {
    renderPlaying();
    advance(2000);
    setVisibility("hidden");
    expect(vi.getTimerCount()).toBe(0);
    advance(30_000);
    expect(selected()).toBe(0);
    setVisibility("visible");
    advance(2999);
    expect(selected()).toBe(0);
    advance(1);
    expect(selected()).toBe(1);
  });

  it("does not start while the document is already hidden at mount", () => {
    visibility = "hidden";
    renderPlaying();
    advance(30_000);
    expect(selected()).toBe(0);
    setVisibility("visible");
    advance(5000);
    expect(selected()).toBe(1);
  });

  it("does not move focus when it advances", () => {
    renderPlaying(
      <>
        <HowItWorks />
        <button type="button">Outside</button>
      </>,
    );
    const outside = screen.getByRole("button", { name: "Outside" });
    expect(document.activeElement).toBe(document.body);
    advance(5000);
    expect(selected()).toBe(1);
    expect(document.activeElement).toBe(document.body);
    focus(outside);
    advance(5000);
    expect(selected()).toBe(2);
    expect(document.activeElement).toBe(outside);
  });

  describe("progress ring", () => {
    const ring = (tab: HTMLElement) => tab.querySelector('span[aria-hidden="true"] > svg[aria-hidden="true"]');

    it("is a decorative svg inside the active number circle only while playing", () => {
      renderPlaying();
      expect(ring(tabs()[0])).not.toBeNull();
      tabs().slice(1).forEach((t) => expect(ring(t)).toBeNull());
      advance(5000);
      expect(ring(tabs()[0])).toBeNull();
      expect(ring(tabs()[1])).not.toBeNull();
      fireEvent.click(control());
      expect(ring(tabs()[1])).toBeNull();
      fireEvent.click(control());
      expect(ring(tabs()[1])).not.toBeNull();
    });

    it("is gone once the user picks a step", () => {
      renderPlaying();
      fireEvent.click(tabs()[2]);
      tabs().forEach((t) => expect(ring(t)).toBeNull());
    });
  });

  it("with reduced motion has no timers, no Pause button and no ring", () => {
    mockMatchMedia(true);
    renderPlaying();
    expect(vi.getTimerCount()).toBe(0);
    advance(30_000);
    expect(selected()).toBe(0);
    expect(screen.queryByRole("button", { name: /^(Pause|Play) steps$/ })).toBeNull();
    expect(tabs()[0].querySelector("svg")).toBeNull();
  });

  it("on unmount clears the timer, disconnects the observer and removes the visibilitychange listener", () => {
    const removeSpy = vi.spyOn(document, "removeEventListener");
    const { unmount } = renderPlaying();
    const io = observer();
    expect(vi.getTimerCount()).toBe(1);
    expect(io.disconnect).not.toHaveBeenCalled();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(io.disconnect).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });

  it("keeps one timer at a time through holds and steps", () => {
    renderPlaying();
    expect(vi.getTimerCount()).toBe(1);
    pointer(screen.getByRole("tablist"), "pointerEnter");
    pointer(screen.getByRole("tablist"), "pointerLeave");
    expect(vi.getTimerCount()).toBe(1);
    advance(5000);
    expect(vi.getTimerCount()).toBe(1);
  });
});
