import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(dirname, "src"),
      // Windows drive-letter case (c: vs C:) can load vitest twice (runner vs test import).
      // Resolve it from cwd so both use the same casing. shortcut: assumes cwd is the project root.
      vitest: path.resolve(process.cwd(),"node_modules/vitest/dist/index.js"),
    },
  },
  test: {
    environment: "node",
    // The AI backoff tests use REAL timers (600ms × up to 4 attempts), which
    // exceeds Vitest's 5000ms default and made the run flaky. Give the suite
    // generous headroom.
    testTimeout: 15000,
    hookTimeout: 15000,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
