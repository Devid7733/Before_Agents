"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GATEKEEPER_TARGET_FILES } from "@/lib/gatekeeper-prompt";
import { buildSceneTimeline, restingFrame, sceneFrameAt, type SceneFrame } from "@/lib/scene-timeline";
import { highlightMarkdownLine, parseStartScene, type MarkdownLineKind, type MarkdownSpanStyle } from "@/lib/start-scene";
import { groupTargetFiles, sortForExplorer } from "@/lib/target-files";
import { buildStartTemplate } from "@/templates/start";
import { focusRingOnDark } from "./styles";
import { usePrefersReducedMotion, useSceneClock } from "./useSceneClock";

const START_FILE = "START.md";
const PROJECT = "your-project";
/** Lines of START.md shown in the editor (the window clips the rest). */
const EXCERPT_LINES = 18;

/** Everything the scene shows comes from the real START.md template and target files. */
export const START_SCENE = parseStartScene(
  buildStartTemplate({ topology: "monorepo", agentMode: "multi-agent" }),
  START_FILE,
);
const TIMELINE = buildSceneTimeline(START_SCENE.prompt, START_SCENE.firstReads.length);
const RESTING = restingFrame(TIMELINE);
const EXPLORER = sortForExplorer(groupTargetFiles(GATEKEEPER_TARGET_FILES));
const EXCERPT = START_SCENE.lines.slice(0, EXCERPT_LINES).map(highlightMarkdownLine);

/** Text alternative for the animated window, which is hidden from assistive tech. */
export const EDITOR_SCENE_DESCRIPTION = `Illustration: a code editor with ${START_FILE} open and a Claude Code panel. The prompt from ${START_FILE} is typed and sent, and the agent starts reading ${joinList(START_SCENE.firstReads)}.`;

function joinList(items: readonly string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

type Variant = "hero" | "compact";

// Full class strings per variant (Tailwind only sees literal strings). The hero follows the viewport:
// phone = Claude Code panel only, md = editor + panel, lg = activity bar + explorer + editor + panel.
// The compact copy (How it works, step 4) follows its container: panel only, then editor + panel.
const LAYOUT = {
  hero: {
    win: "h-[22.25rem] text-[13px]/[19px] md:h-[30rem] lg:h-[35rem]",
    titleBar: "h-8 px-3 md:h-9 md:px-3.5",
    titlePrefix: "hidden md:inline",
    body: "grid-cols-1 md:grid-cols-[minmax(0,1fr)_18.75rem] lg:grid-cols-[2.75rem_12.5rem_minmax(0,1fr)_21.25rem] xl:grid-cols-[2.75rem_13.5rem_minmax(0,1fr)_23.5rem]",
    side: "hidden lg:flex",
    explorer: "hidden lg:block",
    editor: "hidden md:flex",
    code: "text-[12px]/5",
    phoneOnly: "md:hidden",
    wideOnly: "hidden md:flex",
    wideInline: "hidden md:inline-flex",
    convo: "justify-end gap-2.5 p-3 md:justify-start md:gap-3 md:p-3.5",
    input: "mx-2.5 mb-2.5 md:mx-3 md:mb-3",
    status: "hidden md:flex",
    agent: "md:border-l",
  },
  compact: {
    win: "h-full text-[11.5px]/[17px]",
    titleBar: "h-7 px-3",
    titlePrefix: "hidden @md:inline",
    body: "grid-cols-1 @md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]",
    side: "hidden",
    explorer: "hidden",
    editor: "hidden @md:flex",
    code: "text-[10.5px]/4",
    phoneOnly: "@md:hidden",
    wideOnly: "hidden @md:flex",
    wideInline: "hidden @md:inline-flex",
    convo: "justify-end gap-2 p-2.5 @md:justify-start",
    input: "mx-2 mb-2",
    status: "hidden",
    agent: "@md:border-l",
  },
} as const;

const LINE_KIND: Record<MarkdownLineKind, string> = {
  heading: "font-bold text-ed-h",
  quote: "italic text-ed-quote",
  rule: "text-ed-dim",
  text: "",
};
const SPAN_STYLE: Record<MarkdownSpanStyle, string> = {
  plain: "",
  code: "text-ed-code",
  bold: "font-bold text-ed-strong",
};
const SEND_STYLE: Record<SceneFrame["send"], string> = {
  disabled: "bg-[#1f2b42] text-ed-muted",
  ready: "bg-grad-a text-on-grad",
  hover: "bg-grad-a text-on-grad brightness-110 shadow-[0_0_0_3px_rgb(45_212_191/0.22)]",
  pressed:
    "bg-grad-a text-on-grad scale-[0.93] brightness-[0.82] shadow-[inset_0_2px_5px_rgb(0_0_0/0.4),0_0_0_3px_rgb(45_212_191/0.3)]",
};

interface EditorSceneProps {
  /** "hero" animates (unless reduced motion) and has the Pause control; "compact" is a still copy. */
  variant?: Variant;
}

/**
 * Decorative code editor with START.md open and a Claude Code panel. The window is aria-hidden and
 * holds nothing focusable; the hero variant adds a text alternative and a real Pause/Play button.
 */
export function EditorScene({ variant = "hero" }: EditorSceneProps) {
  const reduced = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const motion = variant === "hero" && !reduced;
  const t = useSceneClock(TIMELINE, motion && !paused);
  const frame = motion ? sceneFrameAt(t, TIMELINE) : RESTING;
  /** Enter animations only play once the loop runs, never on the first (server-rendered) frame. */
  const animated = motion && t >= 0;
  const layout = LAYOUT[variant];

  const winRef = useRef<HTMLDivElement>(null);
  const promptLineRef = useRef<HTMLDivElement>(null);
  const convoRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLParagraphElement>(null);
  const sendRef = useRef<HTMLSpanElement>(null);
  const userMsgRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
  const fieldTop = useRef<number | null>(null);
  const wasSent = useRef(frame.sent);

  // Remember where the typed prompt sits, so the sent message can fly up from there.
  useLayoutEffect(() => {
    if (frame.typed > 0 && fieldRef.current) fieldTop.current = fieldRef.current.getBoundingClientRect().top;
  }, [frame.typed]);

  // Sent: the message leaves the input and settles at the top of the conversation (FLIP).
  useLayoutEffect(() => {
    const was = wasSent.current;
    wasSent.current = frame.sent;
    const el = userMsgRef.current;
    if (!animated || was || !frame.sent || !el || fieldTop.current === null) return;
    const dy = fieldTop.current - el.getBoundingClientRect().top;
    el.style.transition = "none";
    el.style.transform = `translateY(${dy}px)`;
    el.style.opacity = "0.35";
    el.getBoundingClientRect(); // commit the start position before transitioning
    el.style.transition = "transform .55s cubic-bezier(.2,.7,.2,1), opacity .45s ease-out";
    el.style.transform = "";
    el.style.opacity = "";
  }, [frame.sent, animated]);

  // The pointer is measured inside the window, so it lands on the right spot at every width.
  useLayoutEffect(() => {
    const win = winRef.current;
    const pointer = pointerRef.current;
    if (!win || !pointer) return;
    const at = (el: Element, fx: number, fy: number): [number, number] => {
      const w = win.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return [r.left - w.left + r.width * fx, r.top - w.top + r.height * fy];
    };
    const place = ([x, y]: [number, number]) => {
      pointer.style.transform = `translate(${x}px, ${y}px)`;
    };
    const send = sendRef.current;
    switch (frame.pointer) {
      case "off":
        pointer.style.opacity = "0";
        break;
      case "start": {
        const line = promptLineRef.current;
        pointer.style.transition = "none";
        if (line && line.getClientRects().length > 0) place(at(line, 0.62, 0.7));
        else if (convoRef.current) place(at(convoRef.current, 0.5, 0.45));
        pointer.getBoundingClientRect();
        pointer.style.transition = "";
        pointer.style.opacity = "1";
        break;
      }
      case "send":
        if (send) place(at(send, 0.42, 0.5));
        break;
      case "away":
        if (send) {
          const [x, y] = at(send, 0.42, 0.5);
          place([x - 26, y + 14]);
        }
        pointer.style.opacity = "0";
        break;
    }
  }, [frame.pointer]);

  const enter = animated ? "animate-scene-enter" : "";
  const highlightedLines =
    frame.highlight === "prompt"
      ? [START_SCENE.promptLine]
      : frame.highlight === "step"
        ? START_SCENE.firstStepLines
        : [];
  const readingPath = frame.running >= 0 ? START_SCENE.firstReads[frame.running] : null;

  return (
    <div className={variant === "hero" ? "relative mx-auto w-full max-w-[69rem]" : "relative h-full"}>
      {variant === "hero" ? <p className="sr-only">{EDITOR_SCENE_DESCRIPTION}</p> : null}
      <div
        ref={winRef}
        aria-hidden="true"
        className={`scene-window relative flex flex-col overflow-hidden rounded-xl border border-hero-line/16 bg-ed-bg text-left text-ed-text shadow-[0_0_0_1px_rgb(2_6_23/0.5),0_32px_64px_-28px_rgb(2_6_23/0.5),0_0_120px_-30px_rgb(45_212_191/0.22)] ${layout.win} ${paused ? "scene-paused" : ""}`}
      >
        <div
          className={`grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-hero-line/11 bg-ed-chrome ${layout.titleBar}`}
        >
          <span className="flex gap-2">
            <i className="size-2.75 rounded-full bg-[#2a3549]" />
            <i className="size-2.75 rounded-full bg-[#2a3549]" />
            <i className="size-2.75 rounded-full bg-[#2a3549]" />
          </span>
          <span className="truncate text-xs text-ed-muted">
            <span className={layout.titlePrefix}>{START_FILE} — </span>
            {PROJECT}
          </span>
          <span />
        </div>

        <div className={`grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] ${layout.body}`}>
          <ActivityBar className={layout.side} />

          <div className={`min-w-0 border-r border-hero-line/11 bg-ed-side text-[12.5px]/[18px] ${layout.explorer}`}>
            <div className="flex h-8.5 items-center px-4 text-[11px] font-semibold tracking-[0.08em] text-[#8494ab] uppercase">
              Explorer
            </div>
            <ExplorerRow level={0} folder>
              <span className="text-[11px] font-bold tracking-[0.04em] text-ed-strong">{PROJECT.toUpperCase()}</span>
            </ExplorerRow>
            {EXPLORER.map((group) => {
              const level = group.folder === null ? 1 : 2;
              const rows = group.files.map((file) => (
                <ExplorerRow
                  key={file.path}
                  level={level}
                  selected={file.path === START_FILE}
                  reading={file.path === readingPath}
                >
                  <FileIcon />
                  {file.name}
                </ExplorerRow>
              ));
              return group.folder === null ? (
                rows
              ) : (
                <div key={group.folder}>
                  <ExplorerRow level={1} folder>
                    {group.folder.replace(/\/$/, "")}
                  </ExplorerRow>
                  {rows}
                </div>
              );
            })}
          </div>

          <div className={`min-w-0 flex-col bg-ed-bg ${layout.editor}`}>
            <div className="flex h-8.5 shrink-0 border-b border-hero-line/11 bg-ed-chrome">
              <span className="-mb-px flex items-center gap-1.75 border-r border-hero-line/11 bg-ed-bg pr-3 pl-3.5 text-[12.5px] text-ed-strong shadow-[inset_0_1px_0_var(--grad-a)]">
                <FileIcon />
                {START_FILE}
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className="size-3 text-[#6c7c94]">
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </span>
            </div>
            <div
              className={`relative min-h-0 flex-1 overflow-hidden py-2.5 font-mono after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-14 after:bg-linear-to-b after:from-transparent after:to-ed-bg ${layout.code}`}
            >
              {EXCERPT.map((line, i) => {
                const n = i + 1;
                const lit = highlightedLines.includes(n);
                return (
                  <div
                    key={n}
                    ref={n === START_SCENE.promptLine ? promptLineRef : undefined}
                    className={`grid grid-cols-[2.125rem_minmax(0,1fr)] gap-x-3.5 pr-4 transition-colors duration-350 ${lit ? "bg-ed-file/9" : ""}`}
                  >
                    <b className={`text-right font-normal ${lit ? "text-ed-muted" : "text-ed-dim"}`}>{n}</b>
                    <span className={`min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] ${LINE_KIND[line.kind]}`}>
                      {line.spans.map((span, j) => (
                        <span key={j} className={SPAN_STYLE[span.style]}>
                          {span.text}
                        </span>
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`flex min-h-0 min-w-0 flex-col border-hero-line/11 bg-ed-side ${layout.agent}`}>
            <div className="flex h-8.5 shrink-0 items-center justify-between gap-2 border-b border-hero-line/11 pr-3 pl-3.5 text-[12.5px] font-semibold text-ed-strong">
              <span>Claude Code</span>
              <span className={`items-center gap-1.25 font-mono text-[11.5px] font-normal text-ed-muted ${layout.phoneOnly} flex`}>
                <FileIcon className="size-3.25" />
                {START_FILE}
              </span>
              <span className={`gap-2.5 text-[#7f90a8] ${layout.wideOnly}`}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className="size-3.75">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.75">
                  <circle cx="3.5" cy="8" r="1.2" />
                  <circle cx="8" cy="8" r="1.2" />
                  <circle cx="12.5" cy="8" r="1.2" />
                </svg>
              </span>
            </div>

            <div
              ref={convoRef}
              className={`flex min-h-0 flex-1 flex-col overflow-hidden transition-opacity duration-350 ${layout.convo} ${frame.fading ? "opacity-0" : ""}`}
            >
              {frame.sent ? (
                <div
                  ref={userMsgRef}
                  className="shrink-0 rounded-[10px] border border-hero-line/14 bg-ed-raised px-3 py-2.25 text-ed-strong"
                >
                  {START_SCENE.prompt}
                </div>
              ) : null}
              {frame.reply ? (
                <p
                  className={`flex shrink-0 gap-2.25 text-[#d6deea] before:mt-1.5 before:size-1.75 before:shrink-0 before:rounded-full before:bg-ed-strong ${enter}`}
                >
                  Starting with Step 1: {START_SCENE.firstStepTitle}.
                </p>
              ) : null}
              {START_SCENE.firstReads.slice(0, frame.tools).map((path, i) => (
                <p key={path} className={`-mt-1 flex shrink-0 items-center gap-2.25 text-[0.96em] text-ed-muted ${enter}`}>
                  <i
                    className={`size-1.75 shrink-0 rounded-full ${i === frame.running ? "animate-scene-pulse-fast bg-ed-file" : "bg-grad-a"}`}
                  />
                  <b className="font-semibold text-ed-strong">Read</b>
                  <code className="min-w-0 truncate text-[0.94em] text-ed-text">{path}</code>
                </p>
              ))}
              {frame.working ? (
                <p className={`flex shrink-0 gap-1.25 pl-4 ${enter}`}>
                  <i className="size-1.25 animate-scene-pulse rounded-full bg-ed-muted" />
                  <i className="size-1.25 animate-scene-pulse rounded-full bg-ed-muted [animation-delay:.2s]" />
                  <i className="size-1.25 animate-scene-pulse rounded-full bg-ed-muted [animation-delay:.4s]" />
                </p>
              ) : null}
            </div>

            <div
              className={`flex shrink-0 flex-col gap-2 rounded-[10px] border bg-ed-bg py-2.25 pr-2.5 pl-3 transition-[border-color,box-shadow] duration-250 ${layout.input} ${frame.inputFocused ? "border-grad-a/60 shadow-[0_0_0_3px_rgb(45_212_191/0.12)]" : "border-hero-line/20"}`}
            >
              <span
                className={`items-center gap-1.25 self-start rounded-md border border-hero-line/18 px-1.5 py-px font-mono text-[11.5px]/4 text-[#b9c5d6] ${layout.wideInline}`}
              >
                <FileIcon className="size-3" />
                {START_FILE}
              </span>
              <p ref={fieldRef} className="min-h-[1.2em] [overflow-wrap:anywhere] text-ed-strong">
                {frame.sent ? null : START_SCENE.prompt.slice(0, frame.typed)}
                {frame.inputFocused ? (
                  <i className="ml-px inline-block h-3.75 w-0.5 animate-scene-blink bg-grad-a align-[-3px]" />
                ) : null}
              </p>
              <div className="flex items-center justify-end">
                <span
                  ref={sendRef}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-[7px] pr-2.25 pl-3 text-[12.5px] font-semibold transition-[transform,filter,box-shadow,background-color,color] duration-150 ${SEND_STYLE[frame.send]}`}
                >
                  Send
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                    <path d="M8 13V3m0 0L4 7m4-4 4 4" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          className={`h-5.5 shrink-0 items-center justify-between border-t border-hero-line/11 bg-ed-chrome px-3 text-[11px] text-[#8494ab] ${layout.status}`}
        >
          <span>{PROJECT}</span>
          <span>
            Ln {START_SCENE.promptLine}, Col 1 · Markdown
          </span>
        </div>

        {variant === "hero" ? (
          <svg
            ref={pointerRef}
            viewBox="0 0 22 22"
            className="pointer-events-none absolute top-0 left-0 z-5 size-5.5 opacity-0 drop-shadow-[0_2px_3px_rgb(0_0_0/0.55)] transition-[transform,opacity] duration-[900ms,300ms] ease-[cubic-bezier(.45,0,.2,1)]"
          >
            <path
              d="M4 2.5v15.2l4.1-3.9 2.9 6.4 2.8-1.3-2.9-6.2h5.7z"
              fill="#fff"
              stroke="#0b1222"
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </div>

      {motion ? (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className={`absolute top-1 right-2 z-10 inline-flex h-6 items-center gap-1.5 rounded-md border border-hero-line/22 bg-white/5 pr-2.25 pl-1.75 text-xs font-medium text-[#d6deea] transition-colors duration-150 hover:border-hero-line/40 hover:bg-white/10 active:bg-white/15 motion-reduce:transition-none md:top-1.5 md:right-2.5 ${focusRingOnDark}`}
        >
          {paused ? (
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-3">
              <path d="M5 3.2v9.6l7.6-4.8z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="size-3">
              <path d="M5 3.5v9M11 3.5v9" />
            </svg>
          )}
          {paused ? "Play" : "Pause"}
        </button>
      ) : null}
    </div>
  );
}

function ExplorerRow({
  level,
  folder = false,
  selected = false,
  reading = false,
  children,
}: {
  level: number;
  folder?: boolean;
  selected?: boolean;
  reading?: boolean;
  children: ReactNode;
}) {
  // Reading wins the background (as in an editor's "active" row); the selected file keeps its outline.
  const background = reading ? "bg-ed-file/16" : selected ? "bg-grad-a/13" : "";
  return (
    <div
      style={{ paddingLeft: `${8 + level * 14}px` }}
      className={`flex h-6 items-center gap-1.5 pr-2 whitespace-nowrap transition-colors duration-300 ${background} ${selected || reading ? "text-ed-strong" : "text-[#b9c5d6]"} ${selected ? "shadow-[inset_0_0_0_1px_rgb(45_212_191/0.35)]" : ""}`}
    >
      {folder ? (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0 text-[#7f90a8]">
          <path d="m4 6 4 4 4-4" />
        </svg>
      ) : null}
      {children}
    </div>
  );
}

function FileIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round" className={`shrink-0 text-ed-file ${className}`}>
      <path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z" />
      <path d="M9.5 1.5V5H13" />
    </svg>
  );
}

function ActivityBar({ className }: { className: string }) {
  const icon = "grid h-10.5 w-11 place-items-center text-[#6c7c94]";
  const svg = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, className: "size-5" } as const;
  return (
    <div className={`flex-col items-center border-r border-hero-line/11 bg-ed-chrome pt-1.5 pb-2 ${className}`}>
      <i className={`${icon} text-ed-strong shadow-[inset_2px_0_0_var(--grad-a)]`}>
        <svg {...svg} strokeLinejoin="round">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5" />
        </svg>
      </i>
      <i className={icon}>
        <svg {...svg} strokeLinecap="round">
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-4.5-4.5" />
        </svg>
      </i>
      <i className={icon}>
        <svg {...svg} strokeLinecap="round">
          <circle cx="6" cy="5" r="2" />
          <circle cx="6" cy="19" r="2" />
          <circle cx="18" cy="7" r="2" />
          <path d="M6 7v10M18 9c0 5-6 4-12 8" />
        </svg>
      </i>
      <i className={icon}>
        <svg {...svg}>
          <rect x="4" y="4" width="7" height="7" rx="1" />
          <rect x="13" y="4" width="7" height="7" rx="1" />
          <rect x="4" y="13" width="7" height="7" rx="1" />
          <rect x="13" y="13" width="7" height="7" rx="1" />
        </svg>
      </i>
      <i className={`${icon} mt-auto`}>
        <svg {...svg} strokeLinecap="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
        </svg>
      </i>
    </div>
  );
}
