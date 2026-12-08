// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Configurator } from "./Configurator";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const HAD_SCROLL = "scrollIntoView" in Element.prototype;
const ORIGINAL_SCROLL = Element.prototype.scrollIntoView;
let scrollIntoView: ReturnType<typeof vi.fn>;

beforeEach(() => {
  scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});

afterEach(() => {
  cleanup();
  if (HAD_SCROLL) Element.prototype.scrollIntoView = ORIGINAL_SCROLL;
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  Reflect.deleteProperty(window, "matchMedia");
});

async function toPromptStep() {
  const user = userEvent.setup();
  render(
    <>
      <Configurator />
      <SiteFooter />
    </>,
  );
  await user.click(screen.getByRole("button", { name: "Generate prompt" }));
  await screen.findByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ });
  expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
  return { user, nav: within(screen.getByRole("navigation", { name: "Footer" })) };
}

describe("footer links on the prompt step", () => {
  it("Start setup returns to the setup step and focuses the checked radio", async () => {
    const { user, nav } = await toPromptStep();
    await user.click(nav.getByRole("link", { name: "Start setup" }));
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
    const active = document.activeElement as HTMLElement;
    expect(active.getAttribute("role")).toBe("radio");
    expect(active.getAttribute("aria-checked")).toBe("true");
    expect(active.closest("form")).not.toBeNull();
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("How it works returns to the setup step and focuses the selected tab", async () => {
    const { user, nav } = await toPromptStep();
    await user.click(nav.getByRole("link", { name: "How it works" }));
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
    const active = document.activeElement as HTMLElement;
    expect(active.getAttribute("role")).toBe("tab");
    expect(active.getAttribute("aria-selected")).toBe("true");
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("the footer pill CTA works the same way", async () => {
    const { user } = await toPromptStep();
    const pill = screen.getAllByRole("link", { name: "Start setup" })[0];
    await user.click(pill);
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
  });

  it("a modifier-click does not switch steps", async () => {
    const { nav } = await toPromptStep();
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) {
      fireEvent.click(nav.getByRole("link", { name: "Start setup" }), init);
      expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
    }
    expect(screen.getByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ })).toBeTruthy();
  });

  it("a middle-click does not switch steps", async () => {
    const { nav } = await toPromptStep();
    fireEvent.click(nav.getByRole("link", { name: "How it works" }), { button: 1 });
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
  });

  it("leaves other links alone (GitHub, License)", async () => {
    const { nav } = await toPromptStep();
    // New-tab / file links are not caught; jsdom only logs the unimplemented navigation, so stop it here.
    const stop = (e: Event) => e.preventDefault();
    document.addEventListener("click", stop);
    fireEvent.click(nav.getByRole("link", { name: "License" }));
    fireEvent.click(nav.getByRole("link", { name: /^GitHub/ }));
    document.removeEventListener("click", stop);
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
  });
});

describe("scrolling back to a setup-step section", () => {
  /** matchMedia that answers only the reduced-motion query. */
  const reducedMotion = (reduce: boolean) =>
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes("prefers-reduced-motion") ? reduce : false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

  it.each([
    [false, "smooth"],
    [true, "auto"],
  ])("with reduced motion %s it scrolls with behavior %s and focuses without scrolling", async (reduce, behavior) => {
    reducedMotion(reduce);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    try {
      const { user, nav } = await toPromptStep();
      focus.mockClear();
      await user.click(nav.getByRole("link", { name: "How it works" }));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior });
      const tab = document.activeElement as HTMLElement;
      expect(tab.getAttribute("role")).toBe("tab");
      expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    } finally {
      focus.mockRestore();
    }
  });
});

describe("header links on the prompt step", () => {
  async function fromHeader() {
    const user = userEvent.setup();
    render(
      <>
        <SiteHeader />
        <Configurator />
        <SiteFooter />
      </>,
    );
    await user.click(screen.getByRole("radio", { name: /Backend/ }));
    await user.click(screen.getByRole("radio", { name: /Coding agent/ }));
    await user.click(screen.getByRole("button", { name: "Generate prompt" }));
    await screen.findByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ });
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
    return { user, nav: within(screen.getByRole("navigation", { name: "Main" })) };
  }

  it("How it works returns to setup, focuses the selected tab and keeps the choices", async () => {
    const { user, nav } = await fromHeader();
    await user.click(nav.getByRole("link", { name: "How it works" }));
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
    const active = document.activeElement as HTMLElement;
    expect(active.getAttribute("role")).toBe("tab");
    expect(active.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("radio", { name: /Backend/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /Coding agent/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("Start setup returns to setup, focuses the checked radio and keeps the choices", async () => {
    const { user, nav } = await fromHeader();
    await user.click(nav.getByRole("link", { name: "Start setup" }));
    const active = document.activeElement as HTMLElement;
    expect(active.getAttribute("role")).toBe("radio");
    expect(active.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /Backend/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /Coding agent/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("FAQ returns to setup, scrolls to #faq, focuses the first FAQ trigger and keeps the choices", async () => {
    const { user, nav } = await fromHeader();
    await user.click(nav.getByRole("link", { name: "FAQ" }));
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
    const active = document.activeElement as HTMLElement;
    expect(active.getAttribute("data-slot")).toBe("accordion-trigger");
    expect(active.closest("section#faq")).not.toBeNull();
    expect(scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: /Backend/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /Coding agent/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("a modifier-click on a header link does not switch steps", async () => {
    const { nav } = await fromHeader();
    fireEvent.click(nav.getByRole("link", { name: "Start setup" }), { ctrlKey: true });
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
  });
});
