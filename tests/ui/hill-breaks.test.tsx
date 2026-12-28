import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { BruteForceNote } from "../../app/algorithms/hill/ui/breaks/BruteForceNote";
import {
  HILL_3_PREFILL_DETERMINANT,
  HILL_3_PREFILL_INDEXES,
  KnownPlaintextPanel,
  findHill3Prefill,
} from "../../app/algorithms/hill/ui/breaks/KnownPlaintextPanel";
import {
  HILL_3_EXAMPLE_KEY,
  HILL_WORKING_TEXT,
} from "../../app/algorithms/hill/examples";

// The text of the page, with every run of whitespace collapsed, so a sentence matches across elements.
function pageText(): string {
  return (document.body.textContent ?? "").replace(/\s+/g, " ");
}

// The input that sits under a label whose text is the given block name, such as "Plaintext block 1".
function fieldFor(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label")).find(
    (el) => el.textContent?.trim() === label,
  );
  const input = found?.querySelector("input");
  if (!input) throw new Error(`no field labelled ${label}`);
  return input;
}

function solveButton(): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (el) => el.textContent?.trim() === "Solve the key",
  );
  if (!button) throw new Error("no Solve the key button");
  return button;
}

test("solve: the 2 by 2 prefill recovers the working key and counts the blocks of the text", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  expect(fieldFor("Plaintext block 1").value).toBe("IT");
  expect(fieldFor("Ciphertext block 1").value).toBe("DH");
  expect(fieldFor("Plaintext block 2").value).toBe("RU");
  expect(fieldFor("Ciphertext block 2").value).toBe("HE");

  await userEvent.click(solveButton());
  const text = pageText();
  expect(text).toContain("Key found: 3 3; 2 5.");
  // The working passage has 150 blocks of 2 letters, and every one of them matches the solved key.
  expect(text).toContain(
    "The key agrees with the working example on 150 of 150 blocks.",
  );
});

test("solve: the pair AA and AB refuses, names determinant 0 and factor 26", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  await userEvent.fill(fieldFor("Plaintext block 1"), "AA");
  await userEvent.fill(fieldFor("Plaintext block 2"), "AB");
  await userEvent.click(solveButton());
  expect(pageText()).toContain(
    "These plaintext blocks cannot be solved. Their matrix has no inverse mod 26, because its determinant 0 shares the factor 26 with 26. Choose other blocks.",
  );
  expect(pageText()).not.toContain("Key found");
});

test("solve: the 3 by 3 prefill is the recorded group, solves to the 3 by 3 example key and has the recorded determinant", async () => {
  // The search is deterministic, so it gives the constants written in the component.
  expect(findHill3Prefill(HILL_WORKING_TEXT)).toEqual({
    indexes: HILL_3_PREFILL_INDEXES,
    determinant: HILL_3_PREFILL_DETERMINANT,
  });
  expect(HILL_3_PREFILL_INDEXES).toEqual([1, 2, 3]);
  expect(HILL_3_PREFILL_DETERMINANT).toBe(25);

  await render(<KnownPlaintextPanel size={3} text={HILL_WORKING_TEXT} />);
  expect(fieldFor("Plaintext block 1").value).toBe("ITI");
  expect(fieldFor("Ciphertext block 3").value).toBe("DDD");
  await userEvent.click(solveButton());
  expect(pageText()).toContain("Key found: 6 24 1; 13 16 10; 20 17 15.");
  expect(HILL_3_EXAMPLE_KEY).toEqual([
    [6, 24, 1],
    [13, 16, 10],
    [20, 17, 15],
  ]);
});

test("solve: labels read Plaintext block 1 and Ciphertext block 1, and the empty state reads as UI-SPEC", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  expect(fieldFor("Plaintext block 1")).toBeTruthy();
  expect(fieldFor("Ciphertext block 1")).toBeTruthy();
  await userEvent.fill(fieldFor("Ciphertext block 2"), "");
  await userEvent.click(solveButton());
  expect(pageText()).toContain(
    "Enter two blocks of 2 letters each to solve the key.",
  );
});

test("solve: a block field takes no more letters than the block size", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  const field = fieldFor("Plaintext block 1");
  expect(field.maxLength).toBe(2);
  await userEvent.fill(field, "ABCDE");
  expect(field.value.length).toBeLessThanOrEqual(2);
});

test("solve: the panel root carries the anchor demo-known-plaintext", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  expect(document.getElementById("demo-known-plaintext")).not.toBeNull();
});

test("brute-force note: the key-space sizes are computed, and it says the page runs no search", async () => {
  await render(<BruteForceNote />);
  const text = pageText();
  expect(text).toContain(
    "There are 26 to the power 4, which is 456,976, matrices of size 2 by 2. Each could be tested against the text. This page does not run that test. Use the known-plaintext solve when you have two known blocks.",
  );
  expect(text).toContain(
    "A 3 by 3 key has 26 to the power 9 matrices, about 5.4 trillion. This page runs no search for 3 by 3 keys.",
  );
});

test("solve: ciphertext blocks that give no key are refused in their own words (review A-07)", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  await userEvent.fill(fieldFor("Ciphertext block 1"), "AA");
  await userEvent.fill(fieldFor("Ciphertext block 2"), "AA");
  await userEvent.click(solveButton());
  const text = pageText();
  expect(text).toContain(
    "These ciphertext blocks cannot give a key. The key they would need has determinant 0 mod 26, so it has no inverse. Choose other blocks.",
  );
  expect(text).not.toContain("Key found");
});
