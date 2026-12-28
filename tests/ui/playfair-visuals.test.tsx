import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  PLAYFAIR_KEYWORD,
  PLAYFAIR_WORKING_TEXT,
} from "../../app/algorithms/playfair/examples";
import {
  PairReverse,
  pairReverseText,
} from "../../app/algorithms/playfair/ui/PairReverse";
import {
  PlayfairConventions,
  PlayfairSquare,
} from "../../app/algorithms/playfair/ui/PlayfairSquare";
import { PlayfairLeak } from "../../app/algorithms/playfair/leak/PlayfairLeak";
import {
  playfairEncrypt,
  playfairPairRule,
  playfairSquare,
} from "../../app/engine/playfair";

const SQUARE = playfairSquare(PLAYFAIR_KEYWORD);
const WORKING_CIPHER = playfairEncrypt(PLAYFAIR_WORKING_TEXT, PLAYFAIR_KEYWORD);

function rowTexts(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="row"]')).map(
    (row) => (row.textContent ?? "").replace(/\s+/g, ""),
  );
}

function cellByName(name: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[aria-label="${name}"]`);
  if (found === null) throw new Error(`no cell named ${name}`);
  return found;
}

describe("playfair square", () => {
  test("reads the keyword square row by row, with J left out", async () => {
    await render(<PlayfairSquare square={SQUARE} />);
    expect(rowTexts()).toEqual(["PLAYF", "IRBCD", "EGHKM", "NOQST", "UVWXZ"]);
  });

  test("has one tab stop and names each cell by row, column, letter and role", async () => {
    await render(<PlayfairSquare square={SQUARE} />);
    const tabStops = Array.from(
      document.querySelectorAll<HTMLElement>('[role="gridcell"]'),
    ).filter((cell) => cell.tabIndex === 0);
    expect(tabStops).toHaveLength(1);
    expect(cellByName("row 3, column 5, letter M, key")).toBeTruthy();
  });

  test("moves between cells with arrows that do not wrap, and with Home, End and the corners", async () => {
    await render(<PlayfairSquare square={SQUARE} />);
    const first = cellByName("row 1, column 1, letter P, key");
    first.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "row 1, column 1, letter P, key",
    );
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "row 1, column 2, letter L, key",
    );
    await userEvent.keyboard("{End}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "row 1, column 5, letter F, key",
    );
    await userEvent.keyboard("{Control>}{End}{/Control}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "row 5, column 5, letter Z, key",
    );
    await userEvent.keyboard("{Control>}{Home}{/Control}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "row 1, column 1, letter P, key",
    );
  });

  test("draws the pair's rule as one dotted line, and no line without a pair", async () => {
    await render(
      <PlayfairSquare square={SQUARE} pair={{ plain: "HI", cipher: "EB" }} />,
    );
    const lines = document.querySelectorAll(".playfair-square__rule-line line");
    expect(lines.length).toBe(1);
    expect(lines[0]?.getAttribute("stroke-dasharray")).toBe("2 3");
    expect(lines[0]?.getAttribute("stroke-width")).toBe("2");
  });

  test("shows the rule word and sentence for the current pair", async () => {
    await render(
      <PlayfairSquare square={SQUARE} pair={{ plain: "HI", cipher: "EB" }} />,
    );
    expect(document.body.textContent).toContain("Rectangle");
    expect(document.body.textContent).toContain(
      "Each letter takes the letter in its own row, in the other letter's column.",
    );
  });

  test("names a same-row pair with the same-row rule", async () => {
    await render(
      <PlayfairSquare square={SQUARE} pair={{ plain: "PL", cipher: "LA" }} />,
    );
    expect(document.body.textContent).toContain("Same row");
  });

  test("announces the working pair in one short line", async () => {
    await render(
      <PlayfairSquare square={SQUARE} pair={{ plain: "HI", cipher: "EB" }} />,
    );
    const live = document.querySelector<HTMLElement>('[role="status"]');
    expect(live?.textContent).toBe("Pair HI, rectangle. Output EB.");
  });
});

describe("playfair conventions and pair reverse", () => {
  test("shows the four conventions in order", async () => {
    await render(<PlayfairConventions />);
    const items = Array.from(document.querySelectorAll("li")).map(
      (li) => li.textContent,
    );
    expect(items).toEqual([
      "I and J share one cell, so J is written as I.",
      "A double letter inside a pair is split with X. BALLOON becomes BA LX LO ON.",
      "A pair of two X letters is split with Q.",
      "If the text has an odd number of letters, X is added at the end, or Q if the last letter is X.",
    ]);
  });

  test("the heatmap box has one frame and the pair box has the same rounded corners", async () => {
    await render(<PlayfairLeak ciphertext={WORKING_CIPHER} square={SQUARE} />);
    const wrap = document.querySelector<HTMLElement>(".playfair-leak__scroll");
    const heatmap = document.querySelector<HTMLElement>(".heatmap26");
    expect(wrap).not.toBeNull();
    expect(heatmap).not.toBeNull();
    expect(getComputedStyle(wrap!).borderTopWidth).toBe("0px");
    expect(getComputedStyle(heatmap!).borderTopWidth).toBe("1px");
    expect(getComputedStyle(heatmap!).borderTopLeftRadius).toBe("12px");
  });

  test("the HI becomes EB box is rounded like the heatmap frame", async () => {
    await render(<PairReverse square={SQUARE} pair="HI" />);
    const box = document.querySelector<HTMLElement>(".pair-reverse");
    expect(box).not.toBeNull();
    expect(getComputedStyle(box!).borderTopLeftRadius).toBe("12px");
    expect(getComputedStyle(box!).borderTopWidth).toBe("1px");
  });

  test("shows the computed pair and its reverse for PLAYFAIR", async () => {
    await render(<PairReverse square={SQUARE} pair="HI" />);
    expect(document.body.textContent).toContain(
      "HI becomes EB. The reverse, IH, becomes BE.",
    );
    expect(pairReverseText(SQUARE, "HI")).toBe(
      "HI becomes EB. The reverse, IH, becomes BE.",
    );
  });

  test("the reverse of a pair encrypts to the reverse of its encryption, for every ordered pair of different letters", () => {
    const letters = SQUARE.filter((ch) => ch !== "J");
    let checked = 0;
    for (const a of letters) {
      for (const b of letters) {
        if (a === b) continue;
        const forward = playfairPairRule(SQUARE, `${a}${b}`, true);
        const backward = playfairPairRule(SQUARE, `${b}${a}`, true);
        expect(backward).toBe(`${forward.charAt(1)}${forward.charAt(0)}`);
        checked += 1;
      }
    }
    expect(checked).toBe(25 * 24);
  });
});

describe("playfair digram picture", () => {
  test("gives the readout, the equal-letter count and the caption from the working ciphertext", async () => {
    await render(<PlayfairLeak ciphertext={WORKING_CIPHER} square={SQUARE} />);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(
      /[A-Z] then [A-Z]: \d+ times, \d+\.\d percent of 155 pairs\./,
    );
    expect(text).toContain(
      "Pairs with two equal letters in the ciphertext: 0.",
    );
    expect(text).toContain("155 pairs from 310 letters of the working example");
    expect(text).toContain(
      "The picture shows the ciphertext only. It does not show the key or the message.",
    );
  });

  test("leaves the J row and column of the digram grid empty", async () => {
    await render(<PlayfairLeak ciphertext={WORKING_CIPHER} square={SQUARE} />);
    const names = Array.from(
      document.querySelectorAll<HTMLElement>("[aria-label]"),
    )
      .map((el) => el.getAttribute("aria-label") ?? "")
      .filter((name) => /^([A-Z] then [A-Z]: \d+)$/.test(name));
    expect(names).toHaveLength(26 * 26);
    for (const name of names) {
      if (name.startsWith("J then ") || name.includes(" then J: ")) {
        expect(name.endsWith(": 0")).toBe(true);
      }
    }
  });
});

describe("playfair visuals in a real browser", () => {
  test("the square lays out inside a 320 pixel viewport without horizontal scroll", async () => {
    await page.viewport(320, 640);
    await render(
      <PlayfairSquare square={SQUARE} pair={{ plain: "HI", cipher: "EB" }} />,
    );
    const width = document.documentElement.scrollWidth;
    expect(width).toBeLessThanOrEqual(320);
  });
});
