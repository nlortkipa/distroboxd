import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    // Route handlers and plain logic run in Node. Component tests opt into
    // jsdom with a `// @vitest-environment jsdom` comment at the top of the file.
    environment: "node",
    // Each test file that touches the database runs its own in-memory PGlite
    // (about 1 GB per worker), so one worker per CPU core can run out of memory.
    maxWorkers: 4,
    include: ["src/**/*.test.{ts,tsx}", ".github/scripts/**/*.test.mjs"],
  },
});
