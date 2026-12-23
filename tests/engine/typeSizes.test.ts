// The type scale is four sizes (UI spec, Typography): 13, 16, 20 and 28 px. These checks read the
// app's style and component sources, so a size outside the scale cannot come back unnoticed.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const APP_DIR = fileURLToPath(new URL("../../app", import.meta.url));
const SCALE = new Set([13, 16, 20, 28]);
const RETIRED = [12, 14, 18];

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      out.push(...sourceFiles(path));
    } else if (/\.(css|tsx?)$/.test(name)) {
      out.push(path);
    }
  }
  return out;
}

// Removes block comments from CSS, and block and line comments from TypeScript. A line comment needs
// white space or the start of the line before its slashes, so a URL inside a string is kept.
function withoutComments(text: string, isCss: boolean): string {
  const noBlocks = text.replace(/\/\*[\s\S]*?\*\//g, "");
  return isCss ? noBlocks : noBlocks.replace(/(^|\s)\/\/.*$/gm, "$1");
}

// Every font size written in the file, as a number of pixels. CSS writes font-size in px; the TSX
// components write fontSize as a number in an object or as a JSX attribute.
function sizesIn(path: string): number[] {
  const isCss = path.endsWith(".css");
  const text = withoutComments(readFileSync(path, "utf8"), isCss);
  const pattern = isCss
    ? /font-size\s*:\s*([0-9.]+)px/g
    : /fontSize\s*[:=]\s*\{?\s*([0-9.]+)\b/g;
  return Array.from(text.matchAll(pattern), (match) => Number(match[1]));
}

const FILES = sourceFiles(APP_DIR);

describe("type sizes in app", () => {
  test("no 12px, 14px or 18px font size remains in app", () => {
    const found: string[] = [];
    for (const file of FILES) {
      for (const size of sizesIn(file)) {
        if (RETIRED.includes(size)) {
          found.push(`${file}: ${size}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  test("every font size in app is one of the four sizes of the scale", () => {
    const outside: string[] = [];
    for (const file of FILES) {
      for (const size of sizesIn(file)) {
        if (!SCALE.has(size)) {
          outside.push(`${file}: ${size}`);
        }
      }
    }
    expect(outside).toEqual([]);
  });

  test("the AES stylesheet uses only the 13, 16, 20 and 28 px sizes", () => {
    const aesCss = join(APP_DIR, "algorithms/aes/ui/aes.css");
    const sizes = new Set(sizesIn(aesCss));
    for (const size of sizes) {
      expect(SCALE.has(size)).toBe(true);
    }
    expect(sizes.size).toBeGreaterThan(0);
  });
});
