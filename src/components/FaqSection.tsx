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
      "Both. Pick `Coding agent` and paste `GATEKEEPER_PROMPT.md` into your coding agent inside your repository — the agent reads any existing `README.md`, `START.md`, and `docs/*.md` first, summarizes what is already settled, and asks only for what is missing. It also asks before overwriting any existing target file.",
  },
  {
    id: "coding-agent-vs-chat",
    question: "Why is Coding agent recommended over AI chat?",
    answer:
      "In `Coding agent` mode, the agent inspects your repository directly, writes `START.md` and the six `docs/*.md` files to disk for you, and can use its built-in multiple-choice picker instead of long text replies. `AI chat` is still handy if you want to brainstorm in a chat first and save the files manually afterwards.",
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
