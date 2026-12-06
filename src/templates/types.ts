import type { PromptOptions } from "@/lib/config";

export type TemplateOptions = Pick<PromptOptions, "topology" | "agentMode">;

/** Exportable template item (docs/SCHEMA.md §2). */
export interface TemplateItem {
  id: string;
  filename: string;
  suggestedPath: string;
  content: string;
}
