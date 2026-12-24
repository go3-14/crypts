import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { MappingPicture } from "../../app/algorithms/affine/ui/MappingPicture";
import { mappingLines } from "../../app/engine/affine";

// The two options Atbash adds to the shared mapping picture: grey lines for a fixed rule (lineRole
// "state") and the cipher row written Z to A (cipherOrder "reversed"). The defaults must not change, because
// the affine and substitution pages use them.

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const REVERSED = [...ALPHABET].reverse();
const SUMMARY = "Mapping test picture.";
// Each plaintext letter p reaches the mirror cipher letter 25 minus p.
const MIRROR_TARGETS: number[] = Array.from({ length: 26 }, (_, p) => 25 - p);

function targetsFor(a: number, b: number): number[] {
  return mappingLines(a, b).pairs.map((pair) => pair.cipherIndex);
}

function wideRoot(): Element {
  const root = document.querySelector('[data-variant="wide"]');
  if (root === null) throw new Error("the wide picture is not drawn");
  return root;
}

function tallRoot(): Element {
  const root = document.querySelector('[data-variant="tall"]');
  if (root === null) throw new Error("the tall picture is not drawn");
  return root;
}

// The letters of the cipher cells, in the order they are drawn from left to right.
function cipherLetters(root: Element): string[] {
  return Array.from(
    root.querySelectorAll(".mapping-picture__cell--cipher text"),
  ).map((text) => text.textContent ?? "");
}

function linesOf(root: Element): SVGLineElement[] {
  return Array.from(root.querySelectorAll<SVGLineElement>("line"));
}

// The cell group that shows one letter, in a picture root.
function cipherCell(root: Element, letter: string): Element {
  const cell = Array.from(
    root.querySelectorAll(".mapping-picture__cell--cipher"),
  ).find((group) => group.textContent === letter);
  if (cell === undefined) throw new Error(`no cipher cell ${letter}`);
  return cell;
}

describe("mapping picture defaults", () => {
  it("draws the cipher row A to Z and key amber lines, as before", async () => {
    await render(
      <MappingPicture targets={targetsFor(5, 8)} summary={SUMMARY} />,
    );
    const wide = wideRoot();
    expect(cipherLetters(wide)).toEqual(ALPHABET);
    const lines = linesOf(wide);
    expect(lines.length).toBe(26);
    for (const line of lines) {
      expect(line.classList.contains("mapping-picture__line")).toBe(true);
      expect(line.classList.contains("mapping-picture__line--state")).toBe(
        false,
      );
    }
    // Plaintext A goes to cipher index 8 (5 times 0 plus 8), so the line ends under the cell for I.
    const lineA = lines.find((line) => line.dataset.line === "A");
    expect(lineA?.getAttribute("x2")).toBe(String(8 * 20 + 10));
  });

  it("draws the tall picture in the same A to Z order", async () => {
    await render(
      <MappingPicture targets={targetsFor(5, 8)} summary={SUMMARY} />,
    );
    expect(cipherLetters(tallRoot())).toEqual(ALPHABET);
  });
});

describe("mapping picture line role", () => {
  it("draws every line as a grey state line when the line role is state", async () => {
    await render(
      <MappingPicture
        targets={MIRROR_TARGETS}
        lineRole="state"
        summary={SUMMARY}
      />,
    );
    const lines = linesOf(wideRoot());
    expect(lines.length).toBe(26);
    for (const line of lines) {
      expect(line.classList.contains("mapping-picture__line--state")).toBe(
        true,
      );
    }
  });
});

describe("mapping picture cipher order", () => {
  it("writes the cipher row Z to A in both layouts when the order is reversed", async () => {
    await render(
      <MappingPicture
        targets={MIRROR_TARGETS}
        cipherOrder="reversed"
        summary={SUMMARY}
      />,
    );
    expect(cipherLetters(wideRoot())).toEqual(REVERSED);
    expect(cipherLetters(tallRoot())).toEqual(REVERSED);
  });

  it("draws the mirror lines straight down, because each letter meets its mirror in the same column", async () => {
    await render(
      <MappingPicture
        targets={MIRROR_TARGETS}
        cipherOrder="reversed"
        summary={SUMMARY}
      />,
    );
    const lines = linesOf(wideRoot());
    for (const line of lines) {
      expect(line.getAttribute("x1")).toBe(line.getAttribute("x2"));
    }
  });

  it("outlines the cipher cell and the line of the current letter in the reversed row", async () => {
    await render(
      <MappingPicture
        targets={MIRROR_TARGETS}
        cipherOrder="reversed"
        current={0}
        summary={SUMMARY}
      />,
    );
    const wide = wideRoot();
    const zCell = cipherCell(wide, "Z");
    expect(zCell.classList.contains("mapping-picture__cell--current")).toBe(
      true,
    );
    // Z is the first cell in the reversed row, so it sits at x = 0, not at the far right.
    expect(zCell.querySelector("rect")?.getAttribute("x")).toBe("0");
    expect(
      cipherCell(wide, "A").classList.contains(
        "mapping-picture__cell--current",
      ),
    ).toBe(false);
    const lineA = linesOf(wide).find((line) => line.dataset.line === "A");
    expect(lineA?.classList.contains("mapping-picture__line--current")).toBe(
      true,
    );
  });

  it("keeps the alphabetical order when the option is not given", async () => {
    await render(
      <MappingPicture
        targets={MIRROR_TARGETS}
        cipherOrder="alphabetical"
        summary={SUMMARY}
      />,
    );
    expect(cipherLetters(wideRoot())).toEqual(ALPHABET);
  });
});
