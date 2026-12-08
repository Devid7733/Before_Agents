// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it } from "vitest";
import { PROJECT_NOTES_MAX_LENGTH } from "@/lib/config";
import { Configurator } from "./Configurator";
import { Toaster } from "./ui/sonner";

afterEach(() => {
  toast.dismiss();
  cleanup();
});

describe("Prompt creation toast (Sonner)", () => {
  it("shows a loading button and blue loading toast that transitions to a green top-right success toast", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Configurator />
        <Toaster />
      </>,
    );

    expect(screen.queryByText("GATEKEEPER_PROMPT.md is ready")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Generate prompt" }));

    const generatingBtn = screen.getByRole("button", { name: "Generating..." }) as HTMLButtonElement;
    expect(generatingBtn.disabled).toBe(true);
    expect(generatingBtn.getAttribute("aria-busy")).toBe("true");

    const loadingTitle = await screen.findByText("Generating GATEKEEPER_PROMPT.md...");
    const loadingToast = loadingTitle.closest("[data-sonner-toast]") as HTMLElement;
    expect(loadingToast).not.toBeNull();
    expect(loadingToast.getAttribute("data-type")).toBe("loading");
    expect(loadingToast.querySelector("[data-icon] span")?.className).toContain("bg-blue-500");

    const title = await screen.findByText("GATEKEEPER_PROMPT.md is ready");
    const toastEl = title.closest("[data-sonner-toast]") as HTMLElement;
    const toasterEl = title.closest("[data-sonner-toaster]") as HTMLElement;

    expect(toastEl).not.toBeNull();
    expect(toastEl.getAttribute("data-type")).toBe("success");
    expect(toastEl.querySelector("[data-icon] span")?.className).toContain("bg-emerald-500");
    expect(toastEl.querySelector("[data-close-button]")).not.toBeNull();
    expect(toasterEl.getAttribute("data-y-position")).toBe("top");
    expect(toasterEl.getAttribute("data-x-position")).toBe("right");
    expect(toastEl.textContent).toContain("Paste it as the first message to your coding agent, in your repository.");
  });

  it("does not show a toast when generation is blocked by Project notes validation", async () => {
    render(
      <>
        <Configurator />
        <Toaster />
      </>,
    );

    const textarea = screen.getByLabelText(/Project notes/) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "x".repeat(PROJECT_NOTES_MAX_LENGTH + 1) } });
    fireEvent.submit(textarea.form!);

    await waitFor(() => {
      expect(screen.queryByText("Generating GATEKEEPER_PROMPT.md...")).toBeNull();
      expect(screen.queryByText("GATEKEEPER_PROMPT.md is ready")).toBeNull();
    });
  });
});
