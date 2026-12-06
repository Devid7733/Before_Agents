interface PromptPreviewProps {
  filename: string;
  content: string;
}

/** Read-only, keyboard-scrollable preview of a generated Markdown file. */
export function PromptPreview({ filename, content }: PromptPreviewProps) {
  const lineCount = content.endsWith("\n") ? content.split("\n").length - 1 : content.split("\n").length;
  const headingId = "prompt-preview-heading";

  return (
    <section aria-labelledby={headingId} className="flex min-h-0 flex-col rounded-xl border border-foreground/15">
      <header className="flex items-center justify-between gap-3 border-b border-foreground/15 px-4 py-2.5">
        <h2 id={headingId} className="font-mono text-sm font-medium">
          {filename}
        </h2>
        <span className="text-xs text-foreground/60">{lineCount} lines</span>
      </header>
      <pre
        tabIndex={0}
        aria-label={`${filename} preview`}
        className="min-h-0 flex-1 overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words focus-visible:outline-2 focus-visible:outline-foreground/40"
      >
        {content}
      </pre>
    </section>
  );
}
