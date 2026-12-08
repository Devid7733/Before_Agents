// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import Home from "@/app/page";
import { FAQ_ITEMS, FaqSection } from "./FaqSection";

afterEach(cleanup);

describe("FaqSection", () => {
  it("is the #faq region labelled by its h2 heading", () => {
    const { container } = render(<FaqSection />);
    const section = container.querySelector("section#faq");
    expect(section).not.toBeNull();
    const heading = screen.getByRole("heading", { level: 2, name: "Before you start" });
    expect(screen.getByRole("region", { name: "Before you start" })).toBe(section);
    expect(section?.getAttribute("aria-labelledby")).toBe(heading.id);
  });

  it("renders 4 collapsed questions by default with balanced inline-code backticks", () => {
    render(<FaqSection />);
    expect(FAQ_ITEMS).toHaveLength(4);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);

    for (const [i, item] of FAQ_ITEMS.entries()) {
      expect((item.answer.match(/`/g) ?? []).length % 2).toBe(0);
      const button = buttons[i];
      expect(button.textContent).toBe(item.question);
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(button.getAttribute("data-state")).toBe("closed");
      expect(screen.queryByText(/Both\. Pick|In Coding agent mode|No\. Before_Agents|It targets Claude Code/)).toBeNull();
    }
  });

  it("toggles answers open and closed independently, formatting inline code", async () => {
    const user = userEvent.setup();
    render(<FaqSection />);

    const first = screen.getByRole("button", { name: FAQ_ITEMS[0].question });
    const fourth = screen.getByRole("button", { name: FAQ_ITEMS[3].question });

    await user.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    const firstPanel = document.getElementById(first.getAttribute("aria-controls")!)!;
    expect(firstPanel).not.toBeNull();
    expect(firstPanel.hasAttribute("hidden")).toBe(false);
    expect(firstPanel.textContent).not.toContain("`");
    expect(within(firstPanel).getByText("GATEKEEPER_PROMPT.md").tagName).toBe("CODE");

    await user.click(fourth);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(fourth.getAttribute("aria-expanded")).toBe("true");
    const fourthPanel = document.getElementById(fourth.getAttribute("aria-controls")!)!;
    expect(fourthPanel).not.toBeNull();
    expect(fourthPanel.hasAttribute("hidden")).toBe(false);
    expect(fourthPanel.textContent).toContain("Claude Code, OpenAI Codex, and Google Antigravity");

    await user.click(first);
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(first.getAttribute("data-state")).toBe("closed");
    expect(fourth.getAttribute("aria-expanded")).toBe("true");
  });

  it("hides decorative chevron SVGs from assistive tech", () => {
    const { container } = render(<FaqSection />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(4);
    svgs.forEach((svg) => expect(svg.getAttribute("aria-hidden")).toBe("true"));
  });
});

describe("page placement of #faq", () => {
  it("sits below #setup and above #contact on the setup step, and hides on the prompt step", async () => {
    const user = userEvent.setup();
    const { container } = render(<Home />);

    const setup = container.querySelector("section#setup") as HTMLElement;
    const faq = container.querySelector("section#faq") as HTMLElement;
    const contact = container.querySelector("section#contact") as HTMLElement;

    expect(setup).not.toBeNull();
    expect(faq).not.toBeNull();
    expect(contact).not.toBeNull();
    expect(setup.compareDocumentPosition(faq) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(faq.compareDocumentPosition(contact) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Generate prompt" }));
    await screen.findByRole("heading", { level: 1, name: /GATEKEEPER_PROMPT\.md is ready/ });
    expect(container.querySelector("section#faq")).toBeNull();
    expect(container.querySelector("section#contact")).not.toBeNull();
  });
});
