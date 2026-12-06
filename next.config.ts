import type { NextConfig } from "next";

// Optional sub-path to serve the site from (e.g. "/docs"). Unset on Vercel and locally, so the site is
// served from "/". The same variable feeds `sitePath()` in src/lib/site-paths.ts, which prefixes plain
// <a> links that Next's basePath does not rewrite, so both stay in sync if it is ever set.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Static HTML/CSS/JS export, deployed on Vercel (docs/ARCHITECTURE.md §1, docs/PLAN.md Milestone 3).
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(basePath ? { basePath } : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
