import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gatekeeper Prompt Builder",
  description:
    "Generate GATEKEEPER_PROMPT.md, START.md and multi-agent harness templates for AI coding agents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
