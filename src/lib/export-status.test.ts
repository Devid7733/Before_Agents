import { describe, expect, it } from "vitest";
import {
  COPIED_FEEDBACK_MS,
  copyStatus,
  downloadStatus,
  EMAIL_COPY_MESSAGES,
  emailCopyStatus,
  EXPORT_STATUS_MESSAGES,
} from "./export-status";

describe("export status", () => {
  it("keeps the 'Copied' feedback at 2 seconds", () => {
    expect(COPIED_FEEDBACK_MS).toBe(2000);
  });

  it("has the exact user-facing messages", () => {
    expect(EXPORT_STATUS_MESSAGES).toEqual({
      copied: "Copied",
      copy_selected: "Couldn't copy automatically. The prompt is selected: press Ctrl+C (⌘C on Mac) to copy it.",
      copy_manual: "Couldn't copy automatically. Select the prompt text and copy it manually.",
      download_failed: "Couldn't start the download. You can still copy the prompt.",
    });
  });

  describe("copyStatus", () => {
    it("reports copied on success, regardless of selection", () => {
      expect(copyStatus({ ok: true }, false)).toEqual({ kind: "copied", message: "Copied" });
      expect(copyStatus({ ok: true }, true)).toEqual({ kind: "copied", message: "Copied" });
    });

    it("tells the user the prompt is selected when the fallback selected it", () => {
      expect(copyStatus({ ok: false, reason: "clipboard_unavailable" }, true)).toEqual({
        kind: "copy_selected",
        message: "Couldn't copy automatically. The prompt is selected: press Ctrl+C (⌘C on Mac) to copy it.",
      });
    });

    it("asks the user to select manually when selection is unavailable", () => {
      expect(copyStatus({ ok: false, reason: "clipboard_unavailable" }, false)).toEqual({
        kind: "copy_manual",
        message: "Couldn't copy automatically. Select the prompt text and copy it manually.",
      });
    });
  });

  describe("downloadStatus", () => {
    it("returns null on success", () => {
      expect(downloadStatus({ ok: true })).toBeNull();
    });

    it("returns the failure message on failure", () => {
      expect(downloadStatus({ ok: false, reason: "download_failed" })).toEqual({
        kind: "download_failed",
        message: "Couldn't start the download. You can still copy the prompt.",
      });
    });
  });

  describe("emailCopyStatus", () => {
    it("has the exact email messages", () => {
      expect(EMAIL_COPY_MESSAGES).toEqual({
        copied: "Copied",
        copy_selected: "Couldn't copy automatically. The email address is selected: press Ctrl+C (⌘C on Mac) to copy it.",
        copy_manual: "Couldn't copy automatically. Select the email address and copy it manually.",
      });
    });

    it("reports copied on success, regardless of selection", () => {
      expect(emailCopyStatus({ ok: true }, false)).toEqual({ kind: "copied", message: "Copied" });
      expect(emailCopyStatus({ ok: true }, true)).toEqual({ kind: "copied", message: "Copied" });
    });

    it("says the address is selected when the fallback selected it", () => {
      expect(emailCopyStatus({ ok: false, reason: "clipboard_unavailable" }, true)).toEqual({
        kind: "copy_selected",
        message: EMAIL_COPY_MESSAGES.copy_selected,
      });
    });

    it("asks for a manual copy when selection is unavailable", () => {
      expect(emailCopyStatus({ ok: false, reason: "clipboard_unavailable" }, false)).toEqual({
        kind: "copy_manual",
        message: EMAIL_COPY_MESSAGES.copy_manual,
      });
    });

    it("keeps the copied text equal to the prompt's, and says email (not prompt) when it fails", () => {
      expect(EMAIL_COPY_MESSAGES.copied).toBe(EXPORT_STATUS_MESSAGES.copied);
      expect(EMAIL_COPY_MESSAGES.copy_selected).not.toMatch(/prompt/);
      expect(EMAIL_COPY_MESSAGES.copy_manual).not.toMatch(/prompt/);
    });
  });
});
