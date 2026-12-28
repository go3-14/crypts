import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import {
  LetterBars,
  type LetterRole,
  yTicksFor,
} from "../../app/ui/analysis/LetterBars";
import { ENGLISH_FREQUENCY_PERCENT } from "../../app/analysis/english";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ZERO: number[] = Array.from({ length: 26 }, () => 0);

function barsIn(root: ParentNode): SVGRectElement[] {
  return Array.from(root.querySelectorAll<SVGRectElement>("rect[data-letter]"));
}

function heightOf(rect: Element): number {
  return Number(rect.getAttribute("height"));
}

function summaryIn(root: ParentNode): string {
  return root.querySelector(".leak-sr-only")?.textContent ?? "";
}

describe("LetterBars", () => {
  test("draws 26 bars A to Z, with heights from the shared scale", async () => {
    const values = ZERO.map((_, i) => (i === 0 ? 15 : i === 4 ? 7.5 : 0));
    const { container } = await render(
      <LetterBars values={values} role="plain" yMax={15} />,
    );
    const drawn = barsIn(container);
    expect(drawn.length).toBe(26);
    expect(drawn.map((rect) => rect.getAttribute("data-letter")).join("")).toBe(
      LETTERS,
    );
    const heightA = heightOf(drawn[0]!);
    const heightE = heightOf(drawn[4]!);
    expect(heightA).toBeGreaterThan(0);
    // 7.5 is half of the shared maximum of 15, so E is half as tall as a 15 bar.
    expect(heightE).toBeCloseTo(heightA / 2, 5);
  });

  test("the English reference line is dashed text-2 only when a reference is given", async () => {
    const withRef = await render(
      <LetterBars
        values={ZERO}
        reference={ENGLISH_FREQUENCY_PERCENT}
        role="plain"
      />,
    );
    const line =
      withRef.container.querySelector<SVGPathElement>("[data-reference]");
    expect(line).not.toBeNull();
    expect(line?.style.stroke).toBe("var(--text-2)");
    expect(line?.style.strokeDasharray).not.toBe("");

    const withoutRef = await render(<LetterBars values={ZERO} role="plain" />);
    expect(withoutRef.container.querySelector("[data-reference]")).toBeNull();
  });

  test("the role sets the graphic token and a non-colour cue on every bar", async () => {
    const expected: Record<
      LetterRole,
      { marker: string; width: string; dashed: boolean }
    > = {
      plain: { marker: "circle", width: "1px", dashed: false },
      cipher: { marker: "triangle", width: "3px", dashed: false },
      state: { marker: "square", width: "2px", dashed: true },
    };
    for (const role of ["plain", "cipher", "state"] as const) {
      const { container } = await render(
        <LetterBars values={ZERO} role={role} label="Text" />,
      );
      const drawn = barsIn(container);
      expect(drawn.length).toBe(26);
      for (const rect of drawn) {
        expect(rect.style.fill).toBe(`var(--${role}-graphic)`);
        expect(rect.style.strokeWidth).toBe(expected[role].width);
        expect(rect.style.strokeDasharray !== "").toBe(expected[role].dashed);
      }
      expect(
        container.querySelector(`[data-marker="${expected[role].marker}"]`),
      ).not.toBeNull();
    }
  });

  test("the marker stands beside a visible label, and is absent without one", async () => {
    const labelled = await render(
      <LetterBars values={ZERO} role="plain" label="Plaintext" />,
    );
    const marker = labelled.container.querySelector("[data-marker]");
    expect(marker?.parentElement?.textContent).toBe("Plaintext");
    const bare = await render(<LetterBars values={ZERO} role="plain" />);
    expect(bare.container.querySelector("[data-marker]")).toBeNull();
  });

  test("an all-zero input draws 26 zero-height outlined bars and names no most common letter", async () => {
    const { container } = await render(
      <LetterBars values={ZERO} role="state" />,
    );
    const drawn = barsIn(container);
    expect(drawn.length).toBe(26);
    for (const rect of drawn) {
      expect(heightOf(rect)).toBe(0);
      expect(rect.style.stroke).not.toBe("");
    }
    expect(summaryIn(container)).toBe("None is the most common letter.");
    expect(container.textContent).not.toContain("NaN");
  });

  test("the visually hidden summary names the most common letter and its percentage", async () => {
    const values = ZERO.map((_, i) => (i === 4 ? 12.7 : 1));
    const { container } = await render(
      <LetterBars values={values} role="plain" label="Plaintext" />,
    );
    expect(summaryIn(container)).toBe(
      "Plaintext: E is the most common letter, 12.7 percent.",
    );
  });
});

describe("LetterBars y ticks", () => {
  test("a scale of 15 or lower keeps the ticks 0, 5, 10 and 15", () => {
    expect(yTicksFor(15)).toEqual([0, 5, 10, 15]);
    expect(yTicksFor(12)).toEqual([0, 5, 10]);
    expect(yTicksFor(4)).toEqual([0]);
  });

  test("a scale above 15 gets labelled ticks that reach the top of the scale", () => {
    expect(yTicksFor(20)).toEqual([0, 5, 10, 15, 20]);
    expect(yTicksFor(30)).toEqual([0, 10, 20, 30]);
    expect(yTicksFor(40)).toEqual([0, 10, 20, 30, 40]);
    const drawn = yTicksFor(30);
    expect(drawn[drawn.length - 1]).toBe(30);
  });

  test("the chart labels every tick of a scale above 15", async () => {
    const values = ZERO.map((_, i) => (i === 0 ? 30 : 0));
    const { container } = await render(
      <LetterBars values={values} role="plain" yMax={30} />,
    );
    const labels = Array.from(
      container.querySelectorAll("text[data-tick]"),
    ).map((node) => node.getAttribute("data-tick"));
    expect(labels).toEqual(["0", "10", "20", "30"]);
  });
});
