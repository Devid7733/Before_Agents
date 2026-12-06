import { describe, expect, it, vi } from "vitest";
import { copyText, downloadTextFile, MARKDOWN_MIME, selectElementText, type DownloadEnv } from "./export";

describe("copyText", () => {
  it("writes the text and reports success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await copyText("hello", { writeText })).toEqual({ ok: true });
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("reports clipboard_unavailable when the clipboard is missing", async () => {
    expect(await copyText("hello", undefined)).toEqual({ ok: false, reason: "clipboard_unavailable" });
  });

  it("reports clipboard_unavailable when writeText is not a function", async () => {
    const broken = {} as unknown as { writeText(text: string): Promise<void> };
    expect(await copyText("hello", broken)).toEqual({ ok: false, reason: "clipboard_unavailable" });
  });

  it("reports clipboard_unavailable when writeText rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    expect(await copyText("hello", { writeText })).toEqual({ ok: false, reason: "clipboard_unavailable" });
  });

  it("reports clipboard_unavailable when writeText throws synchronously", async () => {
    const writeText = vi.fn(() => {
      throw new Error("boom");
    });
    expect(await copyText("hello", { writeText })).toEqual({ ok: false, reason: "clipboard_unavailable" });
  });
});

function makeEnv(overrides: { click?: () => void; createObjectURL?: () => string } = {}) {
  const link = {
    href: "",
    download: "",
    rel: "",
    style: { display: "" },
    click: vi.fn(overrides.click ?? (() => undefined)),
    remove: vi.fn(),
  };
  const body = { appendChild: vi.fn() };
  const blobs: Array<{ parts: unknown[]; options: BlobPropertyBag | undefined }> = [];
  class FakeBlob {
    constructor(
      public parts: unknown[],
      public options?: BlobPropertyBag,
    ) {
      blobs.push({ parts, options });
    }
  }
  const createObjectURL = vi.fn(overrides.createObjectURL ?? (() => "blob:fake-url"));
  const revokeObjectURL = vi.fn();
  const scheduled: Array<() => void> = [];
  const env = {
    document: { body, createElement: vi.fn(() => link) } as unknown as Document,
    URL: { createObjectURL, revokeObjectURL },
    Blob: FakeBlob as unknown as typeof Blob,
    schedule: (cb: () => void) => scheduled.push(cb),
  } satisfies DownloadEnv;
  return { env, link, body, blobs, createObjectURL, revokeObjectURL, scheduled };
}

describe("downloadTextFile", () => {
  it("creates a Blob, clicks a download link with the filename, removes it and revokes the URL", () => {
    const t = makeEnv();
    expect(downloadTextFile("GATEKEEPER_PROMPT.md", "# body", undefined, t.env)).toEqual({ ok: true });

    expect(t.blobs).toEqual([{ parts: ["# body"], options: { type: MARKDOWN_MIME } }]);
    expect(t.createObjectURL).toHaveBeenCalledTimes(1);
    expect(t.link.href).toBe("blob:fake-url");
    expect(t.link.download).toBe("GATEKEEPER_PROMPT.md");
    expect(t.body.appendChild).toHaveBeenCalledWith(t.link);
    expect(t.link.click).toHaveBeenCalledTimes(1);
    expect(t.link.remove).toHaveBeenCalledTimes(1);

    // Revoke is deferred until the scheduler runs.
    expect(t.revokeObjectURL).not.toHaveBeenCalled();
    t.scheduled.forEach((cb) => cb());
    expect(t.revokeObjectURL).toHaveBeenCalledWith("blob:fake-url");
  });

  it("uses a custom MIME type", () => {
    const t = makeEnv();
    downloadTextFile("a.txt", "x", "text/plain", t.env);
    expect(t.blobs[0].options).toEqual({ type: "text/plain" });
  });

  it("returns download_failed when the document is unavailable", () => {
    const t = makeEnv();
    expect(downloadTextFile("a.md", "x", undefined, { ...t.env, document: {} as Document })).toEqual({
      ok: false,
      reason: "download_failed",
    });
  });

  it("returns download_failed when createObjectURL is missing", () => {
    const t = makeEnv();
    const env = { ...t.env, URL: {} as DownloadEnv["URL"] };
    expect(downloadTextFile("a.md", "x", undefined, env)).toEqual({ ok: false, reason: "download_failed" });
  });

  it("returns download_failed when createObjectURL throws", () => {
    const t = makeEnv({
      createObjectURL: () => {
        throw new Error("nope");
      },
    });
    expect(downloadTextFile("a.md", "x", undefined, t.env)).toEqual({ ok: false, reason: "download_failed" });
    expect(t.link.click).not.toHaveBeenCalled();
  });

  it("returns download_failed when click throws, still removing the link and revoking the URL", () => {
    const t = makeEnv({
      click: () => {
        throw new Error("blocked");
      },
    });
    expect(downloadTextFile("a.md", "x", undefined, t.env)).toEqual({ ok: false, reason: "download_failed" });
    expect(t.link.remove).toHaveBeenCalledTimes(1);
    t.scheduled.forEach((cb) => cb());
    expect(t.revokeObjectURL).toHaveBeenCalledWith("blob:fake-url");
  });
});

describe("selectElementText", () => {
  function makeElement(selection: unknown) {
    const range = { selectNodeContents: vi.fn() };
    const element = {
      ownerDocument: {
        defaultView: { getSelection: () => selection },
        createRange: () => range,
      },
    } as unknown as Element;
    return { element, range };
  }

  it("selects the element's contents and returns true", () => {
    const selection = { removeAllRanges: vi.fn(), addRange: vi.fn() };
    const { element, range } = makeElement(selection);
    expect(selectElementText(element)).toBe(true);
    expect(range.selectNodeContents).toHaveBeenCalledWith(element);
    expect(selection.removeAllRanges).toHaveBeenCalled();
    expect(selection.addRange).toHaveBeenCalledWith(range);
  });

  it("returns false when there is no selection API", () => {
    const { element } = makeElement(null);
    expect(selectElementText(element)).toBe(false);
  });

  it("returns false when the document has no window", () => {
    const element = { ownerDocument: { defaultView: null } } as unknown as Element;
    expect(selectElementText(element)).toBe(false);
  });
});
