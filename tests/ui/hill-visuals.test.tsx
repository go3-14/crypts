import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ChangeOneLetter } from "../../app/algorithms/hill/ui/ChangeOneLetter";
import { DeterminantPanel } from "../../app/algorithms/hill/ui/DeterminantPanel";
import { MatrixSteps } from "../../app/algorithms/hill/ui/MatrixSteps";
import { hillEncryptBlocks, type HillKey } from "../../app/engine/hill";

const WORKING_KEY: HillKey = [
  [3, 3],
  [2, 5],
];
const INVALID_KEY: HillKey = [
  [2, 3],
  [2, 4],
];

// The text of the page, with every run of whitespace collapsed, so a sentence matches across elements.
function pageText(): string {
  return (document.body.textContent ?? "").replace(/\s+/g, " ");
}

// The letters shown in one grid, in order, read from its cells.
function cellLetters(label: string): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      `[aria-label="${label}"] .state-grid__value`,
    ),
    (el) => el.textContent ?? "",
  );
}

// The changed cue: the words that sit beside each output letter that moved.
function changedCues(): number {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".hill-change__mark"),
  ).filter((el) => el.textContent === "changed").length;
}

test("matrix: the step lines read exactly as UI-SPEC for the working key and block IT", async () => {
  await render(<MatrixSteps matrix={WORKING_KEY} block="IT" />);
  const text = pageText();
  expect(text).toContain(
    "Row 1: 3 × 8 + 3 × 19 = 81, and 81 mod 26 = 3, which is D.",
  );
  expect(text).toContain(
    "Row 2: 2 × 8 + 5 × 19 = 111, and 111 mod 26 = 7, which is H.",
  );
  expect(text).toContain("IT becomes DH.");
  expect(hillEncryptBlocks("IT", WORKING_KEY)).toBe("DH");
});

test("matrix: the frame is named Key matrix, 2 by 2, and the block and result columns are labelled", async () => {
  await render(<MatrixSteps matrix={WORKING_KEY} block="IT" />);
  expect(
    document.querySelector('[aria-label="Key matrix, 2 by 2"]'),
  ).not.toBeNull();
  expect(document.body.textContent).toContain("Block");
  expect(document.body.textContent).toContain("Result");
  // The block column shows its letters, not its numbers.
  const block = document.querySelector('[aria-label="Block"]');
  expect(block?.textContent).toContain("I");
  expect(block?.textContent).toContain("T");
});

test("matrix: a 3 by 3 frame is named and fits a 320px phone at the phone cell size", async () => {
  const threeByThree: HillKey = [
    [6, 24, 1],
    [13, 16, 10],
    [20, 17, 15],
  ];
  await render(
    <div style={{ width: "288px" }}>
      <MatrixSteps matrix={threeByThree} block="ACT" />
    </div>,
  );
  const frame = document.querySelector<HTMLElement>(
    '[aria-label="Key matrix, 3 by 3"]',
  );
  expect(frame).not.toBeNull();
  expect(frame?.getBoundingClientRect().width).toBeLessThanOrEqual(288);
  expect(pageText()).toContain("ACT becomes POH.");
});

test("matrix: a key with no inverse shows the frame in danger and gives no output", async () => {
  await render(<MatrixSteps matrix={INVALID_KEY} block="IT" invalid />);
  const frame = document.querySelector(".hill-steps__frame--invalid");
  expect(frame).not.toBeNull();
  expect(pageText()).not.toContain("becomes");
  expect(pageText()).not.toContain("Row 1");
  expect(document.querySelector('[aria-label="Result"]')).toBeNull();
});

test("determinant: the valid key sentences match UI-SPEC exactly", async () => {
  await render(<DeterminantPanel matrix={WORKING_KEY} />);
  const text = pageText();
  expect(text).toContain(
    "Determinant: 3 times 5 minus 3 times 2 = 9. The greatest common factor of 9 and 26 is 1, so the key has an inverse mod 26.",
  );
  expect(text).not.toContain("No output");
});

test("determinant: a negative expansion says what it is mod 26 (review A-18)", async () => {
  await render(
    <DeterminantPanel
      matrix={[
        [1, 5],
        [3, 2],
      ]}
    />,
  );
  expect(pageText()).toContain(
    "Determinant: 1 times 2 minus 5 times 3 = -13, which is 13 mod 26. The greatest common factor of 13 and 26 is 13, so the key has no inverse mod 26. It cannot encrypt or decrypt. The key is not changed.",
  );
});

test("determinant: the invalid key shows the refusal and never changes the key", async () => {
  const before = JSON.stringify(INVALID_KEY);
  await render(<DeterminantPanel matrix={INVALID_KEY} />);
  const text = pageText();
  expect(text).toContain(
    "Determinant: 2 times 4 minus 3 times 2 = 2. The greatest common factor of 2 and 26 is 2, so the key has no inverse mod 26. It cannot encrypt or decrypt. The key is not changed.",
  );
  expect(text).toContain("No output: the key has no inverse mod 26.");
  expect(JSON.stringify(INVALID_KEY)).toBe(before);
});

test("change: the button moves I to V, the block to VT and the output to QH, with the changed letter marked", async () => {
  await render(<ChangeOneLetter matrix={WORKING_KEY} block="IT" />);
  const button = document.querySelector<HTMLButtonElement>("button");
  expect(button?.textContent).toBe("Add 13 to the first letter");
  expect(pageText()).toContain("IT");
  expect(changedCues()).toBe(0);

  await userEvent.click(button as HTMLButtonElement);
  // The cells are read one by one, because a tag such as changed sits between the letters of the result.
  expect(cellLetters("Block")).toEqual(["V", "T"]);
  expect(cellLetters("Result")).toEqual(["Q", "H"]);
  // Only the first output letter moves, so the word changed appears once.
  expect(changedCues()).toBe(1);
});

test("change: the caption is computed from the key and matches UI-SPEC", async () => {
  await render(<ChangeOneLetter matrix={WORKING_KEY} block="IT" />);
  expect(pageText()).toContain(
    "Change one letter of the block. An output letter moves only if its key entry for that letter, times the change, is not 0 mod 26. In this example the first output letter moves from D to Q, and the second stays H, because 2 times 13 is 26, which is 0 mod 26.",
  );
  expect(pageText()).toContain(
    "This picture uses one key. Entries that are 0 mod 26 leave some output letters unchanged. The picture shows the spread, not the key.",
  );
});
