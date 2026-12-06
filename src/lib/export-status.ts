// Maps export results (src/lib/export.ts) to the status messages shown in the prompt view
// (docs/FLOWS.md Flow 1 step 5, Flow 2, Flow 3 "Clipboard Blocked by Browser").
import type { ExportResult } from "./export";

export type ExportStatusKind = "copied" | "copy_selected" | "copy_manual" | "download_failed";

export interface ExportStatus {
  kind: ExportStatusKind;
  message: string;
}

/** How long the transient "Copied" feedback stays visible. */
export const COPIED_FEEDBACK_MS = 2000;

export const EXPORT_STATUS_MESSAGES: Record<ExportStatusKind, string> = {
  copied: "Copied",
  copy_selected: "Couldn't copy automatically. The prompt is selected: press Ctrl+C (⌘C on Mac) to copy it.",
  copy_manual: "Couldn't copy automatically. Select the prompt text and copy it manually.",
  download_failed: "Couldn't start the download. You can still copy the prompt.",
};

const status = (kind: ExportStatusKind): ExportStatus => ({ kind, message: EXPORT_STATUS_MESSAGES[kind] });

/** Status after a copy attempt. `selected` = the fallback managed to select the prompt text. */
export function copyStatus(result: ExportResult, selected: boolean): ExportStatus {
  if (result.ok) return status("copied");
  return status(selected ? "copy_selected" : "copy_manual");
}

/** Messages for the Contact section's "Copy email" button (the same kinds as copying the prompt). */
export const EMAIL_COPY_MESSAGES: Record<"copied" | "copy_selected" | "copy_manual", string> = {
  copied: "Copied",
  copy_selected: "Couldn't copy automatically. The email address is selected: press Ctrl+C (⌘C on Mac) to copy it.",
  copy_manual: "Couldn't copy automatically. Select the email address and copy it manually.",
};

/** Status after copying the contact email. `selected` = the fallback managed to select the address. */
export function emailCopyStatus(result: ExportResult, selected: boolean): ExportStatus {
  const kind = result.ok ? "copied" : selected ? "copy_selected" : "copy_manual";
  return { kind, message: EMAIL_COPY_MESSAGES[kind] };
}

/** Status after a download attempt; `null` on success (the browser shows its own download UI). */
export function downloadStatus(result: ExportResult): ExportStatus | null {
  return result.ok ? null : status("download_failed");
}
