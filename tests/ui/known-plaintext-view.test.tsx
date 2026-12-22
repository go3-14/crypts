import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { knownPlaintext } from "../../app/algorithms/vigenere/attacks/knownPlaintext";
import { KnownPlaintextView } from "../../app/algorithms/vigenere/ui/KnownPlaintextView";
import { encrypt } from "../../app/engine/vigenere";

// Ciphertext of ATTACKATDAWN under LEMON, the worked example.
const CIPHERTEXT = encrypt("ATTACKATDAWN", "LEMON");

function resultOf(params: Parameters<typeof knownPlaintext>[0]) {
  const run = knownPlaintext(params);
  let step = run.next();
  while (!step.done) {
    step = run.next();
  }
  return step.value;
}

function recoveredShown(): boolean {
  return (
    document.body.textContent?.includes("Recovered from the known text") ??
    false
  );
}

test("WR-01: known letters that disagree name the position and report no recovery", async () => {
  // Ciphertext ABC, known AC, key length 1: the pairs imply key A and then key Z.
  const result = resultOf({
    ciphertext: "ABC",
    known: "AC",
    start: 1,
    keyLength: 1,
  });
  await render(<KnownPlaintextView result={result} />);
  await expect
    .element(
      page.getByText("The known letters disagree at key position 1", {
        exact: false,
      }),
    )
    .toBeVisible();
  expect(document.body.textContent).toContain("probably wrong");
  expect(recoveredShown()).toBe(false);
});

test("WR-01: a consistent full cover is recovered in decrypt mode", async () => {
  const result = resultOf({
    ciphertext: CIPHERTEXT,
    known: "ATTACK",
    start: 1,
    keyLength: 5,
  });
  await render(<KnownPlaintextView result={result} />);
  await expect
    .element(
      page.getByText("Recovered from the known text you supplied.", {
        exact: false,
      }),
    )
    .toBeVisible();
});

test("WR-02: in encrypt mode a full cover at an assumed length other than the key's length is not recovered", async () => {
  // The key used is LEMON (length 5). Assuming 10 covers all 10 positions consistently, because LEMON
  // repeats, but 10 is not the key's length, so no recovery is claimed.
  const result = resultOf({
    ciphertext: CIPHERTEXT,
    known: "ATTACKATDA",
    start: 1,
    keyLength: 10,
  });
  await render(<KnownPlaintextView result={result} usedKey="LEMON" />);
  expect(recoveredShown()).toBe(false);
  expect(document.body.textContent).toContain("probably not the real one");
});

test("WR-02: the right assumed length in encrypt mode is recovered", async () => {
  const result = resultOf({
    ciphertext: CIPHERTEXT,
    known: "ATTACK",
    start: 1,
    keyLength: 5,
  });
  await render(<KnownPlaintextView result={result} usedKey="LEMON" />);
  await expect
    .element(
      page.getByText("Recovered from the known text you supplied.", {
        exact: false,
      }),
    )
    .toBeVisible();
});

test("WR-02: a full cover whose letters differ from the key used is not recovered in encrypt mode", async () => {
  // The key used is CIPHER, but the known text reveals LEMON. Covering all 5 positions with the wrong
  // letters must not claim success.
  const result = resultOf({
    ciphertext: CIPHERTEXT,
    known: "ATTACK",
    start: 1,
    keyLength: 5,
  });
  await render(<KnownPlaintextView result={result} usedKey="CIPHER" />);
  expect(recoveredShown()).toBe(false);
  expect(document.body.textContent).toContain("probably not the real one");
});
