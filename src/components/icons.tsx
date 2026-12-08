import {
  AppWindow,
  ArrowLeft as LucideArrowLeft,
  ArrowRight as LucideArrowRight,
  ArrowUpRight as LucideArrowUpRight,
  Check,
  Copy,
  Database,
  Layers,
  Mail,
  MessageSquare,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { iconProps } from "./styles";

/** Arrow for "Start setup" pills (How it works, footer). Decorative. */
export function ArrowRight() {
  return <LucideArrowRight aria-hidden="true" className={cn("size-4", iconProps.className)} strokeWidth={2} />;
}

/** Marks a link that opens in a new tab (the link also says so in sr-only text). Decorative. */
export function ArrowUpRight({ className = iconProps.className }: { className?: string }) {
  return <LucideArrowUpRight aria-hidden="true" className={cn("size-4", className)} strokeWidth={2} />;
}

export function CopyIcon() {
  return <Copy aria-hidden="true" className={cn("size-4", iconProps.className)} strokeWidth={2} />;
}

export function CheckIcon({ className }: { className?: string }) {
  return <Check aria-hidden="true" className={cn("size-4", className ?? iconProps.className)} strokeWidth={2} />;
}

export function MailIcon() {
  return <Mail aria-hidden="true" className={cn("size-4", iconProps.className)} strokeWidth={2} />;
}

/** "← Back to setup". Decorative. */
export function ArrowLeft() {
  return <LucideArrowLeft aria-hidden="true" className={cn("size-4", iconProps.className)} strokeWidth={2} />;
}

/* ───────── Option glyphs (setup choices) ───────── */

interface GlyphProps {
  className?: string;
}

/** Monorepo: stacked layers. */
export function StackGlyph({ className }: GlyphProps) {
  return <Layers aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** Frontend: a browser window. */
export function BrowserGlyph({ className }: GlyphProps) {
  return <AppWindow aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** Backend: a database. */
export function DatabaseGlyph({ className }: GlyphProps) {
  return <Database aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** AI chat: a speech bubble. */
export function ChatGlyph({ className }: GlyphProps) {
  return <MessageSquare aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** Coding agent: a terminal prompt. */
export function TerminalGlyph({ className }: GlyphProps) {
  return <Terminal aria-hidden="true" className={className} strokeWidth={1.75} />;
}

/** LinkedIn's "in" mark, filled, sized like the GitHub mark. Decorative. */
export function LinkedInMark() {
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
      <path d="M13.63 1H2.37C1.61 1 1 1.6 1 2.34v11.32C1 14.4 1.61 15 2.37 15h11.26c.76 0 1.37-.6 1.37-1.34V2.34C15 1.6 14.39 1 13.63 1zM5.15 12.93H3.17V6.56h1.98v6.37zM4.16 5.69a1.15 1.15 0 1 1 0-2.3 1.15 1.15 0 0 1 0 2.3zm8.77 7.24h-1.98v-3.1c0-.74-.01-1.69-1.03-1.69-1.03 0-1.19.8-1.19 1.64v3.15H6.76V6.56h1.9v.87h.03c.26-.5.91-1.03 1.88-1.03 2 0 2.37 1.32 2.37 3.04v3.49z" />
    </svg>
  );
}
