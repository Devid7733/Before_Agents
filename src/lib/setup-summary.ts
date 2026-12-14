// "Your setup" summary beside the setup form: the current choices as short labels, and whether
// project notes were added. Pure, so the live summary and its tests share one source.

import {
  AGENT_MODE_OPTIONS,
  EMPTY_NOTES_TEXT,
  normalizeNotes,
  PASTE_TARGET_OPTIONS,
  PROJECT_MODE_LABELS,
  TOPOLOGY_LABELS,
  type PromptOptions,
} from "./config";

/** Shown for project notes once they hold more than whitespace. */
export const NOTES_ADDED_TEXT = "Added";

/** Joins the choice labels in the visual summary. */
export const SETUP_SUMMARY_SEPARATOR = " · ";

export interface SetupSummary {
  /** New project structure or existing project, agent setup, paste target. */
  choices: readonly [string, string, string];
  /** NOTES_ADDED_TEXT or EMPTY_NOTES_TEXT. */
  notes: string;
}

export function setupSummary(options: PromptOptions): SetupSummary {
  return {
    choices: [
      options.projectMode === "existing" ? PROJECT_MODE_LABELS.existing : TOPOLOGY_LABELS[options.topology],
      AGENT_MODE_OPTIONS[options.agentMode].label,
      PASTE_TARGET_OPTIONS[options.pasteTarget].label,
    ],
    notes: normalizeNotes(options.projectNotes) === "" ? EMPTY_NOTES_TEXT : NOTES_ADDED_TEXT,
  };
}

/** The choices as one line, e.g. "Monorepo · Multi-Agent · AI chat". */
export function formatSetupChoices(summary: SetupSummary): string {
  return summary.choices.join(SETUP_SUMMARY_SEPARATOR);
}
