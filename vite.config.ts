import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/crypts/",
  plugins: [reactRouter()],
  worker: { format: "es" },
  // The manifest lets the post-build step find each lazy page's stylesheets.
  build: { assetsInlineLimit: 0, manifest: true },
});
