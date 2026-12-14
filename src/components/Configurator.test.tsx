// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PASTE_TARGET_STEPS, PROJECT_NOTES_MAX_LENGTH } from "@/lib/config";
import { Configurator, GENERATE_DELAY_MS } from "./Configurator";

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
  await screen.findByLabelText("GATEKEEPER_PROMPT.md preview");
}

// user-event hangs under fake timers, so those tests click with fireEvent and flush the async copy handler.
async function clickSync(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

async function generateWithFakeTimers() {
  await clickSync("Generate prompt");
  await act(async () => {
    vi.advanceTimersByTime(GENERATE_DELAY_MS);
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
  it("describes how notes are shared when using the Project notes field", () => {
    render(<Configurator />);

    screen.getByRole("textbox", {
      name: /Project notes/,
      description: /included in the prompt you share with your AI tool/,
    });
  });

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

    const summary = screen.getByRole("region", { name: "Setup" });
    expect(summary.textContent).toContain("Frontend");
    expect(summary.textContent).toContain("Claude Code");
    expect(summary.textContent).toContain("Added");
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

    expect(screen.getByLabelText("Backend").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByLabelText("OpenAI Codex").getAttribute("aria-checked")).toBe("true");
    expect((screen.getByLabelText(/Project notes/) as HTMLTextAreaElement).value).toBe(NOTES);

    await generate(user);
    expect(promptPre().textContent).toContain("- **Project Topology:** Backend");
  });

  it("shows a brief Generating... state, prevents double submit, and cleans up timer on unmount", async () => {
    vi.useFakeTimers();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<Configurator />);

    const form = screen.getByRole("button", { name: "Generate prompt" }).closest("form")!;
    await clickSync("Generate prompt");

    const loadingBtn = screen.getByRole("button", { name: "Generating..." }) as HTMLButtonElement;
    expect(loadingBtn.disabled).toBe(true);
    expect(loadingBtn.getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByLabelText("GATEKEEPER_PROMPT.md preview")).toBeNull();

    // Repeated submit while generating is ignored.
    fireEvent.submit(form);
    expect(screen.getByRole("button", { name: "Generating..." })).toBeTruthy();

    // Unmounting before completion clears the pending timer without React warnings.
    unmount();
    await act(async () => {
      vi.advanceTimersByTime(GENERATE_DELAY_MS);
    });
    expect(error).not.toHaveBeenCalled();
  });
});

describe("Target agent setup help disclosures", () => {
  it("toggles inline overviews and setup paths independently without changing selection", async () => {
    const user = setup();
    render(<Configurator />);

    const agentGroup = screen.getByRole("group", { name: "Target agent setup" });
    const modeGroup = screen.getByRole("group", { name: "Project mode" });
    const structureGroup = screen.getByRole("group", { name: "Project structure" });
    const pasteGroup = screen.getByRole("group", { name: "Where will you paste the prompt?" });

    expect(within(modeGroup).queryByRole("button")).toBeNull();
    expect(within(structureGroup).queryByRole("button")).toBeNull();
    expect(within(pasteGroup).queryByRole("button")).toBeNull();

    const multiRadio = within(agentGroup).getByRole("radio", { name: "Multi-Agent" });
    expect(multiRadio.getAttribute("aria-checked")).toBe("true");

    for (const label of ["Multi-Agent", "Claude Code", "OpenAI Codex", "Google Antigravity"]) {
      const btn = within(agentGroup).getByRole("button", { name: `About ${label}` });
      expect(btn.getAttribute("aria-expanded")).toBe("false");
    }

    const claudeHelpBtn = within(agentGroup).getByRole("button", { name: "About Claude Code" });
    const codexHelpBtn = within(agentGroup).getByRole("button", { name: "About OpenAI Codex" });

    await user.click(claudeHelpBtn);
    expect(claudeHelpBtn.getAttribute("aria-expanded")).toBe("true");
    expect(multiRadio.getAttribute("aria-checked")).toBe("true");
    expect(within(agentGroup).getByText(/Targets Anthropic Claude Code only/)).toBeTruthy();
    expect(within(agentGroup).getByText(".claude/rules/")).toBeTruthy();

    await user.click(codexHelpBtn);
    expect(claudeHelpBtn.getAttribute("aria-expanded")).toBe("true");
    expect(codexHelpBtn.getAttribute("aria-expanded")).toBe("true");
    expect(multiRadio.getAttribute("aria-checked")).toBe("true");
    expect(within(agentGroup).getByText(".codex/config.toml")).toBeTruthy();

    await user.click(claudeHelpBtn);
    expect(claudeHelpBtn.getAttribute("aria-expanded")).toBe("false");
    expect(within(agentGroup).queryByText(".claude/rules/")).toBeNull();
    expect(within(agentGroup).getByText(".codex/config.toml")).toBeTruthy();
  });

  it("works in Existing project mode as well", async () => {
    const user = setup();
    render(<Configurator />);

    await user.click(screen.getByRole("radio", { name: "Existing project" }));
    const agentGroup = screen.getByRole("group", { name: "Target agent setup" });
    const antigravityBtn = within(agentGroup).getByRole("button", { name: "About Google Antigravity" });

    await user.click(antigravityBtn);
    expect(antigravityBtn.getAttribute("aria-expanded")).toBe("true");
    expect(within(agentGroup).getByText(".agents/hooks.json")).toBeTruthy();
    expect(within(agentGroup).getByRole("radio", { name: "Multi-Agent" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("Existing project", () => {
  it("switches by keyboard, keeps the selected tools and notes and restores the new project structure", async () => {
    const user = setup();
    render(<Configurator />);
    const radio = (name: string) => screen.getByRole("radio", { name });
    await user.click(radio("Backend"));
    await user.click(radio("OpenAI Codex"));
    await user.type(screen.getByLabelText(/Project notes/), NOTES);
    await user.click(radio("New project"));
    // Radix moves focus on a timer and selects the focused radio while the arrow is down.
    await user.keyboard("{ArrowRight>}");
    await waitFor(() => expect(document.activeElement).toBe(radio("Existing project")));
    await user.keyboard("{/ArrowRight}");
    expect(radio("Existing project").getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByRole("group", { name: "Project structure" })).toBeNull();
    screen.getByText("Existing project · OpenAI Codex · Coding agent");
    await generate(user);

    const text = promptPre().textContent;
    expect(text).toContain("Apply these harness changes?");
    expect(text).toContain(NOTES);
    expect(text).not.toContain("Backend");
    const summary = within(screen.getByRole("region", { name: "Setup" }));
    summary.getByText("Existing project");
    summary.getByText("Automatic detection");
    const steps = screen.getByRole("region", { name: "What happens next" }).textContent;
    expect(steps).toContain("docs/AGENTS_SETUP.md");
    expect(steps).not.toContain("START.md");

    await user.click(screen.getByRole("button", { name: "Edit setup" }));
    expect(radio("Existing project").getAttribute("aria-checked")).toBe("true");
    await user.click(radio("New project"));
    expect(radio("Backend").getAttribute("aria-checked")).toBe("true");
    expect(radio("OpenAI Codex").getAttribute("aria-checked")).toBe("true");
    expect((screen.getByLabelText(/Project notes/) as HTMLTextAreaElement).value).toBe(NOTES);
    await generate(user);
    expect(promptPre().textContent).toContain("Project Topology:** Backend");
    expectNextSteps("coding-agent");
  });

  it("copies and downloads the preview with manual chat steps and no setup runner", async () => {
    const user = setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const createObjectURL = vi.fn().mockReturnValue("blob:test");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<Configurator />);
    await user.click(screen.getByRole("radio", { name: "Existing project" }));
    await user.click(screen.getByRole("radio", { name: "AI chat" }));
    await generate(user);
    const text = promptPre().textContent;
    expect(text).toContain("Generate these files and patches?");
    const steps = screen.getByRole("region", { name: "What happens next" }).textContent;
    expect(steps).toContain("manually");
    expect(steps).not.toContain("START.md");
    await user.click(screen.getByRole("button", { name: "Copy prompt" }));
    expect(writeText).toHaveBeenCalledWith(text);
    await user.click(screen.getByRole("button", { name: "Download .md" }));
    expect(await (createObjectURL.mock.calls[0][0] as Blob).text()).toBe(text);
  });
});

describe("Project notes validation", () => {
  it("shows a live character counter out of 3,000 and allows notes up to the limit", async () => {
    render(<Configurator />);
    const textarea = screen.getByLabelText(/Project notes/) as HTMLTextAreaElement;
    const generateBtn = screen.getByRole("button", { name: "Generate prompt" }) as HTMLButtonElement;

    expect(screen.getByText("0 / 3,000 characters")).toBeTruthy();
    expect(textarea.getAttribute("aria-invalid")).toBeNull();
    expect(generateBtn.disabled).toBe(false);

    const exact = "x".repeat(PROJECT_NOTES_MAX_LENGTH);
    fireEvent.change(textarea, { target: { value: exact } });

    expect(screen.getByText("3,000 / 3,000 characters")).toBeTruthy();
    expect(textarea.getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText(/Shorten your notes/)).toBeNull();
    expect(generateBtn.disabled).toBe(false);

    fireEvent.click(generateBtn);
    expect((await screen.findByLabelText("GATEKEEPER_PROMPT.md preview")).textContent).toContain(exact);
  });

  it("preserves pasted text over 3,000 characters, shows the excess count, and blocks generation until trimmed", async () => {
    render(<Configurator />);
    const textarea = screen.getByLabelText(/Project notes/) as HTMLTextAreaElement;
    const generateBtn = screen.getByRole("button", { name: "Generate prompt" }) as HTMLButtonElement;

    const oneOver = "a".repeat(PROJECT_NOTES_MAX_LENGTH + 1);
    fireEvent.change(textarea, { target: { value: oneOver } });

    expect(textarea.value).toBe(oneOver);
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("3,001 / 3,000 characters")).toBeTruthy();
    expect(
      screen.getByText("Shorten your notes by 1 character. Share the full brief during the AI interview."),
    ).toBeTruthy();
    expect(generateBtn.disabled).toBe(true);

    const manyOver = "b".repeat(PROJECT_NOTES_MAX_LENGTH + 240);
    fireEvent.change(textarea, { target: { value: manyOver } });
    expect(screen.getByText("3,240 / 3,000 characters")).toBeTruthy();
    expect(
      screen.getByText("Shorten your notes by 240 characters. Share the full brief during the AI interview."),
    ).toBeTruthy();

    // Even a programmatic form submit cannot advance while over the limit.
    fireEvent.submit(textarea.form!);
    expect(screen.queryByLabelText("GATEKEEPER_PROMPT.md preview")).toBeNull();

    // Trimming back within 3,000 characters clears the error and re-enables Generate prompt.
    const trimmed = "b".repeat(PROJECT_NOTES_MAX_LENGTH);
    fireEvent.change(textarea, { target: { value: trimmed } });
    expect(textarea.getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText(/Shorten your notes/)).toBeNull();
    expect(generateBtn.disabled).toBe(false);

    fireEvent.click(generateBtn);
    expect((await screen.findByLabelText("GATEKEEPER_PROMPT.md preview")).textContent).toContain(trimmed);
  });
});

const CHATBOT_LEDE = "Paste it into an AI chat, new or already discussing the project.";
const CODING_AGENT_LEDE = "Paste it as the first message to your coding agent, in your repository.";

function expectNextSteps(target: "chatbot" | "coding-agent") {
  const region = screen.getByRole("region", { name: "What happens next" });
  const items = within(region).getAllByRole("listitem");
  expect(items).toHaveLength(4);
  items.forEach((li, i) => {
    expect(li.textContent).toBe(PASTE_TARGET_STEPS[target][i].replaceAll("`", ""));
  });
  expect(region.textContent).not.toContain("`");
  expect(within(region).getAllByText("START.md").every((el) => el.tagName === "CODE")).toBe(true);
}

describe("paste target", () => {
  it("offers a Where-will-you-paste radio group with Coding agent selected by default and marked Recommended", () => {
    render(<Configurator />);
    const group = screen.getByRole("group", { name: "Where will you paste the prompt?" });
    const codingAgent = within(group).getByRole("radio", { name: "Coding agent" });
    const aiChat = within(group).getByRole("radio", { name: "AI chat" });
    expect(codingAgent.getAttribute("aria-checked")).toBe("true");
    expect(aiChat.getAttribute("aria-checked")).toBe("false");

    const describedByIds = (codingAgent.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    expect(describedByIds.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "Recommended",
      "In your repository; it writes the docs to disk itself",
    ]);
  });

  it("defaults to the Coding agent prompt, summary, next steps and lede", async () => {
    const user = setup();
    render(<Configurator />);
    await generate(user);

    const text = promptPre().textContent ?? "";
    expect(text).toContain("11. Until I approve the written files");
    expect(text).toContain("Do not execute `START.md` until I ask you to.");
    expect(text).not.toContain("fenced Markdown block");
    const setupRegion = screen.getByRole("region", { name: "Setup" });
    expect(within(setupRegion).getByText("Paste into").nextElementSibling?.textContent).toBe("Coding agent");
    expectNextSteps("coding-agent");
    expect(screen.getByText(CODING_AGENT_LEDE)).toBeTruthy();
  });

  it("switches the prompt, summary, next steps and lede for AI chat", async () => {
    const user = setup();
    render(<Configurator />);
    await user.click(screen.getByRole("radio", { name: "AI chat" }));
    await generate(user);

    const text = promptPre().textContent ?? "";
    expect(text).toContain("inside its own fenced Markdown block");
    expect(text).not.toContain("Do not execute `START.md`");
    const setupRegion = screen.getByRole("region", { name: "Setup" });
    expect(within(setupRegion).getByText("Paste into").nextElementSibling?.textContent).toBe("AI chat");
    expectNextSteps("chatbot");
    expect(screen.getByText(CHATBOT_LEDE)).toBeTruthy();
  });

  it("keeps AI chat selected through Edit setup and regenerates the same output", async () => {
    const user = setup();
    render(<Configurator />);
    await user.click(screen.getByRole("radio", { name: "AI chat" }));
    await generate(user);
    await user.click(screen.getByRole("button", { name: "Edit setup" }));

    expect(screen.getByRole("radio", { name: "AI chat" }).getAttribute("aria-checked")).toBe("true");
    await generate(user);
    expect(promptPre().textContent).toContain("inside its own fenced Markdown block");
    expect(screen.getByText(CHATBOT_LEDE)).toBeTruthy();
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
    await generateWithFakeTimers();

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
    await generateWithFakeTimers();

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
