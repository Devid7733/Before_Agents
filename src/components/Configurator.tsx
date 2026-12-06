"use client";

import { useId, useMemo, useState } from "react";
import {
  AGENT_MODE_LABELS,
  AGENT_MODES,
  DEFAULT_PROMPT_OPTIONS,
  TOPOLOGIES,
  TOPOLOGY_LABELS,
  type PromptOptions,
} from "@/lib/config";
import { buildGatekeeperPrompt, GATEKEEPER_FILENAME } from "@/lib/gatekeeper-prompt";
import { OptionGroup } from "./OptionGroup";
import { PromptPreview } from "./PromptPreview";

export function Configurator() {
  const [options, setOptions] = useState<PromptOptions>(DEFAULT_PROMPT_OPTIONS);
  const prompt = useMemo(() => buildGatekeeperPrompt(options), [options]);
  const notesId = useId();

  const update = <K extends keyof PromptOptions>(key: K, value: PromptOptions[K]) =>
    setOptions((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
        <OptionGroup
          legend="Project structure"
          name="topology"
          options={TOPOLOGIES}
          labels={TOPOLOGY_LABELS}
          value={options.topology}
          onChange={(v) => update("topology", v)}
        />
        <OptionGroup
          legend="Target agent setup"
          name="agentMode"
          options={AGENT_MODES}
          labels={AGENT_MODE_LABELS}
          value={options.agentMode}
          onChange={(v) => update("agentMode", v)}
        />
        <div className="flex flex-col gap-2">
          <label htmlFor={notesId} className="text-sm font-medium">
            Project notes <span className="font-normal text-foreground/60">(optional)</span>
          </label>
          <textarea
            id={notesId}
            rows={5}
            value={options.projectNotes}
            onChange={(e) => update("projectNotes", e.target.value)}
            placeholder="Anything the gatekeeper should know up front: goals, constraints, existing decisions."
            className="resize-y rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm placeholder:text-foreground/40 focus-visible:border-foreground/60 focus-visible:outline-none"
          />
        </div>
      </form>

      <div className="lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
        <PromptPreview filename={GATEKEEPER_FILENAME} content={prompt} />
      </div>
    </div>
  );
}
