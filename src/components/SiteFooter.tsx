import type { ReactNode } from "react";
import { GITHUB_URL, LINKEDIN_URL, MAILTO_HREF } from "@/lib/site-links";
import { HOW_IT_WORKS_HREF, LICENSE_HREF, SETUP_HREF } from "@/lib/site-paths";
import { ArrowRight, LinkedInMark, MailIcon } from "./icons";
import { BrandMark, GitHubMark } from "./SiteHeader";
import { buttonPrimaryPill, focusRing, iconProps, pageWrap } from "./styles";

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
      { label: "How it works", href: FOOTER_HOW_IT_WORKS_HREF, icon: <StepsIcon /> },
      { label: "Start setup", href: FOOTER_SETUP_HREF, icon: <SlidersIcon /> },
    ],
  },
  {
    heading: "Open source",
    links: [
      { label: "GitHub", href: GITHUB_URL, icon: <GitHubMark />, external: true },
      { label: "License", href: LICENSE_HREF, icon: <ScaleIcon /> },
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
              <BrandMark className="bg-accent text-on-accent" />
              Before_Agents
            </p>
            <p className="text-[15px]/[22px] text-foreground/70">A spec gate before your agent writes code.</p>
            <a href={FOOTER_SETUP_HREF} className={`${buttonPrimaryPill} mt-1 px-4.5 py-2.5 text-sm`}>
              Start setup
              <ArrowRight />
            </a>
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
        <span className="inline-block bg-linear-to-b from-wordmark-from to-wordmark-to bg-clip-text pb-[0.24em] text-[clamp(3rem,15.5vw,13.5rem)]/[0.9] font-bold tracking-[-0.055em] whitespace-nowrap text-transparent">
          Before_Agents
        </span>
      </div>
    </footer>
  );
}

function StepsIcon() {
  return (
    <svg {...iconProps}>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <path d="M4 5.5 5.5 4v4M4 18h2.5L4 20.5h2.5" />
      <path d="M4.2 11.2a1.2 1.2 0 1 1 1.6 1.6L4 14h2.5" />
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <circle cx="15" cy="6" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  );
}

function ScaleIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3v18M7 21h10M5 7h14M12 5.5 5 7M12 5.5 19 7" />
      <path d="m5 7-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" />
    </svg>
  );
}
