"use client";

import { useEffect, useId, useMemo, useRef, useState, type Ref } from "react";
import {
  AGENT_MODE_LABELS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  normalizeNotes,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  type PromptOptions,
} from "@/lib/config";
import { buildGatekeeperPrompt, GATEKEEPER_FILENAME, GATEKEEPER_TARGET_FILES } from "@/lib/gatekeeper-prompt";
import { FilePreview } from "./FilePreview";
import { OptionGroup } from "./OptionGroup";

type Step = "setup" | "prompt";

/** Two-step flow (docs/FLOWS.md Flow 1): set up, then generate and view the prompt. */
export function Configurator() {
  const [options, setOptions] = useState<PromptOptions>(DEFAULT_PROMPT_OPTIONS);
  const [step, setStep] = useState<Step>("setup");
  const prompt = useMemo(() => (step === "prompt" ? buildGatekeeperPrompt(options) : ""), [step, options]);

  const formRef = useRef<HTMLFormElement>(null);
  const promptRef = useRef<HTMLPreElement>(null);
  // Move focus only after a user-initiated step change, never on first render.
  const focusPending = useRef(false);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    if (step === "prompt") promptRef.current?.focus();
    else formRef.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
  }, [step]);

  const goTo = (next: Step) => {
    focusPending.current = true;
    setStep(next);
  };

  const update = <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Gatekeeper Prompt Builder</h1>
        <p className="text-foreground/70">
          {step === "setup" ? (
            <>
              Pick your project structure and agent setup, then generate your{" "}
              <code className="font-mono text-[0.9em]">{GATEKEEPER_FILENAME}</code>.
            </>
          ) : (
            "Paste this into your coding agent as its first message."
          )}
        </p>
      </header>

      {step === "setup" ? (
        <SetupView
          formRef={formRef}
          options={options}
          onChange={update}
          onGenerate={() => goTo("prompt")}
        />
      ) : (
        <PromptView options={options} prompt={prompt} promptRef={promptRef} onEdit={() => goTo("setup")} />
      )}
    </div>
  );
}

interface SetupViewProps {
  formRef: Ref<HTMLFormElement>;
  options: PromptOptions;
  onChange: <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) => void;
  onGenerate: () => void;
}

function SetupView({ formRef, options, onChange, onGenerate }: SetupViewProps) {
  const notesId = useId();
  const filesHeadingId = useId();

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:items-start lg:gap-16">
      <form
        ref={formRef}
        className="flex flex-col gap-6"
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
          value={options.topology}
          onChange={(v) => onChange("topology", v)}
        />
        <OptionGroup
          legend="Target agent setup"
          name="agentMode"
          options={AGENT_MODES}
          labels={AGENT_MODE_LABELS}
          value={options.agentMode}
          onChange={(v) => onChange("agentMode", v)}
        />
        <div className="flex flex-col gap-2">
          <label htmlFor={notesId} className="text-sm font-medium">
            Project notes <span className="font-normal text-foreground/60">(optional)</span>
          </label>
          <textarea
            id={notesId}
            rows={4}
            value={options.projectNotes}
            onChange={(e) => onChange("projectNotes", e.target.value)}
            placeholder="Anything the gatekeeper should know up front: goals, constraints, existing decisions."
            className="resize-y rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm placeholder:text-foreground/40 focus-visible:border-foreground/60 focus-visible:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="submit"
            className="rounded-lg bg-foreground px-4.5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60"
          >
            Generate prompt
          </button>
          <span className="text-sm text-foreground/70">You can change these afterwards.</span>
        </div>
      </form>

      <section
        aria-labelledby={filesHeadingId}
        className="flex flex-col gap-3 border-t border-foreground/15 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
      >
        <h2 id={filesHeadingId} className="text-sm font-medium">
          What the prompt makes your agent write
        </h2>
        <ul className="flex flex-col gap-2.5">
          {GATEKEEPER_TARGET_FILES.map((file) => (
            <li key={file.path} className="flex flex-col text-sm">
              <code className="font-mono text-[13px]">{file.path}</code>
              <span className="text-foreground/70">{file.purpose}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

interface PromptViewProps {
  options: PromptOptions;
  prompt: string;
  promptRef: Ref<HTMLPreElement>;
  onEdit: () => void;
}

function PromptView({ options, prompt, promptRef, onEdit }: PromptViewProps) {
  const setupLabelId = useId();
  const hasNotes = normalizeNotes(options.projectNotes) !== "";
  const setup = [
    TOPOLOGY_LABELS[options.topology],
    AGENT_MODE_LABELS[options.agentMode],
    hasNotes ? "Project notes added" : "No project notes",
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-foreground/15 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span id={setupLabelId} className="text-foreground/70">
            Setup:
          </span>
          <ul aria-labelledby={setupLabelId} className="flex flex-wrap gap-2">
            {setup.map((item) => (
              <li key={item} className="rounded-full border border-foreground/15 px-2.5 py-0.5">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="rounded text-sm font-medium underline underline-offset-4 hover:text-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60"
        >
          Edit setup
        </button>
      </div>

      <div className="h-[70vh] min-h-96">
        <FilePreview filename={GATEKEEPER_FILENAME} content={prompt} contentRef={promptRef} />
      </div>
    </div>
  );
}
