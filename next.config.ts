import type { NextConfig } from "next";

// Sub-path the site is served from, e.g. "/Before_Agents" on GitHub Pages (set by the deploy workflow).
// Unset locally, so `pnpm dev` and `pnpm build` serve from "/". The same variable feeds `sitePath()`
// in src/lib/site-paths.ts, which prefixes plain <a> links that Next's basePath does not rewrite.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Static HTML/CSS/JS export for GitHub Pages (docs/ARCHITECTURE.md §1, docs/PLAN.md Slice 3.1).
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
