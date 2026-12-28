import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// A misspelt custom property does not fail anywhere: the browser drops the declaration, or uses a fallback
// that ignores the theme. This test lists every name that a style or a component uses but nobody sets.

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(css|tsx?)$/.test(entry.name) ? [path] : [];
  });
}

const files = sources("app").map((path) => ({
  path,
  text: readFileSync(path, "utf8"),
}));

// Set in a stylesheet (--name: value) or from a component ("--name": value, or ["--name" as string]: value).
const defined = new Set(
  files.flatMap(({ text }) =>
    Array.from(
      text.matchAll(/["']?(--[a-zA-Z0-9-]+)["']?(?: as string\])?\s*:/g),
      (match) => match[1],
    ),
  ),
);

test("every custom property that is used is set somewhere", () => {
  expect(defined.has("--accent")).toBe(true);
  const missing = files.flatMap(({ path, text }) =>
    Array.from(text.matchAll(/var\((--[a-zA-Z0-9-]+)/g), (match) => match[1])
      .filter((name) => !defined.has(name))
      .map((name) => `${path}: ${name}`),
  );
  expect(missing).toEqual([]);
});
