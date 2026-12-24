import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { UI_TEST_DEPS } from "../../vitest.deps";

// Imports that never go through Vite's preparation step: the test runner itself, build-time code, stylesheets,
// fonts and raw icons.
const NOT_PREPARED =
  /^(vitest|vitest\/.*|@react-router\/dev\/.*|@fontsource-variable\/.*|.*\.css|.*\?raw)$/;

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => join(folder, name));
}

test("vitest.deps.ts lists every library that app and the component tests import", () => {
  const found = new Set<string>();
  for (const file of [...sourceFiles("app"), ...sourceFiles("tests/ui")]) {
    const source = readFileSync(file, "utf8");
    // A type-only import is erased, so it needs no preparation.
    for (const match of source.matchAll(
      /^(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?["']([^"']+)["'];/gm,
    )) {
      const name = match[1] ?? "";
      if (/^[a-z@]/.test(name) && !NOT_PREPARED.test(name)) found.add(name);
    }
  }
  const listed = new Set<string>(UI_TEST_DEPS);
  expect([...found].filter((name) => !listed.has(name))).toEqual([]);
});
