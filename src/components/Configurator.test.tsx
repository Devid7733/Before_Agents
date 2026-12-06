// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Configurator } from "./Configurator";

const NOTES = "Internal admin dashboard for the ops team";
const ORIGINAL_CLIPBOARD = Object.getOwnPropertyDescriptor(window.navigator, "clipboard");

function setClipboard(value: unknown) {
  Object.defineProperty(window.navigator, "clipboard", { value, configurable: true, writable: true });
}

function setup() {
  return userEvent.setup();
}

async function generate(user: ReturnType<typeof setup>) {
  await user.click(screen.getByRole("button", { name: "Generate prompt" }));
}

// user-event hangs under fake timers, so those tests click with fireEvent and flush the async copy handler.
async function clickSync(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

const promptPre = () => screen.getByLabelText("GATEKEEPER_PROMPT.md preview");
const statusRegion = () => screen.getByRole("status");

beforeEach(() => {
  setClipboard(undefined);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (ORIGINAL_CLIPBOARD) Object.defineProperty(window.navigator, "clipboard", ORIGINAL_CLIPBOARD);
  else delete (window.navigator as unknown as Record<string, unknown>).clipboard;
  delete (URL as unknown as Record<string, unknown>).createObjectURL;
  delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
  window.getSelection()?.removeAllRanges();
});

describe("Configurator setup → prompt flow", () => {
  it("carries the chosen topology, agent mode and notes into the generated prompt", async () => {
    const user = setup();
    render(<Configurator />);

    await user.click(screen.getByLabelText("Frontend"));
    await user.click(screen.getByLabelText("Claude Code"));
    await user.type(screen.getByLabelText(/Project notes/), NOTES);
    await generate(user);

    const text = promptPre().textContent ?? "";
    expect(text).toContain("- **Project Topology:** Frontend");
    expect(text).toContain("- **Target Agent Mode:** Claude Code");
    expect(text).toContain(NOTES);

    const summary = screen.getByRole("list", { name: "Setup:" });
    expect(summary.textContent).toContain("Frontend");
    expect(summary.textContent).toContain("Claude Code");
    expect(summary.textContent).toContain("Project notes added");
    expect(screen.queryByRole("button", { name: "Generate prompt" })).toBeNull();
  });

  it("keeps the choices and notes when returning via Edit setup", async () => {
    const user = setup();
    render(<Configurator />);

    await user.click(screen.getByLabelText("Backend"));
    await user.click(screen.getByLabelText("OpenAI Codex"));
    await user.type(screen.getByLabelText(/Project notes/), NOTES);
    await generate(user);
    await user.click(screen.getByRole("button", { name: "Edit setup" }));

    expect((screen.getByLabelText("Backend") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("OpenAI Codex") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText(/Project notes/) as HTMLTextAreaElement).value).toBe(NOTES);

    await generate(user);
    expect(promptPre().textContent).toContain("- **Project Topology:** Backend");
  });
});

describe("PromptView export actions", () => {
  it("renders an empty polite status region on first render", async () => {
    const user = setup();
    render(<Configurator />);
    await generate(user);

    const region = statusRegion();
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
    expect(screen.getByRole("button", { name: "Copy prompt" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download .md" })).toBeTruthy();
  });

  it("copies the full prompt, shows Copied, and clears it after 2 seconds", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    render(<Configurator />);
    await clickSync("Generate prompt");

    await clickSync("Copy prompt");
    expect(writeText).toHaveBeenCalledWith(promptPre().textContent);
    expect(statusRegion().textContent).toBe("Copied");

    await act(async () => {
      vi.advanceTimersByTime(1999);
    });
    expect(statusRegion().textContent).toBe("Copied");
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(statusRegion().textContent).toBe("");
  });

  it("restarts the Copied timer on repeat clicks", async () => {
    vi.useFakeTimers();
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    render(<Configurator />);
    await clickSync("Generate prompt");

    await clickSync("Copy prompt");
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    await clickSync("Copy prompt");
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(statusRegion().textContent).toBe("Copied");
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(statusRegion().textContent).toBe("");
  });

  it.each([
    ["writeText rejects", () => ({ writeText: vi.fn().mockRejectedValue(new Error("denied")) })],
    ["the clipboard is missing", () => undefined],
  ])("falls back to selecting the prompt when %s", async (_label, makeClipboard) => {
    const user = setup(); // user-event installs a clipboard stub; override it afterwards
    setClipboard(makeClipboard());
    render(<Configurator />);
    await generate(user);

    await user.click(screen.getByRole("button", { name: "Copy prompt" }));

    expect(statusRegion().textContent).toBe(
      "Couldn't copy automatically. The prompt is selected: press Ctrl+C (⌘C on Mac) to copy it.",
    );
    const pre = promptPre();
    expect(document.activeElement).toBe(pre);
    expect(window.getSelection()?.toString()).toBe(pre.textContent);
    expect(pre.textContent).toContain("- **Project Topology:**");
  });

  it("downloads GATEKEEPER_PROMPT.md through an object URL and shows no message", async () => {
    const createObjectURL = vi.fn().mockReturnValue("blob:test");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    const user = setup();
    render(<Configurator />);
    await generate(user);

    await user.click(screen.getByRole("button", { name: "Download .md" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("text/markdown;charset=utf-8");
    expect(await blob.text()).toBe(promptPre().textContent);
    expect(downloads).toEqual(["GATEKEEPER_PROMPT.md"]);
    expect(statusRegion().textContent).toBe("");
  });

  it("shows the failure message when the download cannot start, and a later success clears it", async () => {
    // jsdom has no URL.createObjectURL, so the download fails by default.
    const user = setup();
    render(<Configurator />);
    await generate(user);

    await user.click(screen.getByRole("button", { name: "Download .md" }));
    expect(statusRegion().textContent).toBe("Couldn't start the download. You can still copy the prompt.");

    Object.assign(URL, { createObjectURL: vi.fn().mockReturnValue("blob:ok"), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    await user.click(screen.getByRole("button", { name: "Download .md" }));
    expect(statusRegion().textContent).toBe("");
  });
});
