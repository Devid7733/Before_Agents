"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { copyText, selectElementText } from "@/lib/export";
import { COPIED_FEEDBACK_MS, emailCopyStatus, type ExportStatus } from "@/lib/export-status";
import { CONTACT_EMAIL, GITHUB_LABEL, GITHUB_URL, LINKEDIN_LABEL, LINKEDIN_URL, MAILTO_HREF } from "@/lib/site-links";
import { CONTACT_SECTION_ID } from "@/lib/site-paths";
import { ArrowUpRight, CheckIcon, CopyIcon, LinkedInMark, MailIcon } from "./icons";
import { GitHubMark } from "./SiteHeader";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { focusRing, pageWrap } from "./styles";

/** Hovering a card's link tints the card (accent edge and faint fill); hover-capable pointers only. */
const cardInteractive =
  "transition-colors duration-150 motion-reduce:transition-none [@media(hover:hover)]:has-[a:hover]:border-accent-line [@media(hover:hover)]:has-[a:hover]:bg-accent-faint";
/** A whole card (or its main part) as one link: hover tints the card, the icon badge and value turn accent. */
const cardLink = `group flex min-w-0 items-center gap-3.5 rounded-xl transition-colors duration-150 motion-reduce:transition-none ${focusRing}`;
const badge =
  "grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-colors duration-150 group-hover:bg-accent group-hover:text-on-accent motion-reduce:transition-none";

/**
 * Contact: email (with Copy email), LinkedIn and GitHub. Rendered on the page outside the two-step
 * Configurator, so "/#contact" works from the setup step and the prompt step alike.
 */
export function ContactSection() {
  const headingId = useId();
  const [status, setStatus] = useState<ExportStatus | null>(null);
  const addressRef = useRef<HTMLSpanElement>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(resetTimer.current);
    };
  }, []);

  const handleCopy = async () => {
    const result = await copyText(CONTACT_EMAIL);
    if (!mounted.current) return;
    // Clipboard blocked: select the address so the user can copy it with the keyboard.
    const selected = !result.ok && addressRef.current !== null && selectElementText(addressRef.current);
    clearTimeout(resetTimer.current);
    const next = emailCopyStatus(result, selected);
    setStatus(next);
    if (next.kind === "copied") resetTimer.current = setTimeout(() => setStatus(null), COPIED_FEEDBACK_MS);
  };

  const copied = status?.kind === "copied";

  return (
    <section
      id={CONTACT_SECTION_ID}
      aria-labelledby={headingId}
      // White in light (it sits between the tinted setup band and footer); the faint grey band in dark.
      className="scroll-mt-6 border-t border-foreground/10 dark:bg-foreground/[0.02]"
    >
      <div
        className={`${pageWrap} grid gap-8 py-14 sm:py-16 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-center lg:gap-x-16 lg:py-20 xl:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)] xl:gap-x-20`}
      >
        <div>
          <p className="text-[13px]/[18px] font-semibold tracking-[0.12em] text-accent uppercase">Contact</p>
          <h2 id={headingId} className="mt-3 text-headline font-bold">
            Questions, ideas, or feedback?
          </h2>
          <p className="mt-3 max-w-[34rem] text-[15px]/[23px] text-foreground/70 sm:text-[17px]/[26px]">
            Reach out by email or on LinkedIn, or open an issue on GitHub for bugs and feature requests.
          </p>
        </div>

        <ul className="flex flex-col gap-3">
          <li>
            <Card className={`${cardInteractive} p-3 sm:p-3.5`}>
              <div className="flex flex-wrap items-center gap-3">
                <a href={MAILTO_HREF} className={`${cardLink} min-w-[13rem] flex-1 p-0.5`}>
                  <span aria-hidden="true" className={badge}>
                    <MailIcon />
                  </span>
                  <CardText label="Email">
                    <span ref={addressRef}>{CONTACT_EMAIL}</span>
                  </CardText>
                </a>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleCopy}
                  className="shrink-0 max-sm:w-full"
                >
                  {copied ? <CheckIcon className="shrink-0 text-accent" /> : <CopyIcon />}
                  Copy email
                </Button>
              </div>
              {/* Always in the DOM so screen readers pick up changes; empty (and unannounced) at first. */}
              <div
                role="status"
                aria-live="polite"
                className={status ? "mt-2.5 flex items-start gap-2 px-0.5 text-[13px]/[18px] text-foreground/70" : undefined}
              >
                {status?.message}
              </div>
            </Card>
          </li>
          <li>
            <Card className={cardInteractive}>
              <ExternalCard href={LINKEDIN_URL} label="LinkedIn" value={LINKEDIN_LABEL} icon={<LinkedInMark />} />
            </Card>
          </li>
          <li>
            <Card className={cardInteractive}>
              <ExternalCard href={GITHUB_URL} label="GitHub" value={GITHUB_LABEL} icon={<GitHubMark />} />
            </Card>
          </li>
        </ul>
      </div>
    </section>
  );
}

/** Small label above the value; the value wraps anywhere rather than overflow a narrow card. */
function CardText({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[13px]/[18px] text-foreground/70">{label}</span>
      <span className="text-[15px]/[22px] font-semibold [overflow-wrap:anywhere] text-foreground transition-colors duration-150 group-hover:text-accent group-hover:underline group-hover:decoration-accent/40 group-hover:underline-offset-3 motion-reduce:transition-none">
        {children}
      </span>
    </span>
  );
}

function ExternalCard({ href, label, value, icon }: { href: string; label: string; value: string; icon: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${cardLink} p-3.5 sm:p-4`}>
      <span aria-hidden="true" className={badge}>
        {icon}
      </span>
      <CardText label={label}>{value}</CardText>
      <ArrowUpRight className="ml-auto shrink-0 text-foreground/50 transition-colors duration-150 group-hover:text-accent motion-reduce:transition-none" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
