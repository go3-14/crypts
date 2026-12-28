// Build config for the timing harness only. It is not the app's config: no React Router and no plugins are
// loaded. The worker is an ES module worker, because Vite's default iife format breaks module workers. The
// output goes under node_modules/.cache, which git ignores, so no build output is committed.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "../..");

export default defineConfig({
  root: HERE,
  worker: { format: "es" },
  build: {
    outDir: resolve(REPO_ROOT, "node_modules/.cache/browser-harness"),
    emptyOutDir: true,
  },
  logLevel: "warn",
});
