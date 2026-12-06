// Configurator selection types, option labels, and normalizers (docs/SCHEMA.md §1, §3).

export const TOPOLOGIES = ["monorepo", "frontend", "backend"] as const;
export type Topology = (typeof TOPOLOGIES)[number];

export const AGENT_MODES = ["multi-agent", "claude", "codex", "antigravity"] as const;
export type AgentMode = (typeof AGENT_MODES)[number];

export interface PromptOptions {
  topology: Topology;
  agentMode: AgentMode;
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

export const DEFAULT_TOPOLOGY: Topology = "monorepo";
export const DEFAULT_AGENT_MODE: AgentMode = "multi-agent";
export const EMPTY_NOTES_TEXT = "None yet";

export const DEFAULT_PROMPT_OPTIONS: PromptOptions = {
  topology: DEFAULT_TOPOLOGY,
  agentMode: DEFAULT_AGENT_MODE,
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

/** Normalizes line endings and trims; non-strings become an empty string. */
export function normalizeNotes(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n?/g, "\n").trim();
}

/** Text shown in rendered output: empty/whitespace-only notes become `None yet`. */
export function renderNotes(value: unknown): string {
  const notes = normalizeNotes(value);
  return notes === "" ? EMPTY_NOTES_TEXT : notes;
}

export function normalizePromptOptions(input?: Partial<Record<keyof PromptOptions, unknown>>): PromptOptions {
  return {
    topology: normalizeTopology(input?.topology),
    agentMode: normalizeAgentMode(input?.agentMode),
    projectNotes: normalizeNotes(input?.projectNotes),
  };
}
