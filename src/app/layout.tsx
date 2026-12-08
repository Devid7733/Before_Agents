import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Toaster } from "@/components/ui/sonner";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Before_Agents: GATEKEEPER_PROMPT.md builder",
  description:
    "Plan and lock your specs before your agent writes code. Generate a setup prompt (GATEKEEPER_PROMPT.md) for any AI chat or coding agent: it interviews you to fill every gap, then outputs your project specs and START.md.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script may set data-theme on <html> before React hydrates, hence suppressHydrationWarning.
    // data-scroll-behavior="smooth": globals.css smooth-scrolls in-page anchors (unless reduced motion);
    // this tells Next.js to keep route changes instant (node_modules/next/dist/docs/messages/missing-data-scroll-behavior.md).
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Applies a stored light/dark choice before first paint (no flash on the static export). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        {children}
        <SiteFooter />
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
