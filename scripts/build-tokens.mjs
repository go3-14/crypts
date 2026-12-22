import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = JSON.parse(
  readFileSync(join(root, "app/ui/tokens.source.json"), "utf8"),
);

function declarations(tokens, indent) {
  return Object.entries(tokens)
    .map(([key, value]) => `${indent}--${key}: ${value};`)
    .join("\n");
}

function rule(selector, scheme, tokens, indent) {
  return [
    `${indent}/* prettier-ignore */`,
    `${indent}${selector} {`,
    `${indent}  color-scheme: ${scheme};`,
    declarations(tokens, `${indent}  `),
    `${indent}}`,
  ].join("\n");
}

const css = [
  rule(":root", "light", source.light, ""),
  rule(':root[data-theme="light"]', "light", source.light, ""),
  rule(':root[data-theme="dark"]', "dark", source.dark, ""),
  [
    "@media (prefers-color-scheme: dark) {",
    rule(':root:not([data-theme="light"])', "dark", source.dark, "  "),
    "}",
  ].join("\n"),
].join("\n\n");

writeFileSync(join(root, "app/ui/tokens.css"), css + "\n");
