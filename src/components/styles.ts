// Shared Tailwind class strings so buttons, links and focus rings look the same everywhere.

/** One focus treatment: always visible, offset from the element so it shows on accent fills too. */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60";

/** Focus ring on the dark hero and editor surfaces (same in both themes): periwinkle, 9:1 on navy. */
export const focusRingOnDark =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ring";

const buttonLayout =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap border font-semibold transition-[border-color,background-color,filter] duration-150 motion-reduce:transition-none";
const buttonShape = `${buttonLayout} rounded-control`;
const buttonBase = `${buttonShape} ${focusRing}`;
const primaryFill = "border-accent bg-accent text-on-accent hover:brightness-110 active:brightness-90";

/** The one primary action per area: teal fill. */
export const buttonPrimary = `${buttonBase} ${primaryFill}`;

/** Primary action as a pill (How it works and footer calls to action). */
export const buttonPrimaryPill = `${buttonLayout} rounded-full ${focusRing} ${primaryFill}`;

/** Secondary actions: outlined. */
export const buttonSecondary = `${buttonBase} border-foreground/15 bg-background hover:border-foreground/40 hover:bg-foreground/5 active:bg-foreground/10`;

/** Primary action on a dark surface (the prompt window): teal fill, dark text. */
export const buttonOnDarkPrimary = `${buttonShape} ${focusRingOnDark} border-grad-a bg-grad-a text-on-grad hover:brightness-110 active:brightness-90`;

/** Secondary action on a dark surface: faint outline. */
export const buttonOnDarkSecondary = `${buttonShape} ${focusRingOnDark} border-hero-line/25 bg-white/[0.03] text-ed-strong hover:border-hero-line/40 hover:bg-white/[0.08] active:bg-white/[0.12]`;

/** The hero's call to action: gradient fill with a soft teal glow. */
export const buttonHero = `inline-flex items-center justify-center gap-2 rounded-control bg-linear-to-r from-grad-a to-grad-b px-5.5 py-3 text-[15px]/[22px] font-semibold text-on-grad shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14),0_10px_32px_-8px_rgb(45_212_191/0.55)] transition-[filter,translate] duration-150 hover:brightness-108 active:translate-y-px active:brightness-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-hero-ring`;

export const buttonSizeMd = "px-3.5 py-2 text-sm";
export const buttonSizeLg = "px-5 py-3 text-[15px]/[22px]";

/** Page content column shared by the header, sections and footer. */
export const pageWrap = "mx-auto w-full max-w-6xl px-4 sm:px-6";

/** Small aria-hidden stroke icons. */
export const iconProps = {
  "aria-hidden": true,
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "shrink-0",
} as const;
