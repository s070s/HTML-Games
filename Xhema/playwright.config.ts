import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Browsers keep their temporary profiles in one throw-away folder outside the repo. The config is
// loaded again in each worker, after TEMP was changed, so the base folder is kept in an env var.
const base = (process.env.XHEMA_E2E_TEMP ??= join(tmpdir(), "claude"));
const profiles = join(base, "browser-profiles");
mkdirSync(profiles, { recursive: true });
process.env.TEMP = profiles;
process.env.TMP = profiles;

const PORT = 5182;

// Smoke tests run against the e2e build (production code plus the window.__xhema test hooks).
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: join(base, "xhema-e2e-results"),
  use: {
    ...devices["Pixel 7"],
    viewport: { width: 390, height: 844 },
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
  },
  projects: [{ name: "phone", use: { browserName: "chromium" } }],
  webServer: {
    command: `npx vite build --mode e2e && npx vite preview --mode e2e --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
