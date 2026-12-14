// Configurator selection types, option labels, and normalizers (docs/SCHEMA.md §1, §3).

export const PROJECT_MODES = ["new", "existing"] as const;
export type ProjectMode = (typeof PROJECT_MODES)[number];
export const PROJECT_MODE_LABELS: Record<ProjectMode, string> = {
  new: "New project",
  existing: "Existing project",
};

export const TOPOLOGIES = ["monorepo", "frontend", "backend"] as const;
export type Topology = (typeof TOPOLOGIES)[number];

export const AGENT_MODES = ["multi-agent", "claude", "codex", "antigravity"] as const;
export type AgentMode = (typeof AGENT_MODES)[number];

/** Where the user will paste GATEKEEPER_PROMPT.md: an AI chat (files come back as text) or a coding agent in the repo (writes files itself). */
export const PASTE_TARGETS = ["chatbot", "coding-agent"] as const;
export type PasteTarget = (typeof PASTE_TARGETS)[number];

export interface PromptOptions {
  projectMode: ProjectMode;
  /** Remembered across modes, but used only when starting a new project. */
  topology: Topology;
  agentMode: AgentMode;
  pasteTarget: PasteTarget;
  projectNotes: string;
}

export const TOPOLOGY_LABELS: Record<Topology, string> = {
  monorepo: "Monorepo",
  frontend: "Frontend",
  backend: "Backend",
};

export const AGENT_MODE_LABELS: Record<AgentMode, string> = {
  "multi-agent": "Multi-Agent (Claude Code, OpenAI Codex, Google Antigravity)",
  claude: "Claude Code",
  codex: "OpenAI Codex",
  antigravity: "Google Antigravity",
};

/**
 * How an option is shown in the UI: a short label (the radio's accessible name), optional supporting
 * text, and an optional short badge (a pill on the card, read as part of the radio's description).
 */
export interface OptionDisplay {
  label: string;
  description?: string;
  badge?: string;
}

/**
 * Display copy for the agent setup choices in the UI only. The badge names who makes the tool.
 * The generated prompt keeps using AGENT_MODE_LABELS, so this map never changes prompt output.
 */
export const AGENT_MODE_OPTIONS: Record<AgentMode, OptionDisplay> = {
  "multi-agent": {
    label: "Multi-Agent",
    description: "Claude Code, OpenAI Codex, Google Antigravity",
    badge: "3 tools",
  },
  claude: { label: "Claude Code", badge: "Anthropic" },
  codex: { label: "OpenAI Codex", badge: "OpenAI" },
  antigravity: { label: "Google Antigravity", badge: "Google" },
};

/** Display copy for the paste-target choice (UI only). */
export const PASTE_TARGET_OPTIONS: Record<PasteTarget, OptionDisplay> = {
  chatbot: { label: "AI chat", description: "A new chat, or one where you've already discussed the project" },
  "coding-agent": {
    label: "Coding agent",
    description: "In your repository; it writes the docs to disk itself",
    badge: "Recommended",
  },
};

/** What the user does after copying the prompt, per paste target (docs/FLOWS.md Flow 1). */
export const PASTE_TARGET_STEPS: Record<PasteTarget, readonly string[]> = {
  chatbot: [
    "Paste the prompt into an AI chat: a new chat, or one where you've already discussed the project.",
    "Answer its questions until all six docs are `READY`, then tell it to proceed.",
    "Save the files it prints into your project: `START.md` in the root, and the six docs in a `docs/` folder.",
    "Ask your coding agent to execute `START.md`.",
  ],
  "coding-agent": [
    "Paste the prompt as the first message to your coding agent, in your repository.",
    "Answer its questions until all six docs are `READY`, then tell it to proceed.",
    "It writes `START.md` to your project root and the six docs to `docs/`, then stops for your review.",
    "Ask it to execute `START.md`.",
  ],
};

export const EXISTING_PROJECT_STEPS: Record<PasteTarget, readonly string[]> = {
  "coding-agent": [
    "Paste the prompt into your coding agent in the existing repository.",
    "Check the detected structure and current harness. Resolve gaps and choose whether to include `docs/AGENTS_SETUP.md`.",
    "Review the exact changes and checks. Approve any new or changed hooks individually.",
    "Give final approval to apply the reviewed changes directly. Check the verification report.",
  ],
  chatbot: [
    "Paste the prompt into an AI chat. Share only the redacted excerpts it needs.",
    "Check the inferred structure and current harness. Choose whether to include `docs/AGENTS_SETUP.md`.",
    "Review the proposal, including any hooks, and approve the files and patches you want.",
    "Apply the approved changes manually and run the suggested checks in your repository.",
  ],
};

export const DEFAULT_TOPOLOGY: Topology = "monorepo";
export const DEFAULT_AGENT_MODE: AgentMode = "multi-agent";
export const DEFAULT_PASTE_TARGET: PasteTarget = "coding-agent";
export const EMPTY_NOTES_TEXT = "None yet";
export const PROJECT_NOTES_MAX_LENGTH = 3000;

export const DEFAULT_PROMPT_OPTIONS: PromptOptions = {
  projectMode: "new",
  topology: DEFAULT_TOPOLOGY,
  agentMode: DEFAULT_AGENT_MODE,
  pasteTarget: DEFAULT_PASTE_TARGET,
  projectNotes: "",
};

export function isTopology(value: unknown): value is Topology {
  return typeof value === "string" && (TOPOLOGIES as readonly string[]).includes(value);
}

export function isAgentMode(value: unknown): value is AgentMode {
  return typeof value === "string" && (AGENT_MODES as readonly string[]).includes(value);
}

/** Any unknown value falls back to the default so state is never invalid. */
export function normalizeTopology(value: unknown): Topology {
  return isTopology(value) ? value : DEFAULT_TOPOLOGY;
}

/** Any unknown value falls back to the default so state is never invalid. */
export function normalizeAgentMode(value: unknown): AgentMode {
  return isAgentMode(value) ? value : DEFAULT_AGENT_MODE;
}

export function isPasteTarget(value: unknown): value is PasteTarget {
  return typeof value === "string" && (PASTE_TARGETS as readonly string[]).includes(value);
}

/** Any unknown value falls back to the default so state is never invalid. */
export function normalizePasteTarget(value: unknown): PasteTarget {
  return isPasteTarget(value) ? value : DEFAULT_PASTE_TARGET;
}

/** Normalizes line endings and trims; non-strings become an empty string. */
export function normalizeNotes(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n?/g, "\n").trim();
}

export interface ProjectNotesValidation {
  length: number;
  maxLength: number;
  overBy: number;
  isOverLimit: boolean;
}

const CHARACTER_COUNT_FORMAT = new Intl.NumberFormat("en-US");

export function formatCharacterCount(count: number): string {
  return CHARACTER_COUNT_FORMAT.format(count);
}

/** Measures raw notes length (with normalized line endings) against PROJECT_NOTES_MAX_LENGTH. */
export function validateProjectNotes(value: unknown): ProjectNotesValidation {
  const length = typeof value === "string" ? value.replace(/\r\n?/g, "\n").length : 0;
  const overBy = Math.max(0, length - PROJECT_NOTES_MAX_LENGTH);
  return {
    length,
    maxLength: PROJECT_NOTES_MAX_LENGTH,
    overBy,
    isOverLimit: overBy > 0,
  };
}

/** Text shown in rendered output: empty/whitespace-only notes become `None yet`. */
export function renderNotes(value: unknown): string {
  const notes = normalizeNotes(value);
  return notes === "" ? EMPTY_NOTES_TEXT : notes;
}

export function normalizePromptOptions(input?: Partial<Record<keyof PromptOptions, unknown>>): PromptOptions {
  return {
    projectMode: input?.projectMode === "existing" ? "existing" : "new",
    topology: normalizeTopology(input?.topology),
    agentMode: normalizeAgentMode(input?.agentMode),
    pasteTarget: normalizePasteTarget(input?.pasteTarget),
    projectNotes: normalizeNotes(input?.projectNotes),
  };
}
