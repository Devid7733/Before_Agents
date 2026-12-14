"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUp, FileText, Pause, Play } from "lucide-react";
import { AUTOPLAY_STEP_MS, stepForKey } from "@/lib/stepper-autoplay";
import {
  AGENT_MODE_OPTIONS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  PASTE_TARGET_OPTIONS,
  PASTE_TARGETS,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  type PasteTarget,
} from "@/lib/config";
import { buildGatekeeperPrompt, GATEKEEPER_FILENAME, GATEKEEPER_TARGET_FILES } from "@/lib/gatekeeper-prompt";
import { splitInlineCode } from "@/lib/inline-code";
import { HOW_IT_WORKS_SECTION_ID, SETUP_SECTION_ID } from "@/lib/site-paths";
import { EDITOR_SCENE_DESCRIPTION, EditorScene } from "./EditorScene";
import { ArrowRight } from "./icons";
import {
  AGENT_MODE_BADGE_ICONS,
  AGENT_MODE_BADGE_TONES,
  PASTE_TARGET_BADGE_TONES,
  PASTE_TARGET_ICONS,
  TOPOLOGY_ICONS,
  type OptionIcon,
} from "./option-icons";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { focusRing, pageWrap } from "./styles";
import { TargetFileTree } from "./TargetFileTree";
import { useStepperAutoplay } from "./useStepperAutoplay";

interface Step {
  /** Step title; `code` spans in backticks. It names the tab. */
  title: string;
  body: string;
  /** Text alternative for the illustration, which is hidden from assistive tech. */
  alt: string;
  visual: () => ReactNode;
}

const DOC_FILES = GATEKEEPER_TARGET_FILES.filter((f) => f.path.startsWith("docs/"));

/** Illustrative audit results: a realistic mix, keyed by path. Unlisted docs show as READY. */
const AUDIT_EXAMPLE: Readonly<Record<string, string>> = {
  "docs/FLOWS.md": "Edge cases",
  "docs/SCHEMA.md": "Error shapes",
};
const NEEDS_INPUT_COUNT = DOC_FILES.filter((f) => AUDIT_EXAMPLE[f.path]).length;

const STEPS: readonly Step[] = [
  {
    title: "Pick your setup",
    body: "For a new project, choose your project structure, agent setup, and where you'll paste the prompt.",
    alt: `Illustration: the setup form with ${TOPOLOGY_LABELS[DEFAULT_PROMPT_OPTIONS.topology]}, ${AGENT_MODE_OPTIONS[DEFAULT_PROMPT_OPTIONS.agentMode].label} and ${PASTE_TARGET_OPTIONS[DEFAULT_PROMPT_OPTIONS.pasteTarget].label} selected, above the Generate prompt button.`,
    visual: () => <SetupVisual />,
  },
  {
    title: "Paste the prompt",
    body: "Paste it into an AI chat, or send it as the first message to your coding agent in your repository.",
    alt: `Illustration: ${GATEKEEPER_FILENAME} pasted into the message box of an AI chat, and the same prompt pasted into a coding agent.`,
    visual: () => <PasteVisual />,
  },
  {
    title: "Answer until every doc is `READY`",
    body: "After each round it marks the six docs `READY` or `NEEDS INPUT`. When all are `READY` and you say proceed, you get `START.md` and the `docs/` files.",
    alt: `Illustration: an audit table of the ${DOC_FILES.length} docs, ${DOC_FILES.length - NEEDS_INPUT_COUNT} marked READY and ${NEEDS_INPUT_COUNT} marked NEEDS INPUT with what is missing, and the ${GATEKEEPER_TARGET_FILES.length} files written once every doc is READY: ${GATEKEEPER_TARGET_FILES.map((f) => f.path).join(", ")}.`,
    visual: () => <AuditVisual />,
  },
  {
    title: "Add the files, then run `START.md`",
    body: "Put `START.md` in your project root and the six docs in a `docs/` folder (a coding agent writes them there for you), then ask your coding agent to execute `START.md`. It sets up the harness, then stops for your review.",
    alt: EDITOR_SCENE_DESCRIPTION,
    visual: () => <EditorScene variant="compact" />,
  },
];

function InlineText({ text, codeClass }: { text: string; codeClass: string }) {
  return splitInlineCode(text).map((segment, i) =>
    segment.code ? (
      <code key={i} className={codeClass}>
        {segment.text}
      </code>
    ) : (
      segment.text
    ),
  );
}

/**
 * "How it works": a vertical stepper (shadcn Tabs) on the left and a framed illustration of the
 * selected step on the right. Phones stack the stepper above the frame. The steps play by themselves
 * (every AUTOPLAY_STEP_MS, 4 wraps to 1) with a progress ring on the active number, and hold while
 * the pointer is over the stepper, focus is inside the section, or the section or tab is hidden.
 * Pause / Play stops and resumes it; picking a step or using the keys hands control to the user.
 * Under reduced motion there is no autoplay, no ring and no button. Autoplay never moves focus and
 * announces nothing.
 */
export function HowItWorks() {
  const idBase = useId();
  const eyebrowId = `${idBase}-eyebrow`;
  const headingId = `${idBase}-heading`;
  const sectionRef = useRef<HTMLElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { state, motion, running, select: selectStep, toggle, onFocus, onBlur, onPointerEnter, onPointerLeave } =
    useStepperAutoplay(STEPS.length, { section: sectionRef, control: controlRef });
  const { active, epoch, playing, elapsed } = state;
  const hover = { onPointerEnter, onPointerLeave };

  const select = (index: number, focus: boolean) => {
    selectStep(index);
    if (focus) tabRefs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = stepForKey(event.key, index, STEPS.length);
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  };

  return (
    <section
      ref={sectionRef}
      id={HOW_IT_WORKS_SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-6"
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div
        className={`${pageWrap} grid gap-y-7 pt-14 pb-4 sm:pt-20 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-16 lg:gap-y-9 lg:pt-24 lg:pb-8 xl:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)] xl:gap-x-20`}
      >
        <div className="lg:col-start-1">
          <div className="flex items-center justify-between gap-4">
            <p id={eyebrowId} className="text-[13px]/[18px] font-semibold tracking-[0.12em] text-accent uppercase">
              How it works
            </p>
            {motion ? (
              // First in the section's tab order (WAI-ARIA carousel); focusing it does not hold autoplay.
              <Button
                ref={controlRef}
                type="button"
                variant="outline"
                size="raw"
                onClick={toggle}
                aria-label={playing ? "Pause steps" : "Play steps"}
                className="-my-1.5 h-7 gap-1.5 rounded-full pr-2.75 pl-2.25 text-[13px] font-medium text-foreground/70"
              >
                {playing ? (
                  <Pause aria-hidden="true" className="size-3 shrink-0" strokeWidth={2.2} />
                ) : (
                  <Play aria-hidden="true" className="size-3 shrink-0 fill-current" />
                )}
                {playing ? "Pause" : "Play"}
              </Button>
            ) : null}
          </div>
          <h2 id={headingId} className="mt-3 text-headline font-bold lg:text-display">
            <span className="block">Four steps from idea</span> <span className="block">to a ready repo.</span>
          </h2>
        </div>

        <Tabs
          orientation="vertical"
          value={String(active)}
          onValueChange={(next) => selectStep(Number(next))}
          className="contents"
        >
          <TabsList aria-labelledby={eyebrowId} className="lg:col-start-1" {...hover}>
            {STEPS.map((step, i) => {
              const selected = i === active;
              return (
                <TabsTrigger
                  key={step.title}
                  value={String(i)}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={`${idBase}-tab-${i}`}
                  tabIndex={selected ? 0 : -1}
                  aria-controls={`${idBase}-panel-${i}`}
                  aria-labelledby={`${idBase}-title-${i}`}
                  aria-describedby={`${idBase}-body-${i}`}
                  onClick={() => select(i, false)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={`relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 rounded-2xl pb-2 last:pb-0 ${selected ? "" : "cursor-pointer"} ${focusRing} ${
                    i < STEPS.length - 1
                      ? `after:pointer-events-none after:absolute after:top-6.5 after:-bottom-6.5 after:left-[1.0625rem] after:w-0.5 after:rounded-full after:transition-colors after:duration-150 motion-reduce:after:transition-none ${i < active ? "after:bg-accent" : "after:bg-foreground/12"}`
                      : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative z-10 mt-2 grid size-9 place-items-center rounded-full font-mono text-[13px] font-semibold transition-colors duration-150 motion-reduce:transition-none ${
                      selected
                        ? "bg-accent text-on-accent shadow-[0_6px_16px_-6px_var(--accent)]"
                        : "border border-foreground/20 bg-background text-accent group-hover:border-accent group-hover:bg-accent-faint"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                    {selected && motion && playing ? (
                      <ProgressRing key={epoch} elapsed={elapsed} running={running} />
                    ) : null}
                  </span>
                  <span
                    className={`block rounded-2xl border px-4 py-3 transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none ${
                      selected
                        ? "border-accent/45 bg-accent-soft shadow-[0_18px_40px_-22px_var(--card-shadow)] dark:shadow-[0_18px_40px_-22px_rgb(0_0_0/0.9)]"
                        : // Subtle card surface on inactive steps; hover shifts toward the accent tint.
                          "border-card-line/70 bg-foreground/[0.025] group-hover:border-accent/25 group-hover:bg-accent-faint dark:bg-foreground/[0.03]"
                    }`}
                  >
                    <span
                      id={`${idBase}-title-${i}`}
                      className={`block text-[17px]/6 font-semibold transition-colors duration-150 motion-reduce:transition-none ${selected ? "" : "group-hover:text-accent"}`}
                    >
                      <InlineText text={step.title} codeClass="font-mono text-[0.88em]" />
                    </span>
                    <span id={`${idBase}-body-${i}`} className="mt-1 block text-[15px]/[22px] text-foreground/70">
                      <InlineText text={step.body} codeClass="font-mono text-[0.9em] text-foreground" />
                    </span>
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div
            className="min-w-0 rounded-[1.75rem] border border-frame-line bg-linear-to-b from-frame-from to-frame-to p-2 shadow-[0_28px_70px_-40px_var(--frame-shadow)] sm:p-3 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-center"
            {...hover}
          >
            {STEPS.map((step, i) => (
              <TabsContent
                key={step.title}
                value={String(i)}
                forceMount
                id={`${idBase}-panel-${i}`}
                // Named by the step title only (the tab also holds the number and body text).
                aria-labelledby={`${idBase}-title-${i}`}
                tabIndex={0}
                hidden={i !== active}
                className={`@container relative overflow-hidden rounded-[1.25rem] border border-frame-panel-line bg-frame-panel sm:h-[30rem] lg:h-[33rem] ${
                  i === 3 ? "h-[24rem] sm:h-[30rem]" : "min-h-[30rem]"
                } ${focusRing}`}
              >
                <p className="sr-only">{step.alt}</p>
                <div aria-hidden="true" className="flex h-full min-h-[inherit] items-center justify-center p-3.5 sm:p-6">
                  {i === active ? step.visual() : null}
                </div>
              </TabsContent>
            ))}
          </div>
        </Tabs>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5 lg:col-start-1">
          <Button asChild variant="pill" size="lg" className="self-stretch sm:self-auto">
            <a href={`#${SETUP_SECTION_ID}`}>
              Start setup
              <ArrowRight />
            </a>
          </Button>
          <p className="text-[15px]/[22px] text-foreground/70">Free and open source. Runs entirely in your browser.</p>
        </div>
      </div>
    </section>
  );
}

/**
 * Time left on the active step, drawn as a ring that fills clockwise around its number. Mounted
 * per step run (keyed by the run's epoch) and started `elapsed` ms in, so it matches the timer after
 * a Pause; holds freeze it with the timer. Decorative: the tabs already say which step is selected.
 */
function ProgressRing({ elapsed, running }: { elapsed: number; running: boolean }) {
  // Only the start offset at mount: later `elapsed` changes come from holds the ring has already frozen through.
  const [startAt] = useState(elapsed);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 44 44"
      className="pointer-events-none absolute -inset-1 size-11 -rotate-90 text-accent motion-reduce:hidden"
    >
      <circle cx="22" cy="22" r="21" fill="none" stroke="currentColor" strokeWidth={1.5} className="opacity-20" />
      <circle
        cx="22"
        cy="22"
        r="21"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        pathLength={1}
        strokeDasharray="1 1"
        className="animate-step-ring"
        style={{
          animationDuration: `${AUTOPLAY_STEP_MS}ms`,
          animationDelay: `-${startAt}ms`,
          animationPlayState: running ? "running" : "paused",
        }}
      />
    </svg>
  );
}

/* ───────── Illustrations (aria-hidden, nothing focusable) ───────── */

const card = "rounded-xl border-illustration-line shadow-[0_12px_32px_-20px_var(--card-shadow)] dark:shadow-[0_12px_32px_-20px_var(--card-shadow)]";

function SetupVisual() {
  const defaults = DEFAULT_PROMPT_OPTIONS;
  return (
    <Card className={`${card} flex w-full max-w-[31rem] flex-col gap-3.5 p-3.5 text-[11.5px]/[17px] @sm:p-4 @sm:text-[12.5px]/[18px] @md:gap-4 @md:p-5.5 @md:text-[13.5px]/5`}>
      <p className="text-[14px] font-semibold @md:text-[15px]">Generate your prompt</p>
      <MiniGroup
        legend="Project structure"
        columns="grid-cols-3"
        options={TOPOLOGIES.map((t) => ({ key: t, label: TOPOLOGY_LABELS[t], icon: TOPOLOGY_ICONS[t] }))}
        selected={defaults.topology}
      />
      <MiniGroup
        legend="Target agent setup"
        // With badges, columns size to their content so the longest card ("Google Antigravity" and its
        // badge) keeps its whole label.
        columns="grid-cols-2 @min-[34rem]:grid-cols-[auto_auto]"
        options={AGENT_MODES.map((m) => ({
          key: m,
          label: AGENT_MODE_OPTIONS[m].label,
          badge: AGENT_MODE_OPTIONS[m].badge,
          badgeIcon: AGENT_MODE_BADGE_ICONS[m],
          badgeTone: AGENT_MODE_BADGE_TONES[m],
        }))}
        selected={defaults.agentMode}
      />
      <MiniGroup
        legend="Where will you paste the prompt?"
        columns="grid-cols-2"
        options={PASTE_TARGETS.map((p) => ({
          key: p,
          label: PASTE_TARGET_OPTIONS[p].label,
          icon: PASTE_TARGET_ICONS[p],
          badge: PASTE_TARGET_OPTIONS[p].badge,
          badgeTone: PASTE_TARGET_BADGE_TONES[p],
        }))}
        selected={defaults.pasteTarget}
      />
      <span className="mt-0.5 inline-flex self-start rounded-lg bg-accent px-3.5 py-2 font-semibold text-on-accent">
        Generate prompt
      </span>
    </Card>
  );
}

function MiniGroup({
  legend,
  columns,
  options,
  selected,
}: {
  legend: string;
  columns: string;
  /** Each option shows the real form's icon or badge (and badge mark), if it has one. */
  options: { key: string; label: string; icon?: OptionIcon; badge?: string; badgeIcon?: OptionIcon; badgeTone?: string }[];
  selected: string;
}) {
  return (
    <div>
      <p className="mb-1.5 font-semibold">{legend}</p>
      <div className={`grid gap-1.5 ${columns}`}>
        {options.map((option) => {
          const on = option.key === selected;
          const Icon = option.icon;
          const BadgeIcon = option.badgeIcon;
          return (
            <span
              key={option.key}
              className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg border px-1.5 py-1.5 @sm:justify-start @sm:gap-2 @sm:px-2.5 ${
                on ? "border-accent bg-accent-soft shadow-[inset_0_0_0_1px_var(--accent)]" : "border-foreground/15"
              }`}
            >
              {/* Narrow frames drop the radio dot so the labels fit; the selected card keeps its accent. */}
              <i
                className={`hidden size-3 shrink-0 place-items-center rounded-full border @sm:grid ${on ? "border-accent" : "border-foreground/40"}`}
              >
                {on ? <i className="size-1.5 rounded-full bg-accent" /> : null}
              </i>
              {/* The same icons and badges as the real form, from frames wide enough to keep the labels whole:
                  badges only once the card has its full width (34rem frames). */}
              {Icon ? <Icon className="hidden size-3.5 shrink-0 text-foreground/70 @md:block" /> : null}
              <span className="truncate">{option.label}</span>
              {option.badge ? (
                <Badge
                  variant={option.badgeTone ? "raw" : "neutral"}
                  className={`ml-auto hidden px-1.5 text-[10.5px]/[15px] @min-[34rem]:inline-flex ${option.badgeTone ?? ""}`}
                >
                  {BadgeIcon ? <BadgeIcon className="size-2.5 shrink-0" /> : null}
                  {option.badge}
                </Badge>
              ) : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}

let cachedPrompts: Record<PasteTarget, string[]> | null = null;
function getPrompts(): Record<PasteTarget, string[]> {
  if (!cachedPrompts) {
    cachedPrompts = {
      chatbot: buildGatekeeperPrompt({ pasteTarget: "chatbot" }).split("\n"),
      "coding-agent": buildGatekeeperPrompt({ pasteTarget: "coding-agent" }).split("\n"),
    };
  }
  return cachedPrompts;
}

function PasteVisual() {
  const { chat, chatLines, agent, agentLines } = useMemo(() => {
    const prompts = getPrompts();
    const preview = (target: PasteTarget) => prompts[target].filter((line) => line.trim() !== "").slice(0, 2);
    const lines = (target: PasteTarget) => prompts[target].length - (prompts[target].at(-1) === "" ? 1 : 0);
    return {
      chat: preview("chatbot"),
      chatLines: lines("chatbot"),
      agent: preview("coding-agent"),
      agentLines: lines("coding-agent"),
    };
  }, []);
  return (
    <div className="flex w-full max-w-[34rem] flex-col items-stretch gap-2.5 @lg:grid @lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @lg:items-center @lg:gap-3">
      {/* AI chat: follows the page theme */}
      <Card className={`${card} flex flex-col gap-2.5 p-3 text-[12.5px]/[18px]`}>
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[11.5px] font-semibold">
            {PASTE_TARGET_OPTIONS.chatbot.label}
          </span>
          <span className="text-[11px] text-foreground/70">New chat</span>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-foreground/15 bg-foreground/[0.02] p-2.5">
          <span className="flex items-center gap-2 self-start rounded-lg border border-foreground/12 bg-background px-2 py-1">
            <FileText aria-hidden="true" className="size-4 shrink-0 text-accent" strokeWidth={1.5} />
            <span className="flex flex-col">
              <span className="font-mono text-[11px] font-semibold">{GATEKEEPER_FILENAME}</span>
              <span className="text-[10.5px] text-foreground/70">Pasted · {chatLines} lines</span>
            </span>
          </span>
          <p className="line-clamp-3 font-mono text-[11px]/4 text-foreground/70">{chat.join(" ")}</p>
          <span className="grid size-6.5 place-items-center self-end rounded-full bg-accent text-on-accent">
            <ArrowUp aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2} />
          </span>
        </div>
      </Card>

      <span className="self-center rounded-full border border-foreground/12 bg-background px-2.5 py-0.5 text-[11.5px] font-semibold text-foreground/70">
        or
      </span>

      {/* Coding agent: dark editor panel in both themes */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-ed-line/16 bg-ed-side p-3 text-[12.5px]/[18px] text-ed-text shadow-[0_16px_36px_-20px_rgb(2_6_23/0.6)]">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11.5px] font-semibold text-ed-strong">
            {PASTE_TARGET_OPTIONS["coding-agent"].label}
          </span>
          <span className="font-mono text-[11px] text-ed-muted">your-project</span>
        </div>
        <div className="flex flex-col gap-2 rounded-[10px] border border-ed-accent/50 bg-ed-bg p-2.5 ring-3 ring-ed-accent/10">
          <p className="line-clamp-4 font-mono text-[11px]/4 text-ed-strong">
            {agent.map((line, i) => (
              <span key={i} className={i === 0 ? "block font-bold text-ed-h" : "block"}>
                {line}
              </span>
            ))}
          </p>
          <span className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-ed-muted">{agentLines} lines</span>
            <span className="inline-flex h-6 items-center gap-1 rounded-md bg-hero-action px-2 text-[11.5px] font-semibold text-on-hero-action">
              Send
              <ArrowUp aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

function AuditVisual() {
  return (
    <div className="flex w-full max-w-[36rem] flex-col gap-3 @lg:grid @lg:grid-cols-[minmax(0,1fr)_11rem] @lg:items-start">
      <Card className={`${card} overflow-hidden text-[12px]/[18px]`}>
        <p className="border-b border-foreground/10 px-3.5 py-2.5 text-[13px] font-semibold">Audit</p>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,0.9fr)] gap-x-3 px-3.5 pt-2 pb-1 text-[11px] font-semibold tracking-[0.04em] text-foreground/70 uppercase">
          <span>File</span>
          <span>Status</span>
          <span>Missing</span>
        </div>
        <ul className="pb-1.5">
          {DOC_FILES.map((file) => {
            const missing = AUDIT_EXAMPLE[file.path];
            return (
              <li
                key={file.path}
                className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,0.9fr)] items-center gap-x-3 border-t border-foreground/[0.07] px-3.5 py-1 @lg:py-1.5"
              >
                <code className="truncate font-mono text-[11.5px]">{file.path.replace(/^docs\//, "")}</code>
                <span
                  className={`justify-self-start rounded-md px-1.5 py-px font-mono text-[10.5px] font-semibold ${
                    missing ? "bg-warn/10 text-warn" : "bg-accent-soft text-accent"
                  }`}
                >
                  {missing ? "NEEDS INPUT" : "READY"}
                </span>
                <span className={`truncate ${missing ? "" : "text-foreground/70"}`}>{missing ?? "—"}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className={`${card} overflow-hidden`}>
        <p className="border-b border-foreground/10 px-3.5 py-2.5 text-[12px]/[18px] font-semibold">
          Then writes {GATEKEEPER_TARGET_FILES.length} files
        </p>
        <TargetFileTree nestedClassName="grid grid-cols-1 @min-[20rem]:grid-cols-2 @lg:grid-cols-1" />
      </Card>
    </div>
  );
}
