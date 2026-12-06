import { useId, type Ref } from "react";

interface FilePreviewProps {
  filename: string;
  content: string;
  /** Lets the parent move focus to the scrollable content. */
  contentRef?: Ref<HTMLPreElement>;
}

/** Read-only, keyboard-scrollable preview of a generated Markdown file. */
export function FilePreview({ filename, content, contentRef }: FilePreviewProps) {
  const headingId = useId();
  const lineCount = content.endsWith("\n") ? content.split("\n").length - 1 : content.split("\n").length;

  return (
    <section aria-labelledby={headingId} className="flex h-full min-h-0 flex-col rounded-xl border border-foreground/15">
      <header className="flex items-center justify-between gap-3 border-b border-foreground/15 px-4 py-2.5">
        <h2 id={headingId} className="font-mono text-sm font-medium">
          {filename}
        </h2>
        <span className="shrink-0 text-xs text-foreground/60">{lineCount} lines</span>
      </header>
      <pre
        ref={contentRef}
        tabIndex={0}
        aria-label={`${filename} preview`}
        className="min-h-0 flex-1 overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words focus-visible:outline-2 focus-visible:outline-foreground/40"
      >
        {content}
      </pre>
    </section>
  );
}
