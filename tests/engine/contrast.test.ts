/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Theme = "light" | "dark";
type Tokens = Record<string, string>;

const source = JSON.parse(
  readFileSync(
    new URL("../../app/ui/tokens.source.json", import.meta.url),
    "utf8",
  ),
) as Record<Theme, Tokens>;

const css = readFileSync(
  new URL("../../app/ui/tokens.css", import.meta.url),
  "utf8",
);

// Pairs follow the Contrast results table in 01-UI-SPEC.md. "page" is bg,
// "panel" is surface-1, "inset" is surface-2, and "own tint" is the role's tint.
// Each entry is [foreground token, background token, required ratio].
const PAIRS: [string, string, number][] = [
  ["text", "bg", 4.5],
  ["text", "surface-1", 4.5],
  ["text", "surface-2", 4.5],
  ["text-2", "bg", 4.5],
  ["text-2", "surface-1", 4.5],
  ["text-3", "bg", 4.5],
  ["text-3", "surface-1", 4.5],
  ["text-3", "surface-2", 4.5],
  ["ctrl", "bg", 3],
  ["ctrl", "surface-1", 3],
  ["accent", "bg", 3],
  ["accent", "surface-2", 3],
  ["on-accent", "accent", 4.5],
  ["status-broken", "bg", 4.5],
  ["status-broken", "surface-1", 4.5],
  ["status-legacy", "bg", 4.5],
  ["status-legacy", "surface-1", 4.5],
  ["status-planned", "bg", 4.5],
  ["status-planned", "surface-1", 4.5],
  ["plain-text", "bg", 4.5],
  ["plain-text", "surface-1", 4.5],
  ["plain-graphic", "bg", 3],
  ["plain-graphic", "surface-1", 3],
  ["plain-graphic", "surface-2", 3],
  ["plain-cell-text", "plain-tint", 4.5],
  ["plain-graphic", "plain-tint", 3],
  ["ink", "plain-tint", 4.5],
  ["key-text", "bg", 4.5],
  ["key-text", "surface-1", 4.5],
  ["key-graphic", "bg", 3],
  ["key-graphic", "surface-1", 3],
  ["key-graphic", "surface-2", 3],
  ["key-cell-text", "key-tint", 4.5],
  ["key-graphic", "key-tint", 3],
  ["ink", "key-tint", 4.5],
  ["cipher-text", "bg", 4.5],
  ["cipher-text", "surface-1", 4.5],
  ["cipher-graphic", "bg", 3],
  ["cipher-graphic", "surface-1", 3],
  ["cipher-graphic", "surface-2", 3],
  ["cipher-cell-text", "cipher-tint", 4.5],
  ["cipher-graphic", "cipher-tint", 3],
  ["ink", "cipher-tint", 4.5],
  ["state-text", "bg", 4.5],
  ["state-text", "surface-1", 4.5],
  ["state-graphic", "bg", 3],
  ["state-graphic", "surface-1", 3],
  ["state-graphic", "surface-2", 3],
  ["state-cell-text", "state-tint", 4.5],
  ["state-graphic", "state-tint", 3],
  ["ink", "state-tint", 4.5],
  ["recovered-text", "bg", 4.5],
  ["recovered-text", "surface-1", 4.5],
  ["recovered-graphic", "bg", 3],
  ["recovered-graphic", "surface-1", 3],
  ["recovered-graphic", "surface-2", 3],
  ["recovered-cell-text", "recovered-tint", 4.5],
  ["recovered-graphic", "recovered-tint", 3],
  ["ink", "recovered-tint", 4.5],
];

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

function meets(ratio: number, required: number): boolean {
  return ratio >= required;
}

describe("contrast of the UI contract pairs", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`every pair passes its required ratio in ${theme}`, () => {
      const tokens = source[theme];
      const failures: string[] = [];
      for (const [fg, bg, required] of PAIRS) {
        const fgHex = tokens[fg];
        const bgHex = tokens[bg];
        if (!fgHex || !bgHex) {
          failures.push(`missing token ${fg} or ${bg}`);
          continue;
        }
        const ratio = contrastRatio(fgHex, bgHex);
        if (!meets(ratio, required)) {
          failures.push(`${fg} on ${bg}: ${ratio.toFixed(3)} < ${required}`);
        }
      }
      expect(failures).toEqual([]);
    });
  }

  it("treats a ratio equal to the requirement as passing", () => {
    expect(meets(4.5, 4.5)).toBe(true);
    expect(meets(4.4999, 4.5)).toBe(false);
  });

  it("compares the unrounded ratio, not a rounded figure", () => {
    expect(meets(4.4996, 4.5)).toBe(false);
    expect(meets(4.5004, 4.5)).toBe(true);
  });
});

describe("generated tokens.css", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`contains every ${theme} token with its source value`, () => {
      const lower = css.toLowerCase();
      for (const [key, value] of Object.entries(source[theme])) {
        expect(lower).toContain(`--${key}: ${value.toLowerCase()};`);
      }
    });
  }

  it("states color-scheme dark inside the prefers-color-scheme rule", () => {
    const start = css.indexOf("@media (prefers-color-scheme: dark)");
    expect(start).toBeGreaterThanOrEqual(0);
    const block = css.slice(start);
    expect(block).toContain(':root:not([data-theme="light"])');
    expect(block).toContain("color-scheme: dark;");
  });
});
