import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import {
  VIGENERE_LISTING_ID,
  vigenereLines,
} from "../../app/algorithms/vigenere/listing";
import { encrypt } from "../../app/engine/vigenere";
import { arrayTrace, tapeValue, traceViolations } from "../../app/trace/index";
import type { Step, TapePane, Trace } from "../../app/trace/types";

const encryptIds = new Set(vigenereLines("encrypt").map((line) => line.id));
const decryptIds = new Set(vigenereLines("decrypt").map((line) => line.id));

function stepsOf(trace: Trace): Step[] {
  return Array.from({ length: trace.length }, (_, index) => trace.at(index));
}

function tape(step: Step, id: string): TapePane {
  const pane = step.panes.find((candidate) => candidate.id === id);
  if (pane === undefined || pane.kind !== "tape") {
    throw new Error(`step ${step.id} has no tape pane ${id}`);
  }
  return pane;
}

// The output tape of the last step, read through the adapter.
function lastOutput(trace: Trace): string {
  const out = tape(trace.at(trace.length - 1), "out");
  return Array.from(
    { length: out.cells.length },
    (_, index) => tapeValue(out, index) ?? "",
  ).join("");
}

describe("Vigenere trace: invariants and published values", () => {
  it("builds ATTACKATDAWN with key LEMON in encrypt mode with no violations", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(trace.length).toBe(13);
    expect(traceViolations(trace, encryptIds)).toEqual([]);
    for (const step of stepsOf(trace)) {
      expect(step.line.listing).toBe(VIGENERE_LISTING_ID);
    }
  });

  it("decrypts LXFOPVEFRNHR with key LEMON back to ATTACKATDAWN with no violations", () => {
    const trace = buildVigenereTrace({
      mode: "decrypt",
      text: "LXFOPVEFRNHR",
      key: "LEMON",
    });
    expect(traceViolations(trace, decryptIds)).toEqual([]);
    expect(lastOutput(trace)).toBe("ATTACKATDAWN");
  });

  it("encrypts ATTACKATDAWN with LEMON to the published ciphertext on the last output tape", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(lastOutput(trace)).toBe("LXFOPVEFRNHR");
  });

  it("keeps step ids stable when the text is extended after position k", () => {
    const short = stepsOf(
      buildVigenereTrace({ mode: "encrypt", text: "ATTACK", key: "LEMON" }),
    );
    const longer = stepsOf(
      buildVigenereTrace({ mode: "encrypt", text: "ATTACKX", key: "LEMON" }),
    );
    expect(longer.slice(0, 7).map((step) => step.id)).toEqual(
      short.map((step) => step.id),
    );
    expect(short[1]?.id).toBe("enc/c1");
    expect(short[6]?.id).toBe("enc/c6");
  });

  it("gives a single start step for empty text with the empty-state note", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "",
      key: "LEMON",
    });
    expect(trace.length).toBe(1);
    expect(trace.at(0).id).toBe("enc/start");
    expect(
      trace.at(0).note.startsWith("Enter ciphertext or plaintext above"),
    ).toBe(true);
  });

  it("makes every non-letter a passed-through step for 123 !? with key KEY", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "123 !?",
      key: "KEY",
    });
    expect(trace.length).toBe(7);
    for (const step of stepsOf(trace).slice(1)) {
      expect(step.line.id).toBe("pass-output");
      expect(step.ran).toEqual([
        "loop",
        "test",
        "pass-output",
        "pass-continue",
      ]);
    }
    expect(lastOutput(trace)).toBe("123 !?");
  });

  it("encrypts AB with key LONGKEY to LP and reads the key tape", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "AB",
      key: "LONGKEY",
    });
    expect(trace.length).toBe(3);
    expect(lastOutput(trace)).toBe("LP");
    const key = tape(trace.at(2), "key");
    expect(tapeValue(key, 0)).toBe("L");
    expect(tapeValue(key, 1)).toBe("O");
  });

  it("caps the displayed text at 400 characters", () => {
    const at450 = buildVigenereTrace({
      mode: "encrypt",
      text: "A".repeat(450),
      key: "LEMON",
    });
    expect(at450.length).toBe(401);
    expect(at450.at(400).id).toBe("enc/c400");
    const at4000 = buildVigenereTrace({
      mode: "encrypt",
      text: "B".repeat(4000),
      key: "LEMON",
    });
    expect(at4000.length).toBe(401);
  });

  it("leaves the key tape empty for each non-letter and keeps the key letter for each letter", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "A, B",
      key: "AB",
    });
    const key = tape(trace.at(trace.length - 1), "key");
    expect(tapeValue(key, 0)).toBe("A");
    expect(tapeValue(key, 1)).toBe("");
    expect(tapeValue(key, 2)).toBe("");
    expect(tapeValue(key, 3)).toBe("B");
    expect(trace.at(2).ran).toEqual([
      "loop",
      "test",
      "pass-output",
      "pass-continue",
    ]);
    expect(trace.at(3).ran).toEqual([
      "loop",
      "test",
      "pass-output",
      "pass-continue",
    ]);
  });

  it("gives the start step the init ran list and main line", () => {
    const start = buildVigenereTrace({
      mode: "encrypt",
      text: "AB",
      key: "LONGKEY",
    }).at(0);
    expect(start.ran).toEqual(["init-m", "init-j"]);
    expect(start.line.id).toBe("init-j");
  });

  it("gives a letter step its ran list, the worked formula and the shift line", () => {
    const step = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(1);
    expect(step.line.id).toBe("shift");
    expect(step.ran).toEqual([
      "loop",
      "test",
      "key",
      "shift",
      "emit",
      "advance",
    ]);
    expect(step.formula?.worked).toContain("(0 + 11)");
  });

  it("links the output cell of the first letter to the input and key cells", () => {
    const step = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(1);
    expect(tapeValue(tape(step, "out"), 0)).toBe("L");
    const link = step.links.find(
      (candidate) => candidate.to.pane === "out" && candidate.to.cell === 0,
    );
    expect(link).toBeDefined();
    expect(link?.from).toEqual(
      expect.arrayContaining([
        { pane: "in", cell: 0 },
        { pane: "key", cell: 0 },
      ]),
    );
  });

  it("gives encrypt the plain input and cipher output, and decrypt the reverse", () => {
    const encryptTrace = buildVigenereTrace({
      mode: "encrypt",
      text: "A",
      key: "B",
    });
    const encryptStep = encryptTrace.at(1);
    expect(tape(encryptStep, "in").role).toBe("plain");
    expect(tape(encryptStep, "out").role).toBe("cipher");

    const decryptTrace = buildVigenereTrace({
      mode: "decrypt",
      text: "A",
      key: "B",
    });
    const decryptStep = decryptTrace.at(1);
    expect(tape(decryptStep, "in").role).toBe("cipher");
    expect(tape(decryptStep, "out").role).toBe("plain");
  });

  it("holds plain data only: no angle brackets and no style text in a step", () => {
    const first = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(0);
    const json = JSON.stringify(first);
    expect(json).not.toContain("<");
    expect(json).not.toContain("style");
  });

  it("ends the last note with the letter wording or the character wording", () => {
    const letters = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(
      letters
        .at(letters.length - 1)
        .note.endsWith("Done. The last letter has been processed."),
    ).toBe(true);
    const passed = buildVigenereTrace({
      mode: "encrypt",
      text: "AB!",
      key: "LEMON",
    });
    expect(
      passed
        .at(passed.length - 1)
        .note.endsWith("Done. The last character has been processed."),
    ).toBe(true);
  });

  it("reports a violation when a step's ran list omits its main line", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[2];
    if (broken === undefined) {
      throw new Error("expected a step at index 2");
    }
    steps[2] = {
      ...broken,
      ran: broken.ran.filter((id) => id !== broken.line.id),
    };
    const copy = arrayTrace(steps, trace.segments);
    expect(traceViolations(copy, encryptIds).length).toBeGreaterThan(0);
  });

  it("reports a changed output cell that has no link into it", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[1];
    if (broken === undefined) {
      throw new Error("expected a step at index 1");
    }
    steps[1] = { ...broken, links: [] };
    const copy = arrayTrace(steps, trace.segments);
    const violations = traceViolations(copy, encryptIds);
    expect(violations.some((message) => message.includes("out[0]"))).toBe(true);
  });

  it("decrypts 123 !? with key KEY to the same text, one step per character", () => {
    const trace = buildVigenereTrace({
      mode: "decrypt",
      text: "123 !?",
      key: "KEY",
    });
    expect(trace.length).toBe(7);
    expect(lastOutput(trace)).toBe("123 !?");
  });

  it("holds the invariants and the engine agreement for arbitrary text and keys", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 120 }),
        fc.stringMatching(/^[A-Za-z]{1,12}$/),
        (text, key) => {
          const trace = buildVigenereTrace({ mode: "encrypt", text, key });
          const displayed = Array.from(text).slice(0, 400).join("");
          return (
            traceViolations(trace, encryptIds).length === 0 &&
            lastOutput(trace) === encrypt(displayed, key)
          );
        },
      ),
    );
  });
});
