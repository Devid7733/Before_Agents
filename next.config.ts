import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static HTML/CSS/JS export for GitHub Pages (docs/ARCHITECTURE.md §1).
  // basePath via NEXT_PUBLIC_BASE_PATH is added in Milestone 3 (docs/PLAN.md Slice 3.1).
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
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
