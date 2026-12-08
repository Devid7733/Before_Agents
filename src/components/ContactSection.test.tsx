// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { COPIED_FEEDBACK_MS, EMAIL_COPY_MESSAGES } from "@/lib/export-status";
import { CONTACT_EMAIL, GITHUB_URL, LINKEDIN_URL, MAILTO_HREF } from "@/lib/site-links";
import { ContactSection } from "./ContactSection";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const HAD_SCROLL = "scrollIntoView" in Element.prototype;
const ORIGINAL_SCROLL = Element.prototype.scrollIntoView;
const ORIGINAL_CLIPBOARD = Object.getOwnPropertyDescriptor(navigator, "clipboard");

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn() as unknown as typeof Element.prototype.scrollIntoView;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.getSelection()?.removeAllRanges();
  if (HAD_SCROLL) Element.prototype.scrollIntoView = ORIGINAL_SCROLL;
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  Reflect.deleteProperty(window, "matchMedia");
  if (ORIGINAL_CLIPBOARD) Object.defineProperty(navigator, "clipboard", ORIGINAL_CLIPBOARD);
  else Reflect.deleteProperty(navigator, "clipboard");
});

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, writable: true, value });
}

// \s* because dom-accessibility-api drops the leading space of the sr-only span; browsers keep it.
const OPENS = /\s*\(opens in a new tab\)$/;

function expectNewTab(link: HTMLElement, href: string) {
  expect(link.getAttribute("href")).toBe(href);
  expect(link.getAttribute("target")).toBe("_blank");
  const rel = link.getAttribute("rel") ?? "";
  expect(rel).toContain("noopener");
  expect(rel).toContain("noreferrer");
}

describe("ContactSection", () => {
  it("is the #contact region labelled by its h2", () => {
    const { container } = render(<ContactSection />);
    const section = container.querySelector("section#contact");
    expect(section).not.toBeNull();
    const heading = screen.getByRole("heading", { level: 2, name: "Questions, ideas, or feedback?" });
    expect(screen.getByRole("region", { name: "Questions, ideas, or feedback?" })).toBe(section);
    expect(section?.getAttribute("aria-labelledby")).toBe(heading.id);
  });

  it("links the email address with mailto, in the link's accessible name, without a new tab", () => {
    render(<ContactSection />);
    const link = screen.getByRole("link", { name: new RegExp(CONTACT_EMAIL.replace(".", "\\.")) });
    expect(link.getAttribute("href")).toBe("mailto:loemdevid10@gmail.com");
    expect(link.getAttribute("href")).toBe(MAILTO_HREF);
    expect(link.getAttribute("target")).toBeNull();
  });

  it("opens LinkedIn and GitHub safely in a new tab and says so", () => {
    render(<ContactSection />);
    const linkedin = screen.getByRole("link", { name: /^LinkedIn/ });
    const github = screen.getByRole("link", { name: /^GitHub/ });
    expectNewTab(linkedin, LINKEDIN_URL);
    expectNewTab(github, GITHUB_URL);
    expect(linkedin.getAttribute("href")).toBe("https://www.linkedin.com/in/devid-loem");
    for (const link of [linkedin, github]) {
      expect(link.textContent).toMatch(OPENS);
      expect(within(link).getByText(/opens in a new tab/).className).toContain("sr-only");
    }
  });

  it("hides every svg from assistive tech", () => {
    const { container } = render(<ContactSection />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    svgs.forEach((svg) => expect(svg.getAttribute("aria-hidden") === "true" || svg.closest('[aria-hidden="true"]') !== null).toBe(true));
  });

  it("has a polite status region that starts empty", () => {
    render(<ContactSection />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("");
  });

  describe("Copy email", () => {
    it("writes the address to the clipboard, says Copied, then clears the message", async () => {
      vi.useFakeTimers();
      const writeText = vi.fn().mockResolvedValue(undefined);
      setClipboard({ writeText });
      render(<ContactSection />);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy email" }));
      });
      expect(writeText).toHaveBeenCalledWith(CONTACT_EMAIL);
      expect(screen.getByRole("status").textContent).toBe("Copied");
      act(() => {
        vi.advanceTimersByTime(COPIED_FEEDBACK_MS - 1);
      });
      expect(screen.getByRole("status").textContent).toBe("Copied");
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole("status").textContent).toBe("");
    });

    it("restarts the clear timer on a second copy", async () => {
      vi.useFakeTimers();
      setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
      render(<ContactSection />);
      const click = () =>
        act(async () => {
          fireEvent.click(screen.getByRole("button", { name: "Copy email" }));
        });
      await click();
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      await click();
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(screen.getByRole("status").textContent).toBe("Copied");
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByRole("status").textContent).toBe("");
    });

    it("selects the address and says so when there is no clipboard", async () => {
      setClipboard(undefined);
      render(<ContactSection />);
      // fireEvent, not userEvent: userEvent.setup() installs its own working clipboard stub.
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy email" }));
      });
      expect(window.getSelection()?.toString()).toBe(CONTACT_EMAIL);
      expect(screen.getByRole("status").textContent).toBe(EMAIL_COPY_MESSAGES.copy_selected);
      expect(screen.getByRole("status").textContent).toMatch(/email address is selected/);
    });

    it("selects the address and says so when the write is rejected, and does not auto-clear", async () => {
      vi.useFakeTimers();
      const writeText = vi.fn().mockRejectedValue(new Error("denied"));
      setClipboard({ writeText });
      render(<ContactSection />);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy email" }));
      });
      expect(writeText).toHaveBeenCalledWith(CONTACT_EMAIL);
      expect(window.getSelection()?.toString()).toBe(CONTACT_EMAIL);
      expect(screen.getByRole("status").textContent).toMatch(/email address is selected/);
      act(() => {
        vi.advanceTimersByTime(COPIED_FEEDBACK_MS * 5);
      });
      expect(screen.getByRole("status").textContent).toMatch(/email address is selected/);
    });

    it("does not set state after unmounting while the write is pending", async () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      let resolve: () => void = () => {};
      setClipboard({ writeText: vi.fn(() => new Promise<void>((r) => (resolve = r))) });
      const { unmount } = render(<ContactSection />);
      fireEvent.click(screen.getByRole("button", { name: "Copy email" }));
      unmount();
      await act(async () => resolve());
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });
  });
});

describe("page: Contact section and links", () => {
  function renderPage() {
    return render(
      <>
        <SiteHeader />
        <Home />
        <SiteFooter />
      </>,
    );
  }

  it("has #contact on the setup step", () => {
    const { container } = renderPage();
    expect(screen.getByRole("button", { name: "Generate prompt" })).toBeTruthy();
    expect(container.querySelector("section#contact")).not.toBeNull();
    expect(container.querySelectorAll("#contact")).toHaveLength(1);
  });

  it("keeps #contact on the prompt step", async () => {
    const { container } = renderPage();
    await userEvent.setup().click(screen.getByRole("button", { name: "Generate prompt" }));
    await screen.findByRole("heading", { level: 1, name: /Your GATEKEEPER_PROMPT\.md is ready/ });
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
    expect(container.querySelector("section#contact")).not.toBeNull();
    expect(screen.getByRole("region", { name: "Questions, ideas, or feedback?" })).toBeTruthy();
  });

  it("the Main nav Contact link points at /#contact and does not leave the prompt step", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Generate prompt" }));
    await screen.findByRole("heading", { level: 1, name: /Your GATEKEEPER_PROMPT\.md is ready/ });
    const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Contact" });
    expect(link.getAttribute("href")).toMatch(/#contact$/);
    await user.click(link);
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: /Your GATEKEEPER_PROMPT\.md is ready/ })).toBeTruthy();
  });

  it("the Main nav lists How it works, Start setup, FAQ, Contact", () => {
    renderPage();
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    expect(nav.getAllByRole("link").map((a) => a.textContent)).toEqual(["How it works", "Start setup", "FAQ", "Contact"]);
  });
});

describe("SiteFooter Contact column", () => {
  it("has a Contact h2 with an Email mailto link and a LinkedIn new-tab link", () => {
    render(<SiteFooter />);
    const nav = within(screen.getByRole("navigation", { name: "Footer" }));
    const heading = nav.getByRole("heading", { level: 2, name: "Contact" });
    const column = heading.parentElement as HTMLElement;
    const email = within(column).getByRole("link", { name: "Email" });
    expect(email.getAttribute("href")).toBe("mailto:loemdevid10@gmail.com");
    expect(email.getAttribute("target")).toBeNull();
    const linkedin = within(column).getByRole("link", { name: /^LinkedIn\s*\(opens in a new tab\)$/ });
    expectNewTab(linkedin, LINKEDIN_URL);
    expect(within(column).getAllByRole("link")).toHaveLength(2);
  });

  it("hides the footer Contact icons from assistive tech", () => {
    render(<SiteFooter />);
    const column = screen.getByRole("heading", { level: 2, name: "Contact" }).parentElement as HTMLElement;
    column.querySelectorAll("svg").forEach((svg) => expect(svg.getAttribute("aria-hidden")).toBe("true"));
  });
});
