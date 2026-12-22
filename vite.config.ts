import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/crypts/",
  plugins: [reactRouter()],
  worker: { format: "es" },
  build: { assetsInlineLimit: 0 },
});
