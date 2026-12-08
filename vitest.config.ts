import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    // jsdom + user-event component tests take ~2 s each and can exceed the 5 s default when the
    // whole suite runs in parallel on a busy machine.
    testTimeout: 15_000,
  },
});
