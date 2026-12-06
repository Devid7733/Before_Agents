// Clipboard copy and client-side file download (docs/SCHEMA.md §4, docs/FLOWS.md Flows 1-3).
// Every function returns a typed result instead of throwing, so the UI can show feedback.

export type ExportFailureReason = "clipboard_unavailable" | "download_failed";
export type ExportResult = { ok: true } | { ok: false; reason: ExportFailureReason };

export const MARKDOWN_MIME = "text/markdown;charset=utf-8";

export interface ClipboardLike {
  writeText(text: string): Promise<void>;
}

function defaultClipboard(): ClipboardLike | undefined {
  return typeof navigator === "undefined" ? undefined : navigator.clipboard;
}

/** Copies text with the async Clipboard API. Missing API or a rejected write → `clipboard_unavailable`. */
export async function copyText(text: string, clipboard: ClipboardLike | undefined = defaultClipboard()): Promise<ExportResult> {
  if (!clipboard || typeof clipboard.writeText !== "function") {
    return { ok: false, reason: "clipboard_unavailable" };
  }
  try {
    await clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false, reason: "clipboard_unavailable" };
  }
}

export interface DownloadEnv {
  document: Document;
  URL: Pick<typeof URL, "createObjectURL" | "revokeObjectURL">;
  Blob: typeof Blob;
  /** Defers revoking the object URL until the download has started. */
  schedule: (callback: () => void) => void;
}

/** Saves `content` as a file through a temporary object URL and `<a download>`. Any failure → `download_failed`. */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = MARKDOWN_MIME,
  env: Partial<DownloadEnv> = {},
): ExportResult {
  try {
    const doc = env.document ?? (typeof document === "undefined" ? undefined : document);
    const urlApi = env.URL ?? (typeof URL === "undefined" ? undefined : URL);
    const BlobCtor = env.Blob ?? (typeof Blob === "undefined" ? undefined : Blob);
    const schedule = env.schedule ?? ((cb: () => void) => setTimeout(cb, 0));
    if (!doc?.body || !urlApi || typeof urlApi.createObjectURL !== "function" || !BlobCtor) {
      return { ok: false, reason: "download_failed" };
    }

    const href = urlApi.createObjectURL(new BlobCtor([content], { type: mimeType }));
    const link = doc.createElement("a");
    link.href = href;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    doc.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      schedule(() => urlApi.revokeObjectURL(href));
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "download_failed" };
  }
}

/** Selects all text inside `element` so the user can copy it manually (clipboard fallback). Returns false if selection is unavailable. */
export function selectElementText(element: Element): boolean {
  const doc = element.ownerDocument;
  const selection = doc.defaultView?.getSelection();
  if (!selection) return false;
  const range = doc.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}
