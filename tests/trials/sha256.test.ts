import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { traceViolations, type Trace } from "../../app/trace/index";
import {
  buildSha256Trace,
  padBlock,
  SHA256_LINE_IDS,
} from "./traces/sha256Trace";

const ABC_DIGEST =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

const encoder = new TextEncoder();

// Deterministic messages of every length from 0 to 55 bytes, so the trial repeats the same
// 200 inputs on every run. The generator is a fixed LCG and is only used for the test data.
function fixedMessages(count: number): Uint8Array[] {
  let seed = 0x2f6e2b1;
  const next = (): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed >>> 16;
  };
  return Array.from({ length: count }, (_, index) =>
    Uint8Array.from({ length: index % 56 }, () => next() & 0xff),
  );
}

function wordsOf(
  trace: Trace,
  index: number,
  id: string,
): readonly (number | null)[] {
  const pane = trace.at(index).panes.find((candidate) => candidate.id === id);
  if (pane === undefined || pane.kind !== "words") {
    throw new Error(`step ${index} has no words pane ${id}`);
  }
  return pane.cells;
}

describe("SHA-256 trial: compression of abc", () => {
  it("gives the digest ba7816bf...15ad, with node:crypto as the oracle", () => {
    const built = buildSha256Trace(encoder.encode("abc"));
    expect(built.digestHex).toBe(ABC_DIGEST);
    expect(createHash("sha256").update("abc").digest("hex")).toBe(ABC_DIGEST);
  });

  it("reports zero violations from traceViolations", () => {
    const built = buildSha256Trace(encoder.encode("abc"));
    expect(traceViolations(built.trace, SHA256_LINE_IDS)).toEqual([]);
  });

  it("has 64 round steps, one per round, in order", () => {
    const { trace } = buildSha256Trace(encoder.encode("abc"));
    const rounds: string[] = [];
    for (let index = 0; index < trace.length; index++) {
      const id = trace.at(index).id;
      if (id.startsWith("round-")) {
        rounds.push(id);
      }
    }
    expect(rounds).toHaveLength(64);
    expect(rounds[0]).toBe("round-0");
    expect(rounds[63]).toBe("round-63");
  });

  it("matches the published round 0 working variables a = 5d6aebcd and e = fa2a4622", () => {
    const { trace } = buildSha256Trace(encoder.encode("abc"));
    const round0 = trace.find("round-0");
    const cells = wordsOf(trace, round0, "work");
    expect(cells[0]).toBe(0x5d6aebcd);
    expect(cells[4]).toBe(0xfa2a4622);
  });

  it("gives every link after the first step a non-empty from list, so no link is empty", () => {
    const { trace } = buildSha256Trace(encoder.encode("abc"));
    for (let index = 1; index < trace.length; index++) {
      const step = trace.at(index);
      expect(step.links.length).toBeGreaterThan(0);
      for (const link of step.links) {
        expect(link.from.length).toBeGreaterThan(0);
      }
    }
  });

  it("has 130 steps: init, a schedule step and a round step per round, and the digest", () => {
    const { trace } = buildSha256Trace(encoder.encode("abc"));
    expect(trace.length).toBe(130);
  });

  it("rejects a message longer than one block", () => {
    expect(() => padBlock(new Uint8Array(56))).toThrow(RangeError);
  });
});

describe("SHA-256 trial: agreement with node:crypto", () => {
  it("matches node:crypto on 200 fixed messages of 0 to 55 bytes, with zero violations", () => {
    for (const message of fixedMessages(200)) {
      const built = buildSha256Trace(message);
      const oracle = createHash("sha256").update(message).digest("hex");
      expect(built.digestHex).toBe(oracle);
      expect(traceViolations(built.trace, SHA256_LINE_IDS)).toEqual([]);
    }
  });
});
