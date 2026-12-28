// The Autokey decrypt trace (plan 04-39). It must recover the plaintext the encrypt trace made, step by
// step, and it must agree with the engine on the practice ciphertext. The trace is checked against the
// output pane of its last step.
import { describe, expect, it } from "vitest";
import { autokeyEncrypt, AutokeyPrimerError } from "../../app/engine/autokey";
import { lettersOf } from "../../app/engine/vigenere";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import { AUTOKEY_PRACTICE } from "../../app/algorithms/autokey/practice";
import { buildAutokeyDecryptTrace } from "../../app/algorithms/autokey/decrypt-trace";

function outputOf(trace: ReturnType<typeof buildAutokeyDecryptTrace>): string {
  const last = trace.at(trace.length - 1);
  const pane = last.panes.find((item) => item.id === "out");
  if (pane === undefined || pane.kind !== "tape") {
    throw new Error("the last step has no output tape");
  }
  const filled = pane.filled ?? pane.cells.length;
  return pane.cells.slice(0, filled).join("");
}

describe("autokey decrypt trace", () => {
  it("recovers the working example from its ciphertext", () => {
    const cipher = autokeyEncrypt(
      AUTOKEY_EXAMPLE.plaintext,
      AUTOKEY_EXAMPLE.primer,
    );
    const trace = buildAutokeyDecryptTrace({
      text: cipher,
      primer: AUTOKEY_EXAMPLE.primer,
    });
    expect(outputOf(trace)).toBe(lettersOf(AUTOKEY_EXAMPLE.plaintext));
  });

  it("recovers the too-short example with its 12-letter primer", () => {
    const example = {
      plaintext:
        "It is a truth universally acknowledged, that a single man in p",
      primer: "ELIZABETHBEN",
    };
    const cipher = autokeyEncrypt(example.plaintext, example.primer);
    const trace = buildAutokeyDecryptTrace({
      text: cipher,
      primer: example.primer,
    });
    expect(outputOf(trace)).toBe(lettersOf(example.plaintext));
  });

  it("decrypts the practice ciphertext with the hidden primer to the passage", () => {
    const trace = buildAutokeyDecryptTrace({
      text: AUTOKEY_PRACTICE.ciphertext,
      primer: AUTOKEY_PRACTICE.hiddenPrimer,
    });
    expect(outputOf(trace)).toBe(
      lettersOf(AUTOKEY_PRACTICE.passage).slice(0, AUTOKEY_PRACTICE.letters),
    );
  });

  it("starts at dec/start and names each letter dec/c1, dec/c2, ...", () => {
    const trace = buildAutokeyDecryptTrace({ text: "ABC", primer: "LEMON" });
    const ids: string[] = [];
    for (let i = 0; i < trace.length; i++) ids.push(trace.at(i).id);
    expect(ids).toEqual(["dec/start", "dec/c1", "dec/c2", "dec/c3"]);
  });

  it("refuses a primer the engine refuses", () => {
    expect(() =>
      buildAutokeyDecryptTrace({ text: "ABC", primer: "LEMON1" }),
    ).toThrow(AutokeyPrimerError);
  });

  it("makes an empty trace with a note for empty text", () => {
    const trace = buildAutokeyDecryptTrace({ text: "", primer: "LEMON" });
    expect(trace.length).toBe(1);
    expect(trace.at(0).note.length).toBeGreaterThan(0);
  });
});
