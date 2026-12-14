import type { ReactNode } from "react";
import { ListOrdered, Scale, SlidersHorizontal } from "lucide-react";
import { GITHUB_URL, LINKEDIN_URL, MAILTO_HREF } from "@/lib/site-links";
import { HOW_IT_WORKS_HREF, LICENSE_HREF, SETUP_HREF } from "@/lib/site-paths";
import { ArrowRight, LinkedInMark, MailIcon } from "./icons";
import { BrandMark, GitHubMark } from "./SiteHeader";
import { Button } from "./ui/button";
import { focusRing, pageWrap } from "./styles";

// Root-relative (see src/lib/site-paths.ts), so they also work from the 404 page and under a base path.
export const FOOTER_SETUP_HREF = SETUP_HREF;
export const FOOTER_HOW_IT_WORKS_HREF = HOW_IT_WORKS_HREF;
export { LICENSE_HREF };

interface FooterLink {
  label: string;
  href: string;
  icon: ReactNode;
  /** Opens in a new tab and says so to screen readers. */
  external?: boolean;
}

interface FooterColumn {
  heading: string;
  links: FooterLink[];
}

/** Only real destinations. Add a column or a link here; the grid takes care of the layout. */
const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: "Product",
    links: [
      { label: "How it works", href: FOOTER_HOW_IT_WORKS_HREF, icon: <ListOrdered aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} /> },
      { label: "Start setup", href: FOOTER_SETUP_HREF, icon: <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} /> },
    ],
  },
  {
    heading: "Open source",
    links: [
      { label: "GitHub", href: GITHUB_URL, icon: <GitHubMark />, external: true },
      { label: "License", href: LICENSE_HREF, icon: <Scale aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} /> },
    ],
  },
  {
    heading: "Contact",
    links: [
      { label: "Email", href: MAILTO_HREF, icon: <MailIcon /> },
      { label: "LinkedIn", href: LINKEDIN_URL, icon: <LinkedInMark />, external: true },
    ],
  },
];

// Hover turns the link and its icon accent (5.2:1 on the light band, 8.2:1 in dark).
const linkClass = `inline-flex items-center gap-2.5 rounded text-[15px]/[22px] text-foreground/80 transition-colors duration-150 hover:text-accent motion-reduce:transition-none [&>svg]:text-foreground/60 hover:[&>svg]:text-accent ${focusRing}`;

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-foreground/10 bg-band">
      <div className={`${pageWrap} pt-12 sm:pt-16`}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          <div className="flex flex-col items-start gap-4">
            <p className="inline-flex items-center gap-2.5 text-lg/6 font-semibold tracking-[-0.01em]">
              <BrandMark />
              Before_Agents
            </p>
            <p className="text-[15px]/[22px] text-foreground/70">
              Plan and lock your specs before your agent writes code.
            </p>
            <Button asChild variant="pill" size="pillMd" className="mt-1">
              <a href={FOOTER_SETUP_HREF}>
                Start setup
                <ArrowRight />
              </a>
            </Button>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] lg:flex lg:gap-x-20">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading} className="min-w-0">
                <h2 className="text-xs/4 font-semibold tracking-[0.12em] text-accent uppercase">{column.heading}</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className={linkClass}
                        {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {link.icon}
                        {link.label}
                        {link.external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <p className="mt-12 border-t border-foreground/10 pt-6 text-[13px]/[18px] text-foreground/70">
          © 2026 Before_Agents ·{" "}
          <a
            href={LICENSE_HREF}
            className={`rounded underline underline-offset-3 transition-colors duration-150 hover:text-accent motion-reduce:transition-none ${focusRing}`}
          >
            MIT License
          </a>
        </p>
      </div>

      {/* Decorative wordmark: very low contrast in both themes (a faint blue fading down in light), sized to
          the viewport, clipped by the footer. */}
      <div aria-hidden="true" className="pointer-events-none mt-8 overflow-hidden px-4 text-center select-none sm:mt-12">
        <span className="inline-block bg-linear-to-b from-wordmark-from to-wordmark-to bg-clip-text pb-[0.24em] text-[clamp(2.25rem,13.2vw,13.5rem)]/[0.9] font-bold tracking-[-0.055em] whitespace-nowrap text-transparent">
          Before_Agents
        </span>
      </div>
    </footer>
  );
}
