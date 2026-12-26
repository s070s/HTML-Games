import { defineConfig } from "vitest/config";

// Level checker only (`npm run levels:check`); kept out of the unit test run because it is slow.
export default defineConfig({
  test: {
    include: ["tools/**/*.test.ts"],
    environment: "node",
    testTimeout: 300_000,
    env: { TZ: "UTC" },
  },
});
