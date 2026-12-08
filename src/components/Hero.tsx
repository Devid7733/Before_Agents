import { useId } from "react";
import { ArrowDown } from "lucide-react";
import { SETUP_SECTION_ID } from "@/lib/site-paths";
import { EditorScene } from "./EditorScene";
import { Button } from "./ui/button";
import { pageWrap } from "./styles";

/** Lit grid cells: [column steps from the centre line, row] on the hero's 64px grid. */
const TILES: readonly [number, number][] = [
  [-8, 3],
  [-7, 6],
  [7, 2],
  [8, 5],
  [5, 7],
  [-10, 8],
  [10, 8],
  [-5, 1],
];

const inlineCode = "font-mono text-[0.85em] text-hero-fg";

/**
 * Setup step hero (Option H1) under the site header: gradient headline, one CTA, then the animated
 * editor window (dark in both themes). Dark: navy, and the window straddles the fade into the page.
 * Light: blue-white easing to white, so the window sits on the light surface like a product shot.
 * Holds the setup step's only h1.
 */
export function Hero() {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="hero-surface hero-straddle [--fade:10rem] md:[--fade:16rem] lg:[--fade:18.75rem]"
    >
      <div className="hero-tiles" aria-hidden="true">
        {TILES.map(([col, row]) => (
          <i key={`${col}-${row}`} style={{ left: `calc(50% + ${col * 64 + 1}px)`, top: `${row * 64}px` }} />
        ))}
      </div>

      <div
        className={`${pageWrap} flex flex-col items-stretch pt-7.5 pb-7 text-center sm:items-center sm:pt-14 sm:pb-12 lg:pt-19 lg:pb-15`}
      >
        <h1 id={titleId} className="text-headline font-bold md:text-display lg:text-hero">
          <span className="text-gradient block pb-0.5">Plan and lock your specs</span>{" "}
          <span className="block text-hero-fg">before your agent writes code.</span>
        </h1>
        <p className="mx-auto mt-3.5 max-w-[40rem] text-[15px]/[23px] text-hero-lede sm:mt-5 sm:text-lg/7">
          Generate a setup prompt to paste into any AI chat or coding agent. It interviews you to fill every gap, then
          outputs your project specs and <code className={inlineCode}>START.md</code> so your agent builds from a clear
          plan instead of guessing.
        </p>
        <Button asChild variant="hero" size="hero" className="mt-5.5 sm:mt-8">
          <a href={`#${SETUP_SECTION_ID}`}>
            Start setup
            <ArrowDown aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
          </a>
        </Button>
      </div>

      <div className="px-4 sm:px-6">
        <EditorScene />
      </div>
    </section>
  );
}
