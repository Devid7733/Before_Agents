import { GITHUB_URL } from "@/lib/site-links";
import { CONTACT_HREF, HOW_IT_WORKS_HREF, SETUP_HREF } from "@/lib/site-paths";
import { focusRingOnHero, pageWrap } from "./styles";
import { ThemeToggle } from "./ThemeToggle";

export { GITHUB_URL };

/**
 * Main nav: real destinations only (the footer's Product column, plus the Contact section). Contact
 * shows from lg: between sm and lg a third link would run into the GitHub pill (the footer has it).
 */
const MAIN_NAV: readonly { label: string; href: string; className?: string }[] = [
  { label: "How it works", href: HOW_IT_WORKS_HREF },
  { label: "Start setup", href: SETUP_HREF },
  { label: "Contact", href: CONTACT_HREF, className: "hidden lg:block" },
];

/**
 * Site header on the hero surface (blue-white in light, navy in dark): a thin strip, then the brand,
 * the main nav, the theme toggle and the GitHub link.
 * The hero colour on its own (e.g. the 404 page), transparent over a hero. Fixed heights (strip + nav = --site-header-h in globals.css), so heroes can slide under it.
 */
export function SiteHeader() {
  return (
    <header className="site-header relative z-10 text-hero-fg">
      <div className="relative border-b border-hero-line/10 bg-hero-strip after:absolute after:-bottom-px after:left-1/2 after:h-px after:w-105 after:max-w-[80%] after:-translate-x-1/2 after:bg-linear-to-r after:from-transparent after:via-grad-a after:to-transparent">
        <p
          className={`${pageWrap} h-8 truncate text-center text-[12.5px]/8 text-hero-lede sm:h-9 sm:text-[13px]/9`}
        >
          Open source. Runs entirely in your browser.
        </p>
      </div>
      {/* Brand left, nav centred, theme toggle and GitHub right. Phones drop the nav: both links lead just below the hero,
          whose "Start setup" button and the footer cover them. Not sticky: nothing to cover anchors or focus. */}
      <div
        className={`${pageWrap} grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:h-16 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-6`}
      >
        <p className="inline-flex min-w-0 items-center gap-2.5 justify-self-start text-base/5 font-semibold tracking-[-0.01em]">
          <BrandMark />
          Before_Agents
        </p>
        <nav aria-label="Main" className="hidden sm:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.map((link) => (
              <li key={link.label} className={link.className}>
                <a
                  href={link.href}
                  className={`block rounded-md px-3 py-1.5 text-sm font-medium text-hero-lede transition-colors duration-150 hover:bg-hero-hover hover:text-hero-fg active:bg-hero-press motion-reduce:transition-none ${focusRingOnHero}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2 justify-self-end">
          <ThemeToggle />
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex h-8.5 items-center gap-2 rounded-full border border-hero-line/25 bg-hero-chip pr-3 pl-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:border-grad-a hover:bg-grad-a/10 active:bg-grad-a/15 motion-reduce:transition-none sm:h-9 sm:pr-3.5 sm:pl-3 ${focusRingOnHero}`}
          >
            <GitHubMark />
            Star on GitHub
            <StarIcon />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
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

function StarIcon() {
  return (
    <svg
      aria-hidden="true"
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      className="hidden shrink-0 text-grad-a md:block"
    >
      <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z" />
    </svg>
  );
}
