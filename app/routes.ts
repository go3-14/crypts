import type { RouteConfig } from "@react-router/dev/routes";
import { route } from "@react-router/dev/routes";

export default [
  route("ciphers/:slug", "routes/cipher.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
