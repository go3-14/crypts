// The Autokey key stream picture and the "What it leaks" body (plan 04-26). The picture and the panels
// always use the working example, and the break text never appears in the leak body.
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AutokeyLeak } from "../../app/algorithms/autokey/leak/AutokeyLeak";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import {
  KeyStreamPicture,
  windowOf,
} from "../../app/algorithms/autokey/ui/KeyStreamPicture";
import { buildAutokeyTrace } from "../../app/algorithms/autokey/trace";
import type { Step } from "../../app/trace/types";

const KEY_STREAM_NAME =
  "Key stream, 302 letters: primer LEMON, then plaintext letters";

// The trace for the working example with LEMON. Step 0 is the start, and step p is position p.
const trace = buildAutokeyTrace({
  text: AUTOKEY_EXAMPLE.plaintext,
  primer: AUTOKEY_EXAMPLE.primer,
});

function stepAt(position: number): Step {
  if (position < 0 || position >= trace.length) {
    throw new Error(`no step ${position}`);
  }
  return trace.at(position);
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

describe("key stream picture", () => {
  test("names the picture and labels the three rows", async () => {
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    await expect
      .element(page.getByRole("group", { name: KEY_STREAM_NAME }))
      .toBeVisible();
    for (const label of ["Key", "Plaintext", "Ciphertext"]) {
      await expect
        .element(page.getByText(label, { exact: true }).first())
        .toBeVisible();
    }
    expect(bodyText()).toContain("primer");
    expect(bodyText()).toContain("from plaintext");
  });

  test("shows the caption, and the decrypt line only in decrypt mode", async () => {
    const { unmount } = await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    expect(bodyText()).toContain(
      "The key row is the primer, then the plaintext itself. Each line shows the plaintext letter that became the key letter.",
    );
    expect(bodyText()).not.toContain(
      "In decryption each recovered letter joins the key, so the key grows as you read.",
    );
    await unmount();
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="decrypt" primer="LEMON" />,
    );
    await expect
      .element(
        page.getByText(
          "In decryption each recovered letter joins the key, so the key grows as you read.",
        ),
      )
      .toBeVisible();
  });

  test("links the first derived key letter to plaintext letter 1", async () => {
    // Position 6 is the first letter after the five-letter primer, so its key letter is plaintext letter 1.
    await render(
      <KeyStreamPicture step={stepAt(6)} mode="encrypt" primer="LEMON" />,
    );
    expect(document.querySelectorAll(".kp-link")).toHaveLength(1);
    expect(bodyText()).toContain("key letter 6, the plaintext letter 1");
    const line = document.querySelector<SVGLineElement>(".kp-link");
    expect(line).not.toBeNull();
    expect(getComputedStyle(line!).animationDuration).toBe("0.2s");
  });

  test("draws no link line for a primer letter", async () => {
    await render(
      <KeyStreamPicture step={stepAt(3)} mode="encrypt" primer="LEMON" />,
    );
    expect(document.querySelectorAll(".kp-link")).toHaveLength(0);
  });

  test("at 320px the eight-letter window fits the picture, so no letter is cut off at the edge", async () => {
    await page.viewport(320, 800);
    try {
      // The page's content width at 320px is 288px (the page padding is 16px each side).
      await render(
        <div style={{ width: 288 }}>
          <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />
        </div>,
      );
      const grid = document.querySelector<HTMLElement>(".kp-grid");
      expect(grid).not.toBeNull();
      expect(document.querySelectorAll('[data-kp-row="plain"]')).toHaveLength(
        8,
      );
      expect(grid!.scrollWidth).toBeLessThanOrEqual(grid!.clientWidth);
    } finally {
      await page.viewport(1280, 900);
    }
  });

  test("each row has its data role: tint, outline and row marker, as on the tapes", async () => {
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    const plain = document.querySelector<HTMLElement>(
      '[data-kp-row="plain"].kp-cell--plain:not(:empty)',
    );
    const cipher = document.querySelector<HTMLElement>(
      '[data-kp-row="cipher"].kp-cell--cipher:not(:empty)',
    );
    const primer = document.querySelector<HTMLElement>(
      '[data-kp-row="key"].kp-cell--primer:not(:empty)',
    );
    const copied = document.querySelector<HTMLElement>(
      '[data-kp-row="key"].kp-cell--copied:not(:empty)',
    );
    expect(plain).not.toBeNull();
    expect(cipher).not.toBeNull();
    expect(primer).not.toBeNull();
    expect(copied).not.toBeNull();
    const style = (el: HTMLElement | null) => getComputedStyle(el!);
    expect(style(plain).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(style(plain).borderTopStyle).toBe("solid");
    expect(style(cipher).borderTopStyle).toBe("double");
    expect(style(primer).borderTopStyle).toBe("dashed");
    expect(style(copied).borderTopStyle).toBe("solid");
    expect(style(primer).backgroundColor).toBe(style(copied).backgroundColor);
    const markers = Array.from(
      document.querySelectorAll(".kp-label svg.tape__marker"),
    );
    expect(markers).toHaveLength(3);
  });

  test("stacks the Plaintext, Key and Ciphertext rows in that order", async () => {
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    const labels = Array.from(
      document.querySelectorAll<HTMLElement>(".kp-label"),
    ).map((label) => label.textContent);
    expect(labels).toEqual(["Plaintext", "Key", "Ciphertext"]);
  });

  test("at step 0 the key row shows the primer and the ciphertext row is blank", async () => {
    await render(
      <KeyStreamPicture step={stepAt(0)} mode="encrypt" primer="LEMON" />,
    );
    const primerLetters = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-kp-row="key"].kp-cell--primer',
      ),
    ).map((cell) => cell.textContent);
    expect(primerLetters).toEqual(["L", "E", "M", "O", "N"]);
    expect(
      document.querySelectorAll('[data-kp-row="cipher"]:not(:empty)'),
    ).toHaveLength(0);
    expect(document.querySelectorAll(".kp-link")).toHaveLength(0);
    expect(document.querySelectorAll(".kp-cell--current")).toHaveLength(0);
  });

  test("outlines the current column in all three rows", async () => {
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    const current = Array.from(
      document.querySelectorAll<HTMLElement>(".kp-cell--current"),
    );
    expect(current).toHaveLength(3);
    expect(new Set(current.map((cell) => cell.dataset.kpRow))).toEqual(
      new Set(["plain", "key", "cipher"]),
    );
    expect(new Set(current.map((cell) => cell.dataset.kpCol))).toEqual(
      new Set(["9"]),
    );
  });

  test("shades the copied key cells and dashes the primer cells, so they differ by more than colour", async () => {
    // The window is 15 letters wide at desktop and 8 at phone width, so the test counts the cells it finds.
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    const keyCells = Array.from(
      document.querySelectorAll<HTMLElement>('[data-kp-row="key"]'),
    );
    const cols = keyCells.map((cell) => Number(cell.dataset.kpCol));
    const primerExpected = cols.filter((col) => col < 5).length;
    const copiedExpected = cols.filter((col) => col >= 5 && col < 10).length;
    expect(primerExpected).toBeGreaterThan(0);
    expect(copiedExpected).toBeGreaterThan(0);
    expect(
      document.querySelectorAll(
        '[data-kp-row="key"].kp-cell--primer:not(:empty)',
      ),
    ).toHaveLength(primerExpected);
    expect(
      document.querySelectorAll(
        '[data-kp-row="key"].kp-cell--copied:not(:empty)',
      ),
    ).toHaveLength(copiedExpected);
  });

  test("the one link runs from the plaintext cell into the gap, and stops at the key cell's top", async () => {
    // Position 10 is letter index 9. Its key letter is plaintext letter index 4, both inside the window.
    await render(
      <KeyStreamPicture step={stepAt(10)} mode="encrypt" primer="LEMON" />,
    );
    expect(document.querySelectorAll(".kp-link")).toHaveLength(1);
    const line = document.querySelector<SVGLineElement>(".kp-link");
    const root = document.querySelector(".kp-grid")!.getBoundingClientRect();
    const plain = document
      .querySelector('[data-kp-row="plain"][data-kp-col="4"]')!
      .getBoundingClientRect();
    const key = document
      .querySelector('[data-kp-row="key"][data-kp-col="9"]')!
      .getBoundingClientRect();
    expect(Number(line!.getAttribute("y1"))).toBeCloseTo(
      plain.bottom - root.top,
      0,
    );
    expect(Number(line!.getAttribute("y2"))).toBeCloseTo(key.top - root.top, 0);
    expect(Number(line!.getAttribute("y2"))).toBeGreaterThan(
      Number(line!.getAttribute("y1")),
    );
  });
});

describe("the letter window", () => {
  test("starts at the first letter until the window is full", () => {
    expect(windowOf(0, 302, 15)).toEqual({ start: 0, end: 15 });
    expect(windowOf(10, 302, 15)).toEqual({ start: 0, end: 15 });
  });

  test("ends at the letter just handled once the window is full", () => {
    // Done 20 letters: the current letter is index 19, so the window is 5 to 19.
    expect(windowOf(20, 302, 15)).toEqual({ start: 5, end: 20 });
    expect(windowOf(20, 302, 8)).toEqual({ start: 12, end: 20 });
  });

  test("stops at the end of a short text", () => {
    expect(windowOf(3, 5, 15)).toEqual({ start: 0, end: 5 });
  });
});

describe("What it leaks body", () => {
  test("shows the summary, the two panel headings and the two result sentences", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).toContain(
      "Autokey's key comes from the message, so the key repeats only where the message repeats. The repeat test looks for those repeats, and on Autokey it finds very few.",
    );
    await expect
      .element(page.getByRole("heading", { name: "Vigenère, key LEMON" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("heading", { name: "Autokey, primer LEMON" }))
      .toBeVisible();
    await expect
      .element(
        page.getByText("The repeats point to key length 5.", { exact: true }),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByText("The repeats do not point to one key length.", {
          exact: true,
        }),
      )
      .toBeVisible();
  });

  test("shows the caption, the example note and the limits", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).toContain(
      "Kasiski counts the distances between repeated letter sequences. For a repeating key, the distances share the key length as a factor. Autokey's key includes the plaintext, so its repeats are rare and their distances rarely share one factor.",
    );
    expect(bodyText()).toContain(
      "The same keyword and the same text are used on both sides. Only the cipher differs. In this text the Vigenère panel finds the key length, and the Autokey panel does not.",
    );
    expect(bodyText()).toContain(
      "This test failed on one text. Kasiski can also fail on short Vigenère text. A test that finds nothing is not proof of a long key.",
    );
  });

  test("never shows text from the break passage", async () => {
    await render(<AutokeyLeak />);
    expect(bodyText()).not.toContain("Elizabeth");
    expect(bodyText()).not.toContain("SISTER");
  });
});
