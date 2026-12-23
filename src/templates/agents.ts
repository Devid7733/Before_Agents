import { AGENT_NAMES, DOC_FILES, HARNESS_FILES, TOPOLOGY_DIRS } from "./harness";
import { code, joinNames, md } from "./md";
import { WORKFLOW_RULE, workflowEntry } from "./spec-driven-dev";
import type { TemplateOptions } from "./types";

export function buildAgentsTemplate({ topology, agentMode }: TemplateOptions): string {
  const names = AGENT_NAMES[agentMode];
  const hasSkillsLink = HARNESS_FILES[agentMode].some((f) => f.linkTo);
  const intro =
    names.length > 1
      ? `Shared rules for every coding agent (${joinNames(names)}) working in this repo.`
      : `Rules for ${names[0]} working in this repo.`;

  return md(
    "# AGENTS.md",
    "",
    intro,
    "",
    "## Project",
    "_TODO: one-paragraph summary of what this project is and who it is for (see `docs/PRD.md`)._",
    "",
    "## Commands",
    "_TODO: install, dev, typecheck, lint, test, and build commands from `docs/ARCHITECTURE.md`._",
    "",
    "## Layout",
    ...TOPOLOGY_DIRS[topology].map((d) => `- ${code(d.path)} — ${d.description}`),
    "- `docs/` — specs (see Docs index)",
    "",
    "_TODO: refine folders to match `docs/ARCHITECTURE.md`._",
    "",
    "## Boundaries",
    `- ${WORKFLOW_RULE}`,
    "- Build one small vertical slice at a time from `docs/PLAN.md`; don't scope ahead.",
    "- Read the relevant `docs/*.md` spec before implementing; ask when a spec is silent instead of guessing.",
    "- Do not edit `docs/*.md` specs unless asked. Session logs and progress diaries do not go in `docs/`.",
    "- Run the verification commands before declaring a slice done.",
    hasSkillsLink && "- Edit skills in `.agents/skills/`, never directly in `.claude/skills/`.",
    "",
    "## Docs index",
    ...DOC_FILES.map((f) => `- ${code(f.path)} — ${f.purpose}`),
    "",
    "## Harness",
    `- Skill \`spec-driven-dev\` — ${code(workflowEntry(agentMode))}`,
    "_TODO: one line per remaining rule, skill, agent, and hook from the Harness Inventory in `docs/AGENTS_SETUP.md` (kind, name, and file path). Keep each item's content in its own file, not here._",
  );
}
