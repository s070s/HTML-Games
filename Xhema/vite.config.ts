import { defineConfig } from "vite";

// Relative base: the same build runs from itch.io (a sub-folder) and inside the Capacitor app.
// Test hooks exist only in the dev server and the e2e build (`vite build --mode e2e`).
export default defineConfig(({ command, mode }) => ({
  base: "./",
  define: {
    __TEST_HOOKS__: JSON.stringify(command === "serve" || mode === "e2e"),
  },
  build: {
    target: "es2022",
    outDir: mode === "e2e" ? "dist-e2e" : "dist",
    emptyOutDir: true,
  },
}));
