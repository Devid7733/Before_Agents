import { normalizeAgentMode, normalizeTopology } from "@/lib/config";
import { buildAgentsTemplate } from "./agents";
import {
  buildAgentsSetupTemplate,
  buildArchitectureTemplate,
  buildFlowsTemplate,
  buildPlanTemplate,
  buildPrdTemplate,
  buildSchemaTemplate,
} from "./docs";
import { buildStartTemplate } from "./start";
import type { TemplateItem, TemplateOptions } from "./types";

export type { TemplateItem, TemplateOptions } from "./types";

interface TemplateDefinition {
  id: string;
  suggestedPath: string;
  build: (options: TemplateOptions) => string;
}

const DEFINITIONS = [
  { id: "start", suggestedPath: "START.md", build: buildStartTemplate },
  { id: "agents", suggestedPath: "AGENTS.md", build: buildAgentsTemplate },
  { id: "prd", suggestedPath: "docs/PRD.md", build: buildPrdTemplate },
  { id: "flows", suggestedPath: "docs/FLOWS.md", build: buildFlowsTemplate },
  { id: "architecture", suggestedPath: "docs/ARCHITECTURE.md", build: buildArchitectureTemplate },
  { id: "schema", suggestedPath: "docs/SCHEMA.md", build: buildSchemaTemplate },
  { id: "plan", suggestedPath: "docs/PLAN.md", build: buildPlanTemplate },
  { id: "agents-setup", suggestedPath: "docs/AGENTS_SETUP.md", build: buildAgentsSetupTemplate },
] as const satisfies readonly TemplateDefinition[];

export type TemplateId = (typeof DEFINITIONS)[number]["id"];
export const TEMPLATE_IDS: readonly TemplateId[] = DEFINITIONS.map((d) => d.id);
export const DEFAULT_TEMPLATE_ID: TemplateId = "start";

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function normalizeTemplateId(value: unknown): TemplateId {
  return isTemplateId(value) ? value : DEFAULT_TEMPLATE_ID;
}

/** Builds every starter template for the selected topology and agent mode. Deterministic. */
export function buildTemplates(input?: { topology?: unknown; agentMode?: unknown }): TemplateItem[] {
  const options: TemplateOptions = {
    topology: normalizeTopology(input?.topology),
    agentMode: normalizeAgentMode(input?.agentMode),
  };
  return DEFINITIONS.map((d) => ({
    id: d.id,
    filename: d.suggestedPath.split("/").pop() ?? d.suggestedPath,
    suggestedPath: d.suggestedPath,
    content: d.build(options),
  }));
}
