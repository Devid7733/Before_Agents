// Splits a sentence with Markdown-style `code` spans into segments the UI can render (e.g. PASTE_TARGET_STEPS).

export interface InlineSegment {
  text: string;
  /** True for text that was wrapped in backticks. */
  code: boolean;
}

/**
 * Splits `text` on backticks: segments inside a pair become `code: true`, the rest plain text.
 * An unmatched backtick stays literal, and empty segments are dropped.
 */
export function splitInlineCode(text: string): InlineSegment[] {
  const parts = text.split("`");
  // An even part count means an odd number of backticks: glue the unmatched last one back as text.
  if (parts.length % 2 === 0) {
    const last = parts.pop() as string;
    parts[parts.length - 1] += `\`${last}`;
  }
  return parts.map((part, i) => ({ text: part, code: i % 2 === 1 })).filter((segment) => segment.text !== "");
}
