// Phase 4 audit gap for POLY-02: the default primer hill climb, run on the engine with the committed
// English quadgrams and no UI, must recover the hidden primer of the Autokey practice text.
// It fails if the climb, its seed or the practice ciphertext drift apart.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { primerHillClimb } from "../../app/algorithms/autokey/attacks/primerHillClimb";
import { AUTOKEY_PRACTICE } from "../../app/algorithms/autokey/practice";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

function runToEnd<Y, R>(run: Generator<Y, R, void>): R {
  for (;;) {
    const step = run.next();
    if (step.done) {
      return step.value;
    }
  }
}

describe("Autokey practice primer, engine only", () => {
  it("the default climb at seed 7 ranks the hidden primer first", () => {
    const binary = new Uint8Array(readFileSync(BINARY_PATH));
    const result = runToEnd(
      primerHillClimb({
        ciphertext: AUTOKEY_PRACTICE.ciphertext,
        seed: 7,
        binary,
        meta,
      }),
    );
    expect(result.bestPrimer).toBe(AUTOKEY_PRACTICE.hiddenPrimer);
    expect(result.ranked[0]?.rank).toBe(1);
  });
});
