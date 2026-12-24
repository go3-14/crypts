import { describe, expect, it } from "vitest";
import { atbash, encryptAffine } from "../../app/engine/affine";
import { ATBASH_ATTACK_MAP } from "../../app/algorithms/atbash/attack-map";
import {
  ATBASH_LISTING_ID,
  atbashLines,
} from "../../app/algorithms/atbash/listing";
import { ATBASH_MANIFEST } from "../../app/algorithms/atbash/manifest";
import { ATBASH_EXAMPLE } from "../../app/algorithms/atbash/examples";
import { buildAtbashTrace } from "../../app/algorithms/atbash/trace";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";
import { traceViolations } from "../../app/trace/invariants";

// Atbash is the affine cipher with a = 25 and b = 25 (MONO-02, UI-SPEC choice C35). These tests check
// the mirror against published worked examples, against its own inverse, and against encryptAffine.

const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

describe("atbash", () => {
  it("maps A to Z, Z to A and M to N", () => {
    expect(atbash("A")).toBe("Z");
    expect(atbash("Z")).toBe("A");
    expect(atbash("M")).toBe("N");
  });

  it("matches the published worked examples", () => {
    // Wikipedia's Atbash examples: ATBASH becomes ZGYZHS, and Hello becomes Svool.
    expect(atbash("ATBASH")).toBe("ZGYZHS");
    expect(atbash("Hello")).toBe("Svool");
    expect(atbash("Hello, World!")).toBe("Svool, Dliow!");
  });

  it("is its own inverse for a mixed-case passage with punctuation", () => {
    const passage =
      "It is a truth universally acknowledged, that a single man (in want of a wife).";
    expect(atbash(atbash(passage))).toBe(passage);
    expect(atbash(passage)).not.toBe(passage);
  });

  it("reflects each letter about the middle of the alphabet, in both cases", () => {
    LETTERS.forEach((upper, index) => {
      const mirror = LETTERS[25 - index] ?? "";
      expect(atbash(upper)).toBe(mirror);
      expect(atbash(upper.toLowerCase())).toBe(mirror.toLowerCase());
    });
  });

  it("equals encryptAffine with a = 25 and b = 25 for all 26 letters, in both cases", () => {
    for (const upper of LETTERS) {
      expect(atbash(upper)).toBe(encryptAffine(upper, 25, 25));
      const lower = upper.toLowerCase();
      expect(atbash(lower)).toBe(encryptAffine(lower, 25, 25));
    }
  });

  it("gives the same result as encryptAffine for a whole passage", () => {
    const passage = "Pride and Prejudice, chapter 1: it is a truth.";
    expect(atbash(passage)).toBe(encryptAffine(passage, 25, 25));
  });

  it("passes other characters through unchanged", () => {
    expect(atbash("1 + 2 = 3?")).toBe("1 + 2 = 3?");
    expect(atbash("caf\u00e9")).toBe("xzu\u00e9");
  });

  it("returns an empty string for empty input", () => {
    expect(atbash("")).toBe("");
  });
});

describe("atbash trace", () => {
  const passage = ATBASH_EXAMPLE.plaintext;
  const encryptIds = atbashLines("encrypt").map((line) => line.id);
  const decryptIds = atbashLines("decrypt").map((line) => line.id);

  it("passes the trace checker in encrypt and decrypt, and for empty text", () => {
    const encrypt = buildAtbashTrace({ mode: "encrypt", text: passage });
    expect(traceViolations(encrypt, new Set(encryptIds))).toEqual([]);
    const decrypt = buildAtbashTrace({
      mode: "decrypt",
      text: atbash(passage),
    });
    expect(traceViolations(decrypt, new Set(decryptIds))).toEqual([]);
    const empty = buildAtbashTrace({ mode: "encrypt", text: "" });
    expect(empty.length).toBe(1);
    expect(traceViolations(empty, new Set(encryptIds))).toEqual([]);
  });

  it("names only listing ids in every step", () => {
    const trace = buildAtbashTrace({ mode: "encrypt", text: "Hi, all." });
    for (let index = 0; index < trace.length; index++) {
      const step = trace.at(index);
      expect(step.line.listing).toBe(ATBASH_LISTING_ID);
      expect(encryptIds).toContain(step.line.id);
      for (const id of step.ran) {
        expect(encryptIds).toContain(id);
      }
    }
  });

  it("writes the same output as the engine, in both modes", () => {
    const encrypt = buildAtbashTrace({ mode: "encrypt", text: passage });
    const last = encrypt.at(encrypt.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    expect(out?.kind === "tape" ? out.cells.join("") : "").toBe(
      atbash(passage),
    );

    const decrypt = buildAtbashTrace({
      mode: "decrypt",
      text: atbash(passage),
    });
    const back = decrypt.at(decrypt.length - 1);
    const plain = back.panes.find((pane) => pane.id === "out");
    expect(plain?.kind === "tape" ? plain.cells.join("") : "").toBe(passage);
  });

  it("shows the fixed rule as one label, with no letters in the key row", () => {
    const trace = buildAtbashTrace({ mode: "encrypt", text: "Hello" });
    const key = trace.at(1).panes.find((pane) => pane.id === "key");
    expect(key?.label).toBe("Fixed rule");
    expect(
      key?.kind === "tape" ? key.cells.every((cell) => cell === "") : false,
    ).toBe(true);
  });

  it("gives the mirror formula and its worked check in each letter step", () => {
    const encrypt = buildAtbashTrace({ mode: "encrypt", text: "Ab" });
    expect(encrypt.at(1).formula).toEqual({
      general: "c = 25 - p",
      worked: "25 - 0 = 25",
    });
    const decrypt = buildAtbashTrace({ mode: "decrypt", text: "Zb" });
    expect(decrypt.at(1).formula?.general).toBe("p = 25 - c");
    expect(decrypt.at(1).note).toContain(
      "Applying the mirror again gives 25 - 0 = 25",
    );
  });

  it("passes other characters through and gives them no formula", () => {
    const trace = buildAtbashTrace({ mode: "encrypt", text: "a, b" });
    expect(trace.at(2).line.id).toBe("pass-output");
    expect(trace.at(2).formula).toBeUndefined();
    expect(trace.at(2).note.startsWith(", is not a letter from A to Z.")).toBe(
      true,
    );
  });

  it("caps the trace at the player character limit", () => {
    const long = "a".repeat(PLAYER_CHAR_LIMIT + 50);
    const trace = buildAtbashTrace({ mode: "encrypt", text: long });
    expect(trace.length).toBe(PLAYER_CHAR_LIMIT + 1);
  });
});

describe("atbash listing, manifest and attack map", () => {
  it("uses the same ids in both modes, and changes only the letters of the reflect line", () => {
    const encrypt = atbashLines("encrypt");
    const decrypt = atbashLines("decrypt");
    expect(decrypt.map((line) => line.id)).toEqual(
      encrypt.map((line) => line.id),
    );
    expect(encrypt.find((line) => line.id === "reflect")?.code).toContain(
      "c ← 25 - p",
    );
    expect(decrypt.find((line) => line.id === "reflect")?.code).toContain(
      "p ← 25 - c",
    );
  });

  it("has no key in its facts and the UI-SPEC summary", () => {
    expect(ATBASH_MANIFEST.facts.keyRule).toBe("None. The mapping is fixed.");
    expect(ATBASH_MANIFEST.summary.join(" ")).toBe(
      "Atbash reverses the alphabet: A becomes Z, B becomes Y, and so on. It has no key, so anyone who knows the method can read it. It is the affine cipher with a = 25 and b = 25.",
    );
    expect(ATBASH_MANIFEST.facts.securityStatus).toBe("broken");
  });

  it("has two attack rows: recognition as text only, and frequency analysis as a live demo", () => {
    expect(ATBASH_ATTACK_MAP.map((row) => row.id)).toEqual([
      "mirror",
      "frequency",
    ]);
    expect(ATBASH_ATTACK_MAP[0]?.technique.id).toBe("recognition");
    expect(ATBASH_ATTACK_MAP[0]?.demo).toBe("text-only");
    expect(ATBASH_ATTACK_MAP[1]?.technique.id).toBe("frequency-analysis");
    expect(ATBASH_ATTACK_MAP[1]?.demo).toBe("live-above");
  });

  it("is the Pride and Prejudice opening, with its source", () => {
    expect(ATBASH_EXAMPLE.source.title).toBe("Pride and Prejudice");
    expect(
      ATBASH_EXAMPLE.plaintext.startsWith("It is a truth universally"),
    ).toBe(true);
  });
});
