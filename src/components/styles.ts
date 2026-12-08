// Shared Tailwind class strings so buttons, links and focus rings look the same everywhere.

/** One focus treatment: always visible, offset from the element so it shows on accent fills too. */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60";

/** Focus ring on the dark editor surfaces (same in both themes): light blue, 10.6:1 on navy. */
export const focusRingOnDark =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ed-ring";

/** Focus ring on the hero and the header over it: blue on the light hero (3.9:1), light blue on navy (10.6:1). */
export const focusRingOnHero =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ring";

const buttonLayout =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap border font-semibold transition-[border-color,background-color,filter] duration-150 motion-reduce:transition-none";
const buttonShape = `${buttonLayout} rounded-control`;
const buttonBase = `${buttonShape} ${focusRing}`;
const primaryFill =
  "border-accent bg-accent text-on-accent hover:brightness-110 active:brightness-90 disabled:cursor-not-allowed disabled:border-disabled-bg disabled:bg-disabled-bg disabled:text-disabled-fg disabled:hover:brightness-100 disabled:active:brightness-100";

/** The one primary action per area: accent fill. */
export const buttonPrimary = `${buttonBase} ${primaryFill}`;

/** Primary action as a pill (How it works and footer calls to action). */
export const buttonPrimaryPill = `${buttonLayout} rounded-full ${focusRing} ${primaryFill}`;

/** Secondary actions: outlined (a 3:1 edge in light); hover and press tint them in the accent. */
export const buttonSecondary = `${buttonBase} border-control-line bg-background hover:border-accent-line hover:bg-accent-faint hover:text-accent active:bg-accent-soft`;

/** Primary action on a dark surface (the prompt window): blue fill, white text. */
export const buttonOnDarkPrimary = `${buttonShape} ${focusRingOnDark} border-hero-action bg-hero-action text-on-hero-action hover:brightness-110 active:brightness-90`;

/** Secondary action on a dark surface: faint outline. */
export const buttonOnDarkSecondary = `${buttonShape} ${focusRingOnDark} border-ed-line/25 bg-white/[0.03] text-ed-strong hover:border-ed-line/40 hover:bg-white/[0.08] active:bg-white/[0.12]`;

/** The hero's call to action: solid blue with a soft blue glow. */
export const buttonHero = `inline-flex items-center justify-center gap-2 rounded-control bg-hero-action px-5.5 py-3 text-[15px]/[22px] font-semibold text-on-hero-action shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14),0_10px_32px_-8px_color-mix(in_srgb,var(--hero-action)_60%,transparent)] transition-[filter,translate] duration-150 hover:brightness-108 active:translate-y-px active:brightness-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-hero-ring`;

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
