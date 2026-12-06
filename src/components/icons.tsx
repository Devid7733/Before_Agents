import { iconProps } from "./styles";

/** Arrow for "Start setup" pills (How it works, footer). Decorative. */
export function ArrowRight() {
  return (
    <svg {...iconProps}>
      <path d="M5 12h14m0 0-6-6m6 6-6 6" />
    </svg>
  );
}

/** Marks a link that opens in a new tab (the link also says so in sr-only text). Decorative. */
export function ArrowUpRight({ className = iconProps.className }: { className?: string }) {
  return (
    <svg {...iconProps} className={className}>
      <path d="M7 17 17 7m0 0H9m8 0v8" />
    </svg>
  );
}

export function CopyIcon() {
  return (
    <svg {...iconProps}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg {...iconProps} className={className ?? iconProps.className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

/** "← Back to setup". Decorative. */
export function ArrowLeft() {
  return (
    <svg {...iconProps}>
      <path d="M19 12H5m0 0 6-6m-6 6 6 6" />
    </svg>
  );
}

/* ───────── Option glyphs (setup choices) ─────────
   One outline set: 24px grid, 1.75 stroke, round caps and joins, so they read as a family beside the
   filled Claude mark. Size comes from className. Decorative: aria-hidden, no <title>. */

interface GlyphProps {
  className?: string;
}

const glyph = (className?: string) =>
  ({
    "aria-hidden": true,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
  }) as const;

/** Monorepo: stacked layers. */
export function StackGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <path d="M12 3.5 3.5 8 12 12.5 20.5 8z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" />
    </svg>
  );
}

/** Frontend: a browser window. */
export function BrowserGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M3 9h18M6.5 6.75h.01M9 6.75h.01" />
    </svg>
  );
}

/** Backend: a database. */
export function DatabaseGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <ellipse cx="12" cy="6" rx="7.5" ry="2.75" />
      <path d="M4.5 6v12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75V6" />
      <path d="M4.5 12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75" />
    </svg>
  );
}

/** Multi-Agent: three linked agents. */
export function AgentsGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <circle cx="12" cy="5.5" r="2.5" />
      <circle cx="5.5" cy="17.5" r="2.5" />
      <circle cx="18.5" cy="17.5" r="2.5" />
      <path d="m10.8 7.7-4 7.6M13.2 7.7l4 7.6M8 17.5h8" />
    </svg>
  );
}

/** OpenAI Codex (neutral stand-in, not the OpenAI mark): code brackets. */
export function CodeGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <path d="m8 7.5-4.5 4.5L8 16.5M16 7.5l4.5 4.5-4.5 4.5M13.5 5l-3 14" />
    </svg>
  );
}

/** Google Antigravity (neutral stand-in, not a Google mark): a planet in orbit. */
export function OrbitGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <circle cx="12" cy="12" r="3.5" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)" />
    </svg>
  );
}

/** AI chat: a speech bubble. */
export function ChatGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.3a8 8 0 1 1 15.1-4.2z" />
    </svg>
  );
}

/** Coding agent: a terminal prompt. */
export function TerminalGlyph({ className }: GlyphProps) {
  return (
    <svg {...glyph(className)}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="m7.5 9.5 2.5 2.5-2.5 2.5M12.5 14.5H16" />
    </svg>
  );
}

/** LinkedIn's "in" mark, filled, sized like the GitHub mark. Decorative. */
export function LinkedInMark() {
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
      <path d="M13.63 1H2.37C1.61 1 1 1.6 1 2.34v11.32C1 14.4 1.61 15 2.37 15h11.26c.76 0 1.37-.6 1.37-1.34V2.34C15 1.6 14.39 1 13.63 1zM5.15 12.93H3.17V6.56h1.98v6.37zM4.16 5.69a1.15 1.15 0 1 1 0-2.3 1.15 1.15 0 0 1 0 2.3zm8.77 7.24h-1.98v-3.1c0-.74-.01-1.69-1.03-1.69-1.03 0-1.19.8-1.19 1.64v3.15H6.76V6.56h1.9v.87h.03c.26-.5.91-1.03 1.88-1.03 2 0 2.37 1.32 2.37 3.04v3.49z" />
    </svg>
  );
}
