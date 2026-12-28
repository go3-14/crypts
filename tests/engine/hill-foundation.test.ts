import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import type { AttackRun } from "../../app/attacks/types";
import { HILL_ATTACK_ROWS } from "../../app/algorithms/hill/attack-rows";
import { HILL_ATTACKS } from "../../app/algorithms/hill/attacks/index";
import { knownPlaintextAttack } from "../../app/algorithms/hill/attacks/knownPlaintext";
import { hillBruteForce2x2 } from "../../app/algorithms/hill/attacks/bruteForce2x2";
import {
  HILL_EXAMPLE,
  HILL_WORKING_KEY,
  HILL_WORKING_TEXT,
} from "../../app/algorithms/hill/examples";
import {
  HILL_LINE_IDS,
  HILL_LISTING_ID,
} from "../../app/algorithms/hill/listing";
import { HILL_MANIFEST } from "../../app/algorithms/hill/manifest";
import {
  applyHillPayload,
  buildHillPayload,
  hillKeyFromText,
  hillKeyToText,
} from "../../app/algorithms/hill/share";
import { buildHillTrace } from "../../app/algorithms/hill/trace";
import {
  HillKeyError,
  hillDeterminant,
  hillEncryptBlocks,
  type HillKey,
} from "../../app/engine/hill";
import { traceViolations } from "../../app/trace/invariants";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

function drain<R>(run: AttackRun<R>): R {
  for (;;) {
    const step = run.next();
    if (step.done) return step.value;
  }
}

const TWO_BY_TWO: HillKey = [
  [3, 3],
  [2, 5],
];
const THREE_BY_THREE: HillKey = [
  [6, 24, 1],
  [13, 16, 10],
  [20, 17, 15],
];

describe("share", () => {
  it("share payload is algorithm hill, carries the key in k as letters, and keeps key entries out of i", () => {
    const payload = buildHillPayload({
      mode: "encrypt",
      stepId: "enc/b1/r1",
      text: "IT",
      key: TWO_BY_TWO,
      sectionId: null,
    });
    expect(payload.a).toBe("hill");
    expect(payload.k).toBe("DDCF");
    expect(payload.i).toBe("IT");
    expect(payload.f).toBe("text");
    expect(payload.m).toBe("e");
    expect(payload.sec).toBeUndefined();
  });

  it("round-trips 2 by 2 and 3 by 3 keys through the canonical text form", () => {
    expect(hillKeyToText(TWO_BY_TWO)).toBe("DDCF");
    expect(hillKeyFromText(hillKeyToText(TWO_BY_TWO))).toEqual(TWO_BY_TWO);
    expect(hillKeyFromText(hillKeyToText(THREE_BY_THREE))).toEqual(
      THREE_BY_THREE,
    );
    // Only 4 or 9 letters make a key. Anything else is refused.
    expect(hillKeyFromText("DDC")).toBeNull();
    expect(hillKeyFromText("DD-F")).toBeNull();
  });

  it("applies a payload for hill back to its state and refuses a payload for another cipher", () => {
    const payload = buildHillPayload({
      mode: "decrypt",
      stepId: "dec/start",
      text: "DH",
      key: TWO_BY_TWO,
      sectionId: "leak",
    });
    const applied = applyHillPayload(payload);
    expect(applied.ok).toBe(true);
    if (applied.ok) {
      expect(applied.state.key).toEqual(TWO_BY_TWO);
      expect(applied.state.mode).toBe("decrypt");
      expect(applied.state.sectionId).toBe("leak");
    }
    const other = applyHillPayload({ ...payload, a: "affine" });
    expect(other).toEqual({ ok: false, reason: "wrong-cipher" });
  });
});

describe("trace", () => {
  it("the working example trace passes traceViolations", () => {
    const trace = buildHillTrace({ text: HILL_WORKING_TEXT, key: TWO_BY_TWO });
    expect(traceViolations(trace, HILL_LINE_IDS)).toEqual([]);
  });

  it("the last output cells equal the engine encryption of the working text", () => {
    const trace = buildHillTrace({ text: HILL_WORKING_TEXT, key: TWO_BY_TWO });
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    if (out?.kind !== "tape") return;
    const cipher = out.cells.map((value) => String(value)).join("");
    expect(cipher).toBe(hillEncryptBlocks(HILL_WORKING_TEXT, TWO_BY_TWO));
    expect(trace.find("enc/b1/r1")).toBe(1);
    expect(trace.find("enc/b1/r2")).toBe(2);
    expect(trace.at(0).line.listing).toBe(HILL_LISTING_ID);
  });

  it("the trace refuses a key with no inverse and never changes it", () => {
    const bad: HillKey = [
      [2, 3],
      [2, 4],
    ];
    const before = JSON.stringify(bad);
    expect(() => buildHillTrace({ text: "IT", key: bad })).toThrow(
      HillKeyError,
    );
    expect(JSON.stringify(bad)).toBe(before);
  });

  it("the working key object is unchanged after the trace runs", () => {
    const before = JSON.stringify(TWO_BY_TWO);
    buildHillTrace({ text: HILL_WORKING_TEXT, key: TWO_BY_TWO });
    expect(JSON.stringify(TWO_BY_TWO)).toBe(before);
  });
});

describe("known-plaintext solve", () => {
  it("the solve from the working blocks returns the working key", () => {
    // IT and RU are blocks 1 and 4 of the working text, and DH and HE are their ciphertext.
    const result = knownPlaintextAttack("ITRU", "DHHE", 2);
    // The determinant reported is that of the plaintext matrix [[8, 17], [19, 20]], which is 19.
    expect(result).toEqual({ ok: true, key: TWO_BY_TWO, determinant: 19 });
  });

  it("refuses blocks whose plaintext matrix has no inverse, and names the determinant and factor", () => {
    const result = knownPlaintextAttack("AAAB", "DHHE", 2);
    expect(result.ok).toBe(false);
    if (!result.ok && result.reason === "cannot-solve") {
      expect(result.determinant).toBe(0);
      expect(result.factor).toBe(26);
    }
  });
});

describe("examples and manifest", () => {
  it("the working key has determinant 9 and the working block is IT", () => {
    expect(HILL_WORKING_KEY).toEqual(TWO_BY_TWO);
    expect(hillDeterminant(HILL_WORKING_KEY)).toBe(9);
    expect(HILL_EXAMPLE.block).toBe("IT");
  });

  it("the manifest slug is hill and its attack rows are the Hill rows", () => {
    expect(HILL_MANIFEST.slug).toBe("hill");
    expect(HILL_MANIFEST.attacks).toEqual(HILL_ATTACK_ROWS);
  });
});

describe("attacks", () => {
  it("the attack rows have ids known-plaintext and brute-force-2x2", () => {
    expect(HILL_ATTACK_ROWS.map((row) => row.id)).toEqual([
      "known-plaintext",
      "brute-force-2x2",
    ]);
    expect(HILL_ATTACK_ROWS[0]?.demo).toBe("live-below");
    expect(HILL_ATTACK_ROWS[1]?.demo).toBe("text-only");
  });

  it("the registry has exactly one key, hill/brute-force-keys", () => {
    expect(Object.keys(HILL_ATTACKS)).toEqual(["hill/brute-force-keys"]);
  });

  it("the brute force skips every key whose determinant shares a factor with 26", () => {
    const ciphertext = "ABCDEFGHIJ";
    const binary = new Uint8Array(readFileSync(BINARY_PATH));
    const run = hillBruteForce2x2({ ciphertext, binary, meta });
    const result = drain(run);

    // Count the non-invertible keys directly, from the determinant ad - bc mod 26.
    let nonInvertible = 0;
    let invertible = 0;
    for (let a = 0; a < 26; a++)
      for (let b = 0; b < 26; b++)
        for (let c = 0; c < 26; c++)
          for (let d = 0; d < 26; d++) {
            const det = (((a * d - b * c) % 26) + 26) % 26;
            if (gcd(det, 26) === 1) invertible++;
            else nonInvertible++;
          }

    expect(invertible).toBe(157248);
    expect(result.tried).toBe(invertible);
    expect(result.skipped).toBe(nonInvertible);
    expect(result.total).toBe(26 ** 4);
    expect(result.best).not.toBeNull();
  });
});

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
