// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { buildGatekeeperPrompt } from "@/lib/gatekeeper-prompt";
import { SETUP_SECTION_ID } from "@/lib/site-paths";
import { Configurator } from "./Configurator";

afterEach(cleanup);

describe("setup step landing", () => {
  it("links every Start setup (hero and How it works) to the setup section that holds the form", () => {
    const { container } = render(<Configurator />);
    const links = screen.getAllByRole("link", { name: "Start setup" });
    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => expect(link.getAttribute("href")).toBe(`#${SETUP_SECTION_ID}`));
    const section = container.querySelector(`#${SETUP_SECTION_ID}`) as HTMLElement | null;
    expect(section).not.toBeNull();
    expect(within(section!).getByRole("button", { name: "Generate prompt" })).toBeTruthy();
  });

  it("has exactly one h1 on the setup step", () => {
    render(<Configurator />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe("Plan and lock your specs before your agent writes code.");
  });

  it("has exactly one h1 on the prompt step", async () => {
    render(<Configurator />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Generate prompt" }));
    await screen.findByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ });
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe("Your GATEKEEPER_PROMPT.md is ready");
  });

  it("says the prompt is for an AI chat or coding agent", () => {
    const { container } = render(<Configurator />);
    const lede = container.querySelector("h1 + p");
    expect(lede?.textContent).toContain("to paste into any AI chat or coding agent");
  });

  it("lists the target files in How it works step 3", async () => {
    render(<Configurator />);
    await userEvent.setup().click(screen.getByRole("tab", { name: "Answer until every doc is READY" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByText("START.md").length).toBeGreaterThan(0);
    expect(within(panel).getAllByText("AGENTS_SETUP.md").length).toBeGreaterThan(0);
  });
});

describe("prompt agent-mode label", () => {
  it("still uses the long multi-agent label", () => {
    expect(buildGatekeeperPrompt({ agentMode: "multi-agent" })).toContain(
      "- **Target Agent Mode:** Multi-Agent (Claude Code, OpenAI Codex, Google Antigravity)",
    );
  });
});
