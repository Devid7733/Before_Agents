import type { ComponentType } from "react";
import type { AgentMode, PasteTarget, Topology } from "@/lib/config";
import { ClaudeMark, GoogleMark, OpenAIMark } from "./brand-icons";
import { BrowserGlyph, ChatGlyph, DatabaseGlyph, StackGlyph, TerminalGlyph } from "./icons";

/** A decorative icon for a setup choice; size (and colour, unless it has its own) come from className. */
export type OptionIcon = ComponentType<{ className?: string }>;

// Shared by the setup form and the How it works step 1 illustration.

/** Icon per choice, before the label. */
export const TOPOLOGY_ICONS: Record<Topology, OptionIcon> = {
  monorepo: StackGlyph,
  frontend: BrowserGlyph,
  backend: DatabaseGlyph,
};

export const PASTE_TARGET_ICONS: Record<PasteTarget, OptionIcon> = {
  chatbot: ChatGlyph,
  "coding-agent": TerminalGlyph,
};

/**
 * Maker mark inside each agent choice's badge, in the maker's own colours (the badge text is
 * AGENT_MODE_OPTIONS[mode].badge in src/lib/config.ts). Marks live in brand-icons.tsx, with their sources;
 * to change or add one, change its line here. Multi-Agent ("3 tools") has none: it names no single maker.
 */
export const AGENT_MODE_BADGE_ICONS: Partial<Record<AgentMode, OptionIcon>> = {
  claude: ClaudeMark,
  codex: OpenAIMark,
  antigravity: GoogleMark, // Google's "G": Antigravity has no official mark
};

/** Pill tint and edge per agent badge (tokens in globals.css): the maker's colour, neutral for monochrome marks. */
export const AGENT_MODE_BADGE_TONES: Record<AgentMode, string> = {
  "multi-agent": "border-badge-accent-line bg-badge-accent",
  claude: "border-badge-claude-line bg-badge-claude",
  codex: "border-badge-neutral-line bg-badge-neutral", // OpenAI's mark is black or white only
  antigravity: "border-badge-google-line bg-badge-google",
};

/** Pill tint and edge for paste target badges (Coding agent is marked Recommended). */
export const PASTE_TARGET_BADGE_TONES: Partial<Record<PasteTarget, string>> = {
  "coding-agent": "border-badge-accent-line bg-badge-accent",
};
