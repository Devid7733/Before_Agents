import { useId, type ReactNode, type Ref } from "react";

interface FilePreviewProps {
  filename: string;
  content: string;
  /** Lets the parent move focus to the scrollable content. */
  contentRef?: Ref<HTMLPreElement>;
  /** Controls shown in the header (e.g. copy/download buttons). Full-width row below the filename on narrow screens. */
  actions?: ReactNode;
  /** Rendered between the header and the content, e.g. a live status region. */
  status?: ReactNode;
}

/** Read-only, keyboard-scrollable preview of a generated Markdown file. */
export function FilePreview({ filename, content, contentRef, actions, status }: FilePreviewProps) {
  const headingId = useId();
  const lineCount = content.endsWith("\n") ? content.split("\n").length - 1 : content.split("\n").length;

  return (
    <section aria-labelledby={headingId} className="flex h-full min-h-0 flex-col rounded-xl border border-foreground/15">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-foreground/15 px-4 py-2.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 id={headingId} className="min-w-0 font-mono text-sm font-medium break-all">
            {filename}
          </h2>
          <span className="shrink-0 text-xs text-foreground/60">{lineCount} lines</span>
        </div>
        {actions ? <div className="flex w-full gap-2 sm:w-auto">{actions}</div> : null}
      </header>
      {status}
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
