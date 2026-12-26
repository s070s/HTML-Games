import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    setupFiles: ["tests/setup.ts"],
    // Tests must not depend on the PC's time zone.
    env: { TZ: "UTC" },
  },
});
