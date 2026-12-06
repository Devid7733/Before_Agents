"use client";

import { useEffect, useId, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import {
  AGENT_MODE_OPTIONS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  EMPTY_NOTES_TEXT,
  normalizeNotes,
  PASTE_TARGET_OPTIONS,
  PASTE_TARGET_STEPS,
  PASTE_TARGETS,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  type AgentMode,
  type PasteTarget,
  type PromptOptions,
} from "@/lib/config";
import { copyText, downloadTextFile, selectElementText } from "@/lib/export";
import { COPIED_FEEDBACK_MS, copyStatus, downloadStatus, type ExportStatus } from "@/lib/export-status";
import { buildGatekeeperPrompt, GATEKEEPER_FILENAME } from "@/lib/gatekeeper-prompt";
import { splitInlineCode } from "@/lib/inline-code";
import { HOW_IT_WORKS_SECTION_ID, samePageSectionId, SETUP_SECTION_ID } from "@/lib/site-paths";
import { FilePreview } from "./FilePreview";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { OptionGroup } from "./OptionGroup";
import {
  buttonOnDarkPrimary,
  buttonOnDarkSecondary,
  buttonPrimary,
  buttonSecondary,
  buttonSizeLg,
  buttonSizeMd,
  focusRing,
  iconProps,
  pageWrap,
} from "./styles";

type Step = "setup" | "prompt";

/** Setup-step sections that links elsewhere on the page (the footer) can jump to. */
const SETUP_STEP_SECTIONS: readonly string[] = [SETUP_SECTION_ID, HOW_IT_WORKS_SECTION_ID];

// Short card labels and second lines for the agent setup radios (UI only; the prompt uses AGENT_MODE_LABELS).
const AGENT_MODE_SHORT_LABELS = Object.fromEntries(
  AGENT_MODES.map((mode) => [mode, AGENT_MODE_OPTIONS[mode].label]),
) as Record<AgentMode, string>;
const AGENT_MODE_DESCRIPTIONS = Object.fromEntries(
  AGENT_MODES.map((mode) => [mode, AGENT_MODE_OPTIONS[mode].description]),
) as Partial<Record<AgentMode, string>>;

const PASTE_TARGET_LABELS = Object.fromEntries(
  PASTE_TARGETS.map((target) => [target, PASTE_TARGET_OPTIONS[target].label]),
) as Record<PasteTarget, string>;
const PASTE_TARGET_DESCRIPTIONS = Object.fromEntries(
  PASTE_TARGETS.map((target) => [target, PASTE_TARGET_OPTIONS[target].description]),
) as Partial<Record<PasteTarget, string>>;

/** One-line instruction under the prompt view's heading; the full steps are in "What happens next". */
const PASTE_TARGET_LEDES: Record<PasteTarget, string> = {
  chatbot: "Paste it into an AI chat, new or already discussing the project.",
  "coding-agent": "Paste it as the first message to your coding agent, in your repository.",
};

/** Two-step flow (docs/FLOWS.md Flow 1): set up, then generate and view the prompt. */
export function Configurator() {
  const [options, setOptions] = useState<PromptOptions>(DEFAULT_PROMPT_OPTIONS);
  const [step, setStep] = useState<Step>("setup");
  const prompt = useMemo(() => (step === "prompt" ? buildGatekeeperPrompt(options) : ""), [step, options]);

  const formRef = useRef<HTMLFormElement>(null);
  const promptRef = useRef<HTMLPreElement>(null);
  // Move focus only after a user-initiated step change, never on first render.
  const focusPending = useRef(false);
  // A setup-step section a link asked for while the prompt step was showing.
  const pendingSection = useRef<string | null>(null);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    if (step === "prompt") {
      promptRef.current?.focus();
      return;
    }
    const section = pendingSection.current;
    pendingSection.current = null;
    const radio = formRef.current?.querySelector<HTMLInputElement>("input:checked");
    if (section === null) {
      radio?.focus();
      return;
    }
    // Jumped here by a link: show the section's start, then focus its first control.
    const target = document.getElementById(section);
    target?.scrollIntoView();
    const control =
      section === HOW_IT_WORKS_SECTION_ID
        ? target?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        : radio;
    control?.focus({ preventScroll: true });
  }, [step]);

  // On the prompt step the setup sections are not rendered, so links to them ("/#setup" in the header
  // nav and footer) would go nowhere. Catch those clicks and return to the setup step instead, keeping
  // every choice (like Edit setup), then bring the section into view and focus its first control.
  useEffect(() => {
    if (step !== "prompt") return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
      const section = samePageSectionId(link.href, window.location.href, SETUP_STEP_SECTIONS);
      if (section === null) return;
      event.preventDefault();
      window.history.pushState(null, "", link.href);
      pendingSection.current = section;
      focusPending.current = true;
      setStep("setup");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [step]);

  const goTo = (next: Step) => {
    focusPending.current = true;
    setStep(next);
  };

  const update = <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: value }));

  return step === "setup" ? (
    <>
      <Hero />
      <HowItWorks />
      <SetupView formRef={formRef} options={options} onChange={update} onGenerate={() => goTo("prompt")} />
    </>
  ) : (
    <PromptView options={options} prompt={prompt} promptRef={promptRef} onEdit={() => goTo("setup")} />
  );
}

interface SetupViewProps {
  formRef: Ref<HTMLFormElement>;
  options: PromptOptions;
  onChange: <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) => void;
  onGenerate: () => void;
}

function SetupView({ formRef, options, onChange, onGenerate }: SetupViewProps) {
  const headingId = useId();
  const notesId = useId();

  return (
    <section id={SETUP_SECTION_ID} aria-labelledby={headingId} className="flex-1">
      <div className={`${pageWrap} flex flex-col gap-4 pt-10 pb-14 sm:gap-6 sm:pt-14 lg:pt-16`}>
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-xl/[26px] font-semibold tracking-[-0.015em] sm:text-[22px]/7">
            Generate your prompt
          </h2>
          <p className="text-sm text-foreground/70 sm:text-[15px]/[22px]">
            Pick your project structure, agent setup, and where you&apos;ll paste the prompt. You can change these
            afterwards.
          </p>
        </div>

        <form
          ref={formRef}
          className="grid max-w-[55rem] gap-5 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            onGenerate();
          }}
        >
          <OptionGroup
            legend="Project structure"
            name="topology"
            options={TOPOLOGIES}
            labels={TOPOLOGY_LABELS}
            rowOnMobile
            value={options.topology}
            onChange={(v) => onChange("topology", v)}
          />
          <OptionGroup
            legend="Target agent setup"
            name="agentMode"
            options={AGENT_MODES}
            labels={AGENT_MODE_SHORT_LABELS}
            descriptions={AGENT_MODE_DESCRIPTIONS}
            value={options.agentMode}
            onChange={(v) => onChange("agentMode", v)}
          />
          <div className="sm:col-span-2">
            <OptionGroup
              legend="Where will you paste the prompt?"
              name="pasteTarget"
              options={PASTE_TARGETS}
              labels={PASTE_TARGET_LABELS}
              descriptions={PASTE_TARGET_DESCRIPTIONS}
              twoColumnsFromSm
              value={options.pasteTarget}
              onChange={(v) => onChange("pasteTarget", v)}
            />
          </div>
          <div className="flex flex-col sm:col-span-2">
            <label htmlFor={notesId} className="mb-2.5 text-sm font-semibold">
              Project notes <span className="font-normal text-foreground/70">(optional)</span>
            </label>
            <textarea
              id={notesId}
              rows={3}
              value={options.projectNotes}
              onChange={(e) => onChange("projectNotes", e.target.value)}
              placeholder="Anything the gatekeeper should know up front: goals, constraints, existing decisions."
              className={`w-full resize-y rounded-control border border-foreground/15 bg-background px-3.5 py-2.5 text-[15px]/[22px] transition-colors duration-150 placeholder:text-foreground/65 hover:border-foreground/40 motion-reduce:transition-none ${focusRing}`}
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className={`${buttonPrimary} ${buttonSizeLg} w-full sm:w-auto`}>
              Generate prompt
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

interface PromptViewProps {
  options: PromptOptions;
  prompt: string;
  promptRef: RefObject<HTMLPreElement | null>;
  onEdit: () => void;
}

const actionButtonSize = "flex-1 px-3 py-1.5 text-sm sm:flex-none";
const inlineCode = "font-mono text-[0.9em] text-foreground";
/** Light/dark panel beside the dark preview window. */
const panel =
  "flex flex-col gap-3 rounded-xl border border-foreground/15 bg-background p-4 shadow-[0_18px_40px_-24px_rgb(2_6_23/0.45)]";

function PromptView({ options, prompt, promptRef, onEdit }: PromptViewProps) {
  const titleId = useId();
  const setupHeadingId = useId();
  const nextHeadingId = useId();
  const [status, setStatus] = useState<ExportStatus | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(resetTimer.current);
    };
  }, []);

  // One message at a time; the latest action replaces the previous one. Only "Copied" auto-clears.
  const showStatus = (next: ExportStatus | null) => {
    clearTimeout(resetTimer.current);
    resetTimer.current = undefined;
    setStatus(next);
    if (next?.kind === "copied") {
      resetTimer.current = setTimeout(() => setStatus(null), COPIED_FEEDBACK_MS);
    }
  };

  const handleCopy = async () => {
    const result = await copyText(prompt);
    if (!mounted.current) return;
    let selected = false;
    if (!result.ok && promptRef.current) {
      // Clipboard blocked: select the prompt so the user can copy it with the keyboard.
      promptRef.current.focus();
      selected = selectElementText(promptRef.current);
    }
    showStatus(copyStatus(result, selected));
  };

  const handleDownload = () => showStatus(downloadStatus(downloadTextFile(GATEKEEPER_FILENAME, prompt)));

  const copied = status?.kind === "copied";
  const hasNotes = normalizeNotes(options.projectNotes) !== "";
  const agent = AGENT_MODE_OPTIONS[options.agentMode];

  return (
    <>
      {/* Compact dark hero under the site header; the lede always sits on solid navy above the fade. */}
      <div className="hero-surface hero-straddle [--fade:4rem] sm:[--fade:5.5rem]">
        <div className={`${pageWrap} flex flex-col gap-2 pt-7 pb-16 sm:pt-11 sm:pb-30`}>
          <h1 id={titleId} className="text-headline font-bold break-words text-hero-fg sm:text-title">
            Your{" "}
            <code className="text-gradient font-mono text-[0.82em] font-semibold tracking-[-0.01em]">
              {GATEKEEPER_FILENAME}
            </code>{" "}
            is ready
          </h1>
          <p className="text-[15px]/[23px] text-hero-lede sm:text-[17px]/[26px]">{PASTE_TARGET_LEDES[options.pasteTarget]}</p>
        </div>
      </div>

      {/* Narrow: Setup, preview, next steps. lg: the preview on the left; Setup and next steps on the right
          (the 1fr last row lets the preview grow without pushing them apart). */}
      <div
        className={`${pageWrap} relative z-1 -mt-10 grid flex-1 content-start gap-5 pb-12 sm:-mt-24 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr] lg:gap-x-8`}
      >
        <section
          aria-labelledby={setupHeadingId}
          className={`${panel} lg:col-start-2 lg:row-start-1 lg:self-start`}
        >
          <h2 id={setupHeadingId} className="text-sm font-semibold">
            Setup
          </h2>
          <dl className="grid gap-2.5 text-sm sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
            <div>
              <dt className="text-[13px]/[18px] text-foreground/70">Project structure</dt>
              <dd>{TOPOLOGY_LABELS[options.topology]}</dd>
            </div>
            <div>
              <dt className="text-[13px]/[18px] text-foreground/70">Target agent setup</dt>
              <dd>
                {agent.label}
                {agent.description ? (
                  <span className="block text-[13px]/[18px] text-foreground/70">{agent.description}</span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-[13px]/[18px] text-foreground/70">Paste into</dt>
              <dd>{PASTE_TARGET_OPTIONS[options.pasteTarget].label}</dd>
            </div>
            <div>
              <dt className="text-[13px]/[18px] text-foreground/70">Project notes</dt>
              <dd>{hasNotes ? "Added" : EMPTY_NOTES_TEXT}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={onEdit}
            className={`${buttonSecondary} ${buttonSizeMd} sm:self-start lg:self-stretch`}
          >
            Edit setup
          </button>
        </section>

        <div className="h-[70vh] min-h-96 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[42rem]">
          <FilePreview
            filename={GATEKEEPER_FILENAME}
            content={prompt}
            contentRef={promptRef}
            actions={
              <>
                <button type="button" onClick={handleCopy} className={`${buttonOnDarkPrimary} ${actionButtonSize}`}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  Copy prompt
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className={`${buttonOnDarkSecondary} ${actionButtonSize}`}
                >
                  <DownloadIcon />
                  Download .md
                </button>
              </>
            }
            status={
              // Always in the DOM so screen readers pick up changes; empty (and unannounced) on first render.
              <div
                role="status"
                aria-live="polite"
                className={
                  status
                    ? `flex items-start gap-2 border-b border-hero-line/11 px-4 py-2 text-sm text-ed-strong ${copied ? "bg-grad-a/10" : "bg-white/5"}`
                    : undefined
                }
              >
                {copied ? <CheckIcon className="mt-0.5 shrink-0 text-grad-a" /> : null}
                {status?.message}
              </div>
            }
          />
        </div>

        <section aria-labelledby={nextHeadingId} className={`${panel} lg:col-start-2 lg:row-start-2 lg:self-start`}>
          <h2 id={nextHeadingId} className="text-sm font-semibold">
            What happens next
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-foreground/80 marker:font-mono marker:font-semibold marker:text-accent">
            {PASTE_TARGET_STEPS[options.pasteTarget].map((step) => (
              <li key={step}>
                {splitInlineCode(step).map((segment, i) =>
                  segment.code ? (
                    <code key={i} className={inlineCode}>
                      {segment.text}
                    </code>
                  ) : (
                    segment.text
                  ),
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function CopyIcon() {
  return (
    <svg {...iconProps}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg {...iconProps} className={className ?? iconProps.className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3" />
    </svg>
  );
}
