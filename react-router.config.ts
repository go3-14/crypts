import { readFileSync } from "node:fs";
import type { Config } from "@react-router/dev/config";

const catalogue = JSON.parse(
  readFileSync(
    new URL("./app/catalogue/catalogue.json", import.meta.url),
    "utf8",
  ),
) as { slug: string }[];

export default {
  ssr: false,
  basename: "/crypts/",
  prerender: [
    "/",
    "/lab",
    "/attacks",
    ...catalogue.map((entry) => "/ciphers/" + entry.slug),
  ],
} satisfies Config;
