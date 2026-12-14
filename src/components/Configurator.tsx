"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import { Download, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  AGENT_MODE_OPTIONS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  EMPTY_NOTES_TEXT,
  EXISTING_PROJECT_STEPS,
  formatCharacterCount,
  normalizeNotes,
  PASTE_TARGET_OPTIONS,
  PASTE_TARGET_STEPS,
  PASTE_TARGETS,
  PROJECT_MODE_LABELS,
  PROJECT_MODES,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  validateProjectNotes,
  type AgentMode,
  type PasteTarget,
  type PromptOptions,
} from "@/lib/config";
import { copyText, downloadTextFile, selectElementText } from "@/lib/export";
import { COPIED_FEEDBACK_MS, copyStatus, downloadStatus, type ExportStatus } from "@/lib/export-status";
import { buildGatekeeperPrompt, GATEKEEPER_FILENAME } from "@/lib/gatekeeper-prompt";
import { AGENT_MODE_HELP } from "@/lib/harness-targets";
import { splitInlineCode } from "@/lib/inline-code";
import { formatSetupChoices, setupSummary } from "@/lib/setup-summary";
import { FAQ_SECTION_ID, HOW_IT_WORKS_SECTION_ID, samePageSectionId, SETUP_SECTION_ID } from "@/lib/site-paths";
import { historyStep, withHistoryStep, type Step } from "@/lib/step-history";
import { FaqSection } from "./FaqSection";
import { FilePreview } from "./FilePreview";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { ArrowLeft, CheckIcon, CopyIcon } from "./icons";
import {
  AGENT_MODE_BADGE_ICONS,
  AGENT_MODE_BADGE_TONES,
  PASTE_TARGET_BADGE_TONES,
  PASTE_TARGET_ICONS,
  TOPOLOGY_ICONS,
} from "./option-icons";
import { OptionGroup } from "./OptionGroup";
import { Button } from "./ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { pageWrap } from "./styles";

/** Brief generating state before transitioning to the prompt view so the button spinner and loading toast register clearly. */
export const GENERATE_DELAY_MS = 450;

/**
 * Writes a history entry for `step` (pushState or replaceState), keeping the router's own data so
 * Next.js can traverse back to it without reloading (see src/lib/step-history.ts).
 */
function writeStepHistory(method: "pushState" | "replaceState", step: Step, routerState: unknown, url?: string) {
  window.history[method](withHistoryStep(step, window.history.state, routerState), "", url);
}

/**
 * Setup-step sections that links elsewhere on the page (header nav or footer) can jump to. Contact is
 * not one: it is rendered outside the Configurator on both steps, so "/#contact" just scrolls.
 */
const SETUP_STEP_SECTIONS: readonly string[] = [SETUP_SECTION_ID, HOW_IT_WORKS_SECTION_ID, FAQ_SECTION_ID];

// Short card labels, second lines and maker badges for the agent setup radios (UI only; the prompt uses
// AGENT_MODE_LABELS).
const AGENT_MODE_SHORT_LABELS = Object.fromEntries(
  AGENT_MODES.map((mode) => [mode, AGENT_MODE_OPTIONS[mode].label]),
) as Record<AgentMode, string>;
const AGENT_MODE_DESCRIPTIONS = Object.fromEntries(
  AGENT_MODES.map((mode) => [mode, AGENT_MODE_OPTIONS[mode].description]),
) as Partial<Record<AgentMode, string>>;
const AGENT_MODE_BADGES = Object.fromEntries(
  AGENT_MODES.map((mode) => [mode, AGENT_MODE_OPTIONS[mode].badge]),
) as Partial<Record<AgentMode, string>>;

const PASTE_TARGET_LABELS = Object.fromEntries(
  PASTE_TARGETS.map((target) => [target, PASTE_TARGET_OPTIONS[target].label]),
) as Record<PasteTarget, string>;
const PASTE_TARGET_DESCRIPTIONS = Object.fromEntries(
  PASTE_TARGETS.map((target) => [target, PASTE_TARGET_OPTIONS[target].description]),
) as Partial<Record<PasteTarget, string>>;
const PASTE_TARGET_BADGES = Object.fromEntries(
  PASTE_TARGETS.map((target) => [target, PASTE_TARGET_OPTIONS[target].badge]),
) as Partial<Record<PasteTarget, string>>;

/** One-line instruction under the prompt view's heading; the full steps are in "What happens next". */
const PASTE_TARGET_LEDES: Record<PasteTarget, string> = {
  chatbot: "Paste it into an AI chat, new or already discussing the project.",
  "coding-agent": "Paste it as the first message to your coding agent, in your repository.",
};

const EXISTING_TARGET_DESCRIPTIONS: Record<PasteTarget, string> = {
  chatbot: "Share redacted excerpts and receive files or patches to apply yourself.",
  "coding-agent": "Your agent inspects the repository and applies only approved changes.",
};

function promptIntroduction(options: PromptOptions) {
  if (options.projectMode === "new") return PASTE_TARGET_LEDES[options.pasteTarget];
  return options.pasteTarget === "coding-agent"
    ? "Paste it into your coding agent in the existing repository to review your harness."
    : "Paste it into an AI chat to prepare harness files and patches for your existing project.";
}

/** Two-step flow (docs/FLOWS.md Flow 1): set up, then generate and view the prompt. */
export function Configurator() {
  const [options, setOptions] = useState<PromptOptions>(DEFAULT_PROMPT_OPTIONS);
  const [step, setStep] = useState<Step>("setup");
  const [isGenerating, setIsGenerating] = useState(false);
  const prompt = useMemo(() => (step === "prompt" ? buildGatekeeperPrompt(options) : ""), [step, options]);

  const formRef = useRef<HTMLFormElement>(null);
  const promptHeroRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLPreElement>(null);
  const generateTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const generateToastId = useRef<string | number | undefined>(undefined);
  // Move focus only after a user-initiated step change, never on first render.
  const focusPending = useRef(false);
  // A setup-step section to land on when returning to the setup step.
  const pendingSection = useRef<string | null>(null);
  // Whether returning to setup should scroll smoothly (in-page nav links) or stay right at the section (Back/Edit).
  const pendingSmoothScroll = useRef(true);
  // The step on screen, for the popstate listener; and the router's history data from load.
  const stepRef = useRef<Step>(step);
  const routerState = useRef<unknown>(null);
  // The pending focus comes from Back/Forward (applied after history traversal settles, see below).
  const focusFromHistory = useRef(false);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    return () => {
      clearTimeout(generateTimer.current);
      generateTimer.current = undefined;
    };
  }, []);

  // Browser Back/Forward move between the steps. Generate prompt pushes a "prompt" entry; popstate
  // to an entry we wrote shows its step (focus as with Edit setup / Generate). Fragment links and
  // other entries carry no step and are left alone.
  useEffect(() => {
    routerState.current = window.history.state;
    // A reload on the prompt entry has no prompt to show (nothing is saved), so it becomes a setup entry.
    if (historyStep(window.history.state) === "prompt") {
      writeStepHistory("replaceState", "setup", routerState.current);
    }
    const onPopState = (event: PopStateEvent) => {
      const next = historyStep(event.state);
      if (next === null || next === stepRef.current) return;
      if (generateTimer.current !== undefined) {
        clearTimeout(generateTimer.current);
        generateTimer.current = undefined;
        if (generateToastId.current !== undefined) {
          toast.dismiss(generateToastId.current);
          generateToastId.current = undefined;
        }
        setIsGenerating(false);
      }
      // Returning to setup lands straight on the requested section ("#how-it-works", "#faq", "#setup") or #setup.
      pendingSection.current =
        next === "setup"
          ? (samePageSectionId(window.location.href, window.location.href, SETUP_STEP_SECTIONS) ?? SETUP_SECTION_ID)
          : null;
      pendingSmoothScroll.current = false;
      focusPending.current = true;
      focusFromHistory.current = true;
      setStep(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Before the browser paints an instant step switch (entering prompt or returning via Back/Edit),
  // place the viewport directly at the destination so it never flashes y=0 or slides down from the top.
  // Note: CSS `html { scroll-behavior: smooth }` causes `behavior: "auto"` to smooth-scroll, so `"instant"`
  // is required to stay put without sliding.
  useLayoutEffect(() => {
    if (!focusPending.current) return;
    if (step === "prompt") {
      promptHeroRef.current?.scrollIntoView?.({ behavior: "instant", block: "start" });
      return;
    }
    if (!pendingSmoothScroll.current && pendingSection.current !== null) {
      document.getElementById(pendingSection.current)?.scrollIntoView?.({ behavior: "instant" });
    }
  }, [step]);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    const fromHistory = focusFromHistory.current;
    focusFromHistory.current = false;

    const focusStep = () => {
      if (step === "prompt") {
        promptHeroRef.current?.scrollIntoView?.({ behavior: "instant", block: "start" });
        promptRef.current?.focus({ preventScroll: true });
        return;
      }
      const section = pendingSection.current;
      const smooth = pendingSmoothScroll.current;
      pendingSection.current = null;
      pendingSmoothScroll.current = true;
      const radio = formRef.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      if (section === null) {
        radio?.focus();
        return;
      }
      const target = document.getElementById(section);
      if (smooth) {
        const reduced =
          typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target?.scrollIntoView?.({ behavior: reduced ? "auto" : "smooth" });
      } else {
        target?.scrollIntoView?.({ behavior: "instant" });
      }
      const control =
        section === HOW_IT_WORKS_SECTION_ID
          ? target?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
          : section === FAQ_SECTION_ID
            ? target?.querySelector<HTMLElement>('[data-slot="accordion-trigger"]')
            : radio;
      control?.focus({ preventScroll: true });
    };

    if (!fromHistory) {
      focusStep();
      return;
    }
    // Back/Forward: Chrome and Next.js App Router can still be finishing scroll/focus restoration across
    // the traversal commit, so re-apply instant positioning and focus once traversal settles.
    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(focusStep);
    });
    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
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
      writeStepHistory("pushState", "setup", routerState.current, link.href);
      pendingSection.current = section;
      pendingSmoothScroll.current = true;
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

  // Show a brief loading state on the button and toast, then mark this entry as setup and push prompt.
  const generate = () => {
    if (isGenerating) return;
    setIsGenerating(true);
    const introduction = promptIntroduction(options);
    const toastId = toast.loading(`Generating ${GATEKEEPER_FILENAME}...`, {
      description: "Tailoring setup instructions to your choices.",
    });
    generateToastId.current = toastId;
    generateTimer.current = setTimeout(() => {
      generateTimer.current = undefined;
      generateToastId.current = undefined;
      setIsGenerating(false);
      writeStepHistory("replaceState", "setup", routerState.current);
      writeStepHistory("pushState", "prompt", routerState.current);
      goTo("prompt");
      toast.success(`${GATEKEEPER_FILENAME} is ready`, {
        id: toastId,
        description: introduction,
      });
    }, GENERATE_DELAY_MS);
  };

  // Back to setup / Edit setup: on our prompt entry, step back through history so Back and Forward stay
  // in step (popstate then lands cleanly on #setup and focuses the checked radio); otherwise switch directly.
  const backToSetup = () => {
    if (historyStep(window.history.state) === "prompt") {
      window.history.back();
      return;
    }
    writeStepHistory("replaceState", "setup", routerState.current);
    pendingSection.current = SETUP_SECTION_ID;
    pendingSmoothScroll.current = false;
    goTo("setup");
  };

  const update = <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: value }));

  return step === "setup" ? (
    <>
      <Hero />
      <HowItWorks />
      <SetupView
        formRef={formRef}
        options={options}
        isGenerating={isGenerating}
        onChange={update}
        onGenerate={generate}
      />
      <FaqSection />
    </>
  ) : (
    <PromptView
      options={options}
      prompt={prompt}
      promptHeroRef={promptHeroRef}
      promptRef={promptRef}
      onBack={backToSetup}
    />
  );
}

interface SetupViewProps {
  formRef: Ref<HTMLFormElement>;
  options: PromptOptions;
  isGenerating: boolean;
  onChange: <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) => void;
  onGenerate: () => void;
}

/** Small headings in the setup workspace's side column. */
const asideHeading = "text-[15px]/[22px] font-semibold";

function SetupView({ formRef, options, isGenerating, onChange, onGenerate }: SetupViewProps) {
  const headingId = useId();
  const notesId = useId();
  const summary = setupSummary(options);
  const existing = options.projectMode === "existing";
  const notesValidation = validateProjectNotes(options.projectNotes);
  const overLimit = notesValidation.isOverLimit;
  const countId = `${notesId}-count`;
  const errorId = `${notesId}-error`;
  const descriptionId = `${notesId}-description`;
  const notesDescribedBy = overLimit ? `${countId} ${errorId} ${descriptionId}` : `${countId} ${descriptionId}`;

  // The core tool, as prominent as the hero's editor: one full-width workspace card on a tinted band.
  // From lg the choices fill the left; notes, a live summary, and Generate sit on the right and stay
  // in view (sticky) while the choices scroll. Below lg it is one column in that order.
  return (
    <section
      id={SETUP_SECTION_ID}
      aria-labelledby={headingId}
      // relative z-20: its own stacking context above the header (they never overlap). Without it, Chrome
      // assumes the sticky side column may overlap the header, composites the header and drops its
      // subpixel text antialiasing.
      className="relative z-20 flex-1 scroll-mt-6 border-t border-band-line bg-band"
    >
      <div className={`${pageWrap} pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20`}>
        {/* No overflow clipping here: it would stop the side column from sticking. */}
        <Card className="border-workspace-line shadow-[0_1px_2px_rgb(16_36_84/0.06),0_32px_64px_-36px_var(--card-shadow)] dark:shadow-[0_24px_56px_-28px_rgb(0_0_0/0.9)]">
          <CardHeader>
            <CardTitle>
              <h2 id={headingId} className="text-xl/[26px] font-semibold tracking-[-0.015em] sm:text-2xl/8">
                Generate your prompt
              </h2>
            </CardTitle>
            <CardDescription className="sm:text-[15px]/[22px]">
              Choose a project mode, agent setup and where you&apos;ll paste the prompt. You can change these afterwards.
            </CardDescription>
          </CardHeader>

          <form
            ref={formRef}
            className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
            onSubmit={(e) => {
              e.preventDefault();
              if (overLimit || isGenerating) return;
              onGenerate();
            }}
          >
            <div className="flex min-w-0 flex-col gap-7 p-4 sm:p-8">
              <OptionGroup
                legend="Project mode"
                name="projectMode"
                options={PROJECT_MODES}
                labels={PROJECT_MODE_LABELS}
                descriptions={{
                  new: "Plan specs and setup from scratch.",
                  existing: "Set up or update an agent harness.",
                }}
                columns="sm:grid-cols-2"
                value={options.projectMode}
                onChange={(v) => onChange("projectMode", v)}
              />
              {!existing && (
                <OptionGroup
                  legend="Project structure"
                  name="topology"
                  options={TOPOLOGIES}
                  labels={TOPOLOGY_LABELS}
                  icons={TOPOLOGY_ICONS}
                  columns="sm:grid-cols-3"
                  value={options.topology}
                  onChange={(v) => onChange("topology", v)}
                />
              )}
              <OptionGroup
                legend="Target agent setup"
                name="agentMode"
                options={AGENT_MODES}
                labels={AGENT_MODE_SHORT_LABELS}
                descriptions={AGENT_MODE_DESCRIPTIONS}
                badges={AGENT_MODE_BADGES}
                badgeIcons={AGENT_MODE_BADGE_ICONS}
                badgeTones={AGENT_MODE_BADGE_TONES}
                helps={AGENT_MODE_HELP}
                columns="sm:grid-cols-2 lg:grid-cols-1"
                value={options.agentMode}
                onChange={(v) => onChange("agentMode", v)}
              />
              <OptionGroup
                legend="Where will you paste the prompt?"
                name="pasteTarget"
                options={PASTE_TARGETS}
                labels={PASTE_TARGET_LABELS}
                descriptions={existing ? EXISTING_TARGET_DESCRIPTIONS : PASTE_TARGET_DESCRIPTIONS}
                badges={PASTE_TARGET_BADGES}
                badgeTones={PASTE_TARGET_BADGE_TONES}
                icons={PASTE_TARGET_ICONS}
                columns="sm:grid-cols-2 lg:grid-cols-1"
                value={options.pasteTarget}
                onChange={(v) => onChange("pasteTarget", v)}
              />
            </div>

            <div className="min-w-0 rounded-b-[15px] border-t border-card-line bg-workspace-aside lg:rounded-bl-none lg:border-t-0 lg:border-l">
              <div className="flex flex-col gap-6 p-4 sm:p-8 lg:sticky lg:top-6">
                <div className="flex flex-col">
                  <Label htmlFor={notesId} className={`mb-3 ${asideHeading}`}>
                    Project notes <span className="font-normal text-foreground/70">(optional)</span>
                  </Label>
                  <Textarea
                    id={notesId}
                    aria-describedby={notesDescribedBy}
                    aria-invalid={overLimit || undefined}
                    rows={8}
                    value={options.projectNotes}
                    onChange={(e) => onChange("projectNotes", e.target.value)}
                    placeholder={
                      existing
                        ? "Which workspace, conventions or workflows should the harness cover?"
                        : "Anything the gatekeeper should know up front: goals, constraints, existing decisions."
                    }
                    // 8 rows from sm; shorter on phones so Generate stays close (still resizable).
                    className="max-sm:h-32"
                  />
                  <p
                    id={countId}
                    className={`mt-2 text-right text-sm tabular-nums ${
                      overLimit ? "font-semibold text-danger" : "text-foreground/70"
                    }`}
                  >
                    {formatCharacterCount(notesValidation.length)} / {formatCharacterCount(notesValidation.maxLength)}{" "}
                    characters
                  </p>
                  {overLimit ? (
                    <p id={errorId} className="mt-1.5 text-sm font-semibold text-danger">
                      Shorten your notes by {formatCharacterCount(notesValidation.overBy)}{" "}
                      {notesValidation.overBy === 1 ? "character" : "characters"}. Share the full brief during the AI
                      interview.
                    </p>
                  ) : null}
                  <p id={descriptionId} className="mt-2 text-sm text-foreground/70">
                    Your notes are included in the prompt you share with your AI tool. Leave out passwords, API keys, and confidential data.
                  </p>
                </div>

                {/* Updates as you pick; deliberately not a live region, so nothing is announced on each change. */}
                <div>
                  <h3 className={asideHeading}>Your setup</h3>
                  <p className="mt-1.5 text-[15px]/[22px] text-foreground">{formatSetupChoices(summary)}</p>
                  <p className="mt-0.5 text-[13.5px]/5 text-foreground/70">Project notes: {summary.notes}</p>
                  {existing && (
                    <p className="mt-3 text-sm text-foreground/80">
                      {options.pasteTarget === "coding-agent"
                        ? "Your coding agent detects the project structure after you paste the prompt."
                        : "AI chat infers the project structure from the context you share."}{" "}
                      Review rules, skills, agents and hooks before approval. The setup blueprint is optional.
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={overLimit || isGenerating}
                  aria-busy={isGenerating || undefined}
                  size="raw"
                  className="w-full px-5 py-3.5 text-base"
                >
                  {isGenerating ? (
                    <>
                      <Loader2Icon aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
                      Generating...
                    </>
                  ) : (
                    "Generate prompt"
                  )}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </div>
    </section>
  );
}

interface PromptViewProps {
  options: PromptOptions;
  prompt: string;
  promptHeroRef: RefObject<HTMLDivElement | null>;
  promptRef: RefObject<HTMLPreElement | null>;
  /** Back to setup with every choice kept (the Back button and Edit setup). */
  onBack: () => void;
}

const actionButtonSize = "flex-1 px-3 py-1.5 text-sm sm:flex-none";
const inlineCode = "font-mono text-[0.9em] text-foreground";
/** Light/dark panel beside the dark preview window. */
const panel =
  "flex flex-col gap-3 rounded-xl border-panel-line p-4 shadow-[0_18px_40px_-24px_var(--panel-shadow)] dark:shadow-[0_18px_40px_-24px_var(--panel-shadow)]";

function PromptView({ options, prompt, promptHeroRef, promptRef, onBack }: PromptViewProps) {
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
  const existing = options.projectMode === "existing";
  const nextSteps = existing ? EXISTING_PROJECT_STEPS : PASTE_TARGET_STEPS;

  return (
    <>
      {/* Compact hero under the site header; the lede always sits on the solid part above the fade. */}
      <div ref={promptHeroRef} className="hero-surface hero-straddle [--fade:4rem] sm:[--fade:5.5rem]">
        <div className={`${pageWrap} flex flex-col gap-2 pt-5 pb-16 sm:pt-8 sm:pb-30`}>
          <Button
            type="button"
            variant="heroChip"
            size="raw"
            onClick={onBack}
            className="mb-2 self-start gap-1.5 px-3.5 py-1.5 text-sm"
          >
            <ArrowLeft />
            Back to setup
          </Button>
          <h1 id={titleId} className="text-headline font-bold break-words text-hero-fg sm:text-title">
            Your{" "}
            <code className="text-gradient font-mono text-[clamp(1.125rem,5.2vw,1.625rem)] font-semibold tracking-[-0.01em] sm:text-[0.82em]">
              {GATEKEEPER_FILENAME}
            </code>{" "}
            is ready
          </h1>
          <p className="text-[15px]/[23px] text-hero-lede sm:text-[17px]/[26px]">{promptIntroduction(options)}</p>
        </div>
      </div>

      {/* The preview is the main element. Narrow: Setup, preview, next steps. lg: the preview wide on the
          left (min(80vh, 60rem) tall, at least 28rem); Setup and next steps stacked in a narrower right
          column (the 1fr last row lets the preview grow without pushing them apart). */}
      <div
        className={`${pageWrap} relative z-1 -mt-10 grid flex-1 content-start gap-5 pb-12 sm:-mt-24 lg:grid-cols-[minmax(0,1fr)_18.75rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 xl:grid-cols-[minmax(0,1fr)_20rem]`}
      >
        <Card className={`${panel} lg:col-start-2 lg:row-start-1 lg:self-start`}>
          <section aria-labelledby={setupHeadingId} className="flex flex-col gap-3">
            <h2 id={setupHeadingId} className="text-sm font-semibold">
              Setup
            </h2>
            <dl className="grid gap-2.5 text-sm sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
              <div>
                <dt className="text-[13px]/[18px] text-foreground/70">Project mode</dt>
                <dd>{PROJECT_MODE_LABELS[options.projectMode]}</dd>
              </div>
              <div>
                <dt className="text-[13px]/[18px] text-foreground/70">Project structure</dt>
                <dd>{existing ? "Automatic detection" : TOPOLOGY_LABELS[options.topology]}</dd>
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
            <Button
              type="button"
              variant="secondary"
              size="raw"
              onClick={onBack}
              className="px-3.5 py-2 text-sm sm:self-start lg:self-stretch"
            >
              Edit setup
            </Button>
          </section>
        </Card>

        <div className="h-[min(80vh,60rem)] min-h-[28rem] lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <FilePreview
            filename={GATEKEEPER_FILENAME}
            content={prompt}
            contentRef={promptRef}
            actions={
              <>
                <Button type="button" variant="darkPrimary" size="raw" onClick={handleCopy} className={actionButtonSize}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  Copy prompt
                </Button>
                <Button
                  type="button"
                  variant="darkSecondary"
                  size="raw"
                  onClick={handleDownload}
                  className={actionButtonSize}
                >
                  <Download aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
                  Download .md
                </Button>
              </>
            }
            status={
              // Always in the DOM so screen readers pick up changes; empty (and unannounced) on first render.
              <div
                role="status"
                aria-live="polite"
                className={
                  status
                    ? `flex items-start gap-2 border-b border-ed-line/11 px-4 py-2 text-sm text-ed-strong ${copied ? "bg-ed-accent/10" : "bg-white/5"}`
                    : undefined
                }
              >
                {copied ? <CheckIcon className="mt-0.5 shrink-0 text-ed-accent" /> : null}
                {status?.message}
              </div>
            }
          />
        </div>

        <Card className={`${panel} lg:col-start-2 lg:row-start-2 lg:self-start`}>
          <section aria-labelledby={nextHeadingId} className="flex flex-col gap-3">
            <h2 id={nextHeadingId} className="text-sm font-semibold">
              What happens next
            </h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-foreground/80 marker:font-mono marker:font-semibold marker:text-accent">
              {nextSteps[options.pasteTarget].map((step) => (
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
        </Card>
      </div>
    </>
  );
}
