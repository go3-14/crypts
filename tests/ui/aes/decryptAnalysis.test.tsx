import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";
import { avalancheRounds } from "../../../app/engine/avalanche";
import { encryptStates } from "../../../app/engine/aes";
import { sumsForRound } from "../../../app/algorithms/aes/attacks/sums";
import { touchedLines } from "../../../app/algorithms/aes/ui/SideChannel";
import { DECRYPT_ANALYSIS_NOTE } from "../../../app/algorithms/aes/ui/analysisNote";

// C-1 and W-1: in Decrypt the views below the player analyse the encryption of the page plaintext,
// which is the decryption the player shows. They must equal the values of Encrypt with that same
// plaintext, and they must not equal the values of encrypting the ciphertext in the field.

// Round 4 is the round whose sums depend on the rest of the block. After rounds 1 to 3 every sum is 00
// whatever the block is, so only round 4 can tell two blocks apart.
const SUMS_ROUND = 4;
const SUMS_GRID_ORDER: readonly number[] = [
  0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15,
];

function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

function fromHex(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
}

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join(
    "",
  );
}

function fieldHex(id: string): string {
  const element = document.getElementById(id);
  if (!(
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLInputElement
  )) {
    throw new Error(`missing field ${id}`);
  }
  return element.value.replace(/\s/g, "").toLowerCase();
}

function cipherButton(name: string) {
  return page.getByRole("button", { name, exact: true }).first();
}

function countsText(): number[] {
  return Array.from(document.querySelectorAll(".avalanche__count")).map(
    (element) => Number.parseInt(element.textContent ?? "", 10),
  );
}

function sumValues(): string[] {
  return Array.from(document.querySelectorAll(".sums-cell__value")).map(
    (element) => element.textContent ?? "",
  );
}

function sumsZeroText(): string {
  return document.querySelector(".sums-view__count")?.textContent ?? "";
}

// The names of the touched cache lines, from the side-channel model, as hex digits.
function touchedNames(): string[] {
  return Array.from(
    document.querySelectorAll(
      ".side-channel__line--touched .side-channel__name",
    ),
  ).map((element) => element.textContent ?? "");
}

interface Views {
  counts: number[];
  sums: string[];
  zeroText: string;
  touched: string[];
}

function readViews(): Views {
  return {
    counts: countsText(),
    sums: sumValues(),
    zeroText: sumsZeroText(),
    touched: touchedNames(),
  };
}

// The values the three views must show for a plaintext and a key, computed from the engine alone.
function expectedViews(keyBytes: Uint8Array, plaintext: Uint8Array): Views {
  const avalanche = avalancheRounds(keyBytes, plaintext, {
    target: "input",
    bit: 0,
  });
  if (!avalanche.ok) throw new Error(avalanche.error);
  const sums = sumsForRound(keyBytes, plaintext, SUMS_ROUND);
  return {
    counts: avalanche.rounds.map((round) => round.count),
    // The grid lists the bytes row by row, so byte row + 4 * column comes in this order.
    sums: SUMS_GRID_ORDER.map((index) =>
      (sums.sums[index] ?? 0).toString(16).padStart(2, "0"),
    ),
    zeroText: `Bytes that sum to 00: ${sums.zeroCount} of 16.`,
    touched: Array.from(touchedLines(keyBytes, plaintext))
      .sort((a, b) => a - b)
      .map((line) => "0123456789abcdef"[line] ?? "?"),
  };
}

async function openSums() {
  await cipherButton("Why the sums balance").click();
  await expect
    .element(page.getByText("Why the sums balance", { exact: true }).first())
    .toBeVisible();
  await cipherButton(`After round ${SUMS_ROUND}`).click();
  await expect
    .poll(() =>
      document.querySelector(".sums-grid")?.getAttribute("aria-label"),
    )
    .toContain(`after round ${SUMS_ROUND}`);
}

// Sets the key size (AES-192 and AES-256 load the FIPS 197 Appendix C example for that size).
async function setKeySize(label: string) {
  await page.getByRole("combobox", { name: "Key size" }).click();
  await page.getByRole("option", { name: label }).click();
}

for (const size of [128, 192, 256] as const) {
  test(`AES-${size}: Decrypt views equal the Encrypt views of the same plaintext, and not those of the ciphertext`, async () => {
    await page.viewport(1280, 900);
    await render(<PageInRouter />);
    if (size !== 128) {
      const label = size === 192 ? "AES-192, 12 rounds" : "AES-256, 14 rounds";
      await setKeySize(label);
    }
    await openSums();

    // Encrypt: the field is the plaintext P, and the views analyse P directly.
    const plaintext = fromHex(fieldHex("aes-plaintext"));
    const key = fromHex(fieldHex("aes-key"));
    expect(plaintext.length).toBe(16);
    const encrypt = readViews();
    expect(encrypt).toEqual(expectedViews(key, plaintext));
    expect(document.body.textContent?.includes(DECRYPT_ANALYSIS_NOTE)).toBe(
      false,
    );

    // Decrypt: the toggle carries the ciphertext C = E(P) into the field. The views must not move.
    const ciphertext = toHex(encryptStates(key, plaintext).output);
    await cipherButton("Decrypt").click();
    await expect.poll(() => fieldHex("aes-plaintext")).toBe(ciphertext);
    const decrypt = readViews();
    expect(decrypt).toEqual(encrypt);
    expect(decrypt).toEqual(expectedViews(key, plaintext));
    // The views must not show what encrypting the ciphertext would show.
    const fromCiphertext = expectedViews(key, fromHex(ciphertext));
    expect(decrypt.counts).not.toEqual(fromCiphertext.counts);
    expect(decrypt.sums).not.toEqual(fromCiphertext.sums);
    expect(decrypt.touched).not.toEqual(fromCiphertext.touched);

    // The one plain line appears in each of the three views, and only in Decrypt.
    const notes = Array.from(document.querySelectorAll("*")).filter(
      (element) => element.textContent === DECRYPT_ANALYSIS_NOTE,
    );
    expect(notes.length).toBe(3);

    // Back to Encrypt: the plaintext is recovered, and the views are unchanged.
    await cipherButton("Encrypt").click();
    await expect.poll(() => fieldHex("aes-plaintext")).toBe(toHex(plaintext));
    expect(readViews()).toEqual(encrypt);
  });
}
