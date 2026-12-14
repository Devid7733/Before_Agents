import { Star } from "lucide-react";
import { GITHUB_URL } from "@/lib/site-links";
import { CONTACT_HREF, FAQ_HREF, HOW_IT_WORKS_HREF, SETUP_HREF } from "@/lib/site-paths";
import { Button } from "./ui/button";
import { pageWrap } from "./styles";
import { ThemeToggle } from "./ThemeToggle";

export { GITHUB_URL };

/**
 * Main nav: real destinations only. FAQ and Contact show from lg: between sm and lg extra links
 * would run into the theme toggle and GitHub pill.
 */
const MAIN_NAV: readonly { label: string; href: string; className?: string }[] = [
  { label: "How it works", href: HOW_IT_WORKS_HREF },
  { label: "Start setup", href: SETUP_HREF },
  { label: "FAQ", href: FAQ_HREF, className: "hidden lg:block" },
  { label: "Contact", href: CONTACT_HREF, className: "hidden lg:block" },
];

/**
 * Site header on the hero surface (blue-white in light, navy in dark): the brand, the main nav,
 * the theme toggle and the GitHub link.
 * The hero colour on its own (e.g. the 404 page), transparent over a hero. Fixed height (nav = --site-header-h in globals.css), so heroes can slide under it.
 */
export function SiteHeader() {
  return (
    <header className="site-header relative z-10 text-hero-fg">
      {/* Brand left, nav centred, theme toggle and GitHub right. Phones drop the nav and shorten
          the GitHub chip to "Star" (keeping the full accessible name); between sm and lg the middle
          track takes the remaining space so the right cluster never crowds it. Not sticky: nothing
          to cover anchors or focus. */}
      <div
        className={`${pageWrap} grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:h-16 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-3 md:gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`}
      >
        <p className="inline-flex min-w-0 items-center gap-2 justify-self-start text-[15px]/5 font-semibold tracking-[-0.01em] sm:gap-2.5 sm:text-base/5">
          <BrandMark />
          <span className="truncate">Before_Agents</span>
        </p>
        <nav aria-label="Main" className="hidden justify-self-center sm:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.map((link) => (
              <li key={link.label} className={link.className}>
                <Button asChild variant="heroGhost" size="sm" className="block px-2.5 py-1.5 md:px-3">
                  <a href={link.href}>{link.label}</a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2 justify-self-end">
          <ThemeToggle />
          <Button
            asChild
            variant="heroChip"
            size="raw"
            className="h-8.5 px-2.5 text-sm sm:h-9 sm:pr-3.5 sm:pl-3"
          >
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              <GitHubMark />
              <span>
                Star <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">on GitHub</span>
              </span>
              <Star aria-hidden="true" className="hidden size-4 shrink-0 text-grad-a md:block" strokeWidth={2} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}

/**
 * The Before_Agents mark, 24px tall: a gateway (roof beam, notched slab, chevron, two pillars and a solid
 * centre bar). The canonical geometry: public/logo.svg, public/logo-dark.svg and src/app/icon.svg use the
 * same shapes, so change them together. Its colour is the accent (`text-brand-mark`). Decorative: the
 * brand text beside it is the name.
 */
export function BrandMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 418 355" width={28} height={24} fill="currentColor" className="shrink-0 text-brand-mark">
      <rect x="0" y="88" width="418" height="24" />
      <path d="M41 88V63Q41 47 57 47H140L105 88Z" />
      <path d="M377 88V63Q377 47 361 47H278L313 88Z" />
      <path d="M209 0L272 74H243L209 34L175 74H146Z" />
      <rect x="41" y="130" width="98" height="225" rx="18" />
      <rect x="279" y="130" width="98" height="225" rx="18" />
      <rect x="196" y="130" width="26" height="225" rx="5" />
    </svg>
  );
}

export function GitHubMark() {
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
