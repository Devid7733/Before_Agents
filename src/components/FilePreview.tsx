import { useId, type ReactNode, type Ref } from "react";
import { Card } from "./ui/card";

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

/**
 * Read-only, keyboard-scrollable preview of a generated Markdown file, drawn as a dark editor window
 * (the same in both themes, like the hero's editor scene).
 */
export function FilePreview({ filename, content, contentRef, actions, status }: FilePreviewProps) {
  const headingId = useId();
  const lineCount = content.endsWith("\n") ? content.split("\n").length - 1 : content.split("\n").length;

  return (
    <Card className="h-full min-h-0 overflow-hidden rounded-xl border-ed-line/16 bg-ed-bg text-ed-text shadow-[0_0_0_1px_var(--ed-preview-edge),0_30px_70px_-24px_var(--ed-preview-drop)] dark:shadow-[0_0_0_1px_var(--ed-preview-edge),0_30px_70px_-24px_var(--ed-preview-drop)]">
      <section aria-labelledby={headingId} className="flex h-full min-h-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2 border-b border-ed-line/11 bg-ed-chrome py-2.25 pr-2.5 pl-3.5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span aria-hidden="true" className="hidden gap-2 sm:flex">
              <i className="size-2.75 rounded-full bg-[#2a3549]" />
              <i className="size-2.75 rounded-full bg-[#2a3549]" />
              <i className="size-2.75 rounded-full bg-[#2a3549]" />
            </span>
            <div className="flex min-w-0 items-baseline gap-2">
              <h2 id={headingId} className="min-w-0 font-mono text-[13.5px]/5 font-medium break-all text-ed-strong">
                {filename}
              </h2>
              <span className="shrink-0 text-xs text-ed-muted">{lineCount} lines</span>
            </div>
          </div>
          {actions ? <div className="flex w-full gap-2 sm:w-auto">{actions}</div> : null}
        </header>
        {status}
        <pre
          ref={contentRef}
          tabIndex={0}
          aria-label={`${filename} preview`}
          // The section clips overflow, so the focus ring sits inside the edge. Dark scrollbars in both themes
          // (color-scheme is set here, not on the section, so the section's shadow follows the page theme).
          className="min-h-0 flex-1 overflow-auto [color-scheme:dark] rounded-b-xl px-4 py-3.5 font-mono text-[13px]/[1.65] whitespace-pre-wrap break-words text-ed-text focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ed-ring sm:px-4.5"
        >
          {content}
        </pre>
      </section>
    </Card>
  );
}
