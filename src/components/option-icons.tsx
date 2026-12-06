import type { ComponentType } from "react";
import type { AgentMode, PasteTarget, Topology } from "@/lib/config";
import { ClaudeMark } from "./brand-icons";
import {
  AgentsGlyph,
  BrowserGlyph,
  ChatGlyph,
  CodeGlyph,
  DatabaseGlyph,
  OrbitGlyph,
  StackGlyph,
  TerminalGlyph,
} from "./icons";

/** A decorative icon for a setup choice; size and colour come from className. */
export type OptionIcon = ComponentType<{ className?: string }>;

// One icon per choice, shared by the setup form and the How it works step 1 illustration. To use an
// official mark instead of a neutral glyph, add it to brand-icons.tsx and change its line here.

export const TOPOLOGY_ICONS: Record<Topology, OptionIcon> = {
  monorepo: StackGlyph,
  frontend: BrowserGlyph,
  backend: DatabaseGlyph,
};

export const AGENT_MODE_ICONS: Record<AgentMode, OptionIcon> = {
  "multi-agent": AgentsGlyph,
  claude: ClaudeMark,
  codex: CodeGlyph, // neutral: no OpenAI mark without OpenAI's permission
  antigravity: OrbitGlyph, // neutral: no official mark available
};

export const PASTE_TARGET_ICONS: Record<PasteTarget, OptionIcon> = {
  chatbot: ChatGlyph,
  "coding-agent": TerminalGlyph,
};
