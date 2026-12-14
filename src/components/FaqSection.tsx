"use client";

import { useId } from "react";
import { splitInlineCode } from "@/lib/inline-code";
import { FAQ_SECTION_ID } from "@/lib/site-paths";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { pageWrap } from "./styles";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "existing-repo",
    question: "Can I use this on an existing repository, or only new projects?",
    answer:
      "Both. Choose Existing project and paste `GATEKEEPER_PROMPT.md` into a coding agent in your repository. It detects the structure, reviews existing rules, skills, agents and hooks, and shows you the proposed changes for approval. You can include `docs/AGENTS_SETUP.md` as a blueprint. No scaffolding or project specs are required.",
  },
  {
    id: "coding-agent-vs-chat",
    question: "Why is Coding agent recommended over AI chat?",
    answer:
      "A coding agent can inspect your repository and write approved files directly. For a new project it prepares `START.md` and six planning documents. For an existing project it applies the approved harness changes and reports its checks. In AI chat, share only the context needed and apply the files or patches yourself.",
  },
  {
    id: "privacy-local",
    question: "Is anything I type sent to a server or stored?",
    answer:
      "No. Before_Agents is a static app with no backend, no database, and no network calls — your selections and project notes stay in your browser until you copy or download `GATEKEEPER_PROMPT.md`. Leave out passwords, API keys, and confidential data anyway, since you will paste the prompt into your AI tool.",
  },
  {
    id: "supported-agents",
    question: "Which coding agents are supported, and what does Multi-Agent do?",
    answer:
      "It targets Claude Code, OpenAI Codex, and Google Antigravity. Choosing `Multi-Agent` generates native rules, subagents, and hooks for all three tools while sharing skills and hook scripts under `.agents/` (with `.claude/skills` linked to `../.agents/skills`) so you can switch agents without duplicating procedures.",
  },
];

const inlineCode = "font-mono text-[0.9em] text-foreground";

/**
 * Compact 4-question FAQ sitting below #setup and above #contact on the setup step,
 * built with shadcn Accordion.
 */
export function FaqSection() {
  const idBase = useId();
  const headingId = `${idBase}-heading`;

  return (
    <section
      id={FAQ_SECTION_ID}
      aria-labelledby={headingId}
      className="scroll-mt-6 border-t border-band-line bg-background"
    >
      <div
        className={`${pageWrap} grid gap-8 py-14 sm:py-16 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start lg:gap-x-16 lg:py-20 xl:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)] xl:gap-x-20`}
      >
        <div>
          <p className="text-[13px]/[18px] font-semibold tracking-[0.12em] text-accent uppercase">FAQ</p>
          <h2 id={headingId} className="mt-3 text-headline font-bold">
            Before you start
          </h2>
          <p className="mt-3 max-w-[34rem] text-[15px]/[23px] text-foreground/70 sm:text-[17px]/[26px]">
            Quick answers on existing repos, paste targets, privacy, and supported coding agents.
          </p>
        </div>

        <Accordion type="multiple" className="flex flex-col gap-3">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>
                <p>
                  {splitInlineCode(item.answer).map((segment, i) =>
                    segment.code ? (
                      <code key={i} className={inlineCode}>
                        {segment.text}
                      </code>
                    ) : (
                      segment.text
                    ),
                  )}
                </p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
