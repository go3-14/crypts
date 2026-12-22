import type { Config } from "@react-router/dev/config";

export default {
  ssr: false,
  basename: "/crypts/",
  prerender: ["/ciphers/vigenere"],
} satisfies Config;
