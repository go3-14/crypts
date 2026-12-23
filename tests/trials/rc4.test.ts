import { describe, expect, it } from "vitest";
import { traceViolations } from "../../app/trace/index";
import { buildRc4Trace, RC4_LINE_IDS } from "./traces/rc4Trace";

// RFC 6229, key 0102030405 (40 bits), keystream offsets 0 to 15.
const KEY = Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05]);
const RFC6229_OFFSET_0_TO_15 =
  "b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8";

describe("RC4 trial: RFC 6229 keystream", () => {
  it("gives the RFC 6229 keystream bytes 0 to 15 for key 0102030405", () => {
    const expected = RFC6229_OFFSET_0_TO_15.split(" ").map((hex) =>
      Number.parseInt(hex, 16),
    );
    const { keystream } = buildRc4Trace(KEY, 16);
    expect(keystream).toEqual(expected);
  });

  it("reports zero violations from traceViolations on the 16 byte trace", () => {
    const { trace } = buildRc4Trace(KEY, 16);
    expect(traceViolations(trace, RC4_LINE_IDS)).toEqual([]);
  });

  it("gives every link a non-empty from list, except the two constant resets", () => {
    const { trace } = buildRc4Trace(KEY, 16);
    for (let index = 1; index < trace.length; index++) {
      const step = trace.at(index);
      for (const link of step.links) {
        if (step.id === "prga-reset") {
          expect(link.from).toEqual([]);
        } else {
          expect(link.from.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("builds a 3000 byte keystream trace in under 500 ms", () => {
    const start = performance.now();
    const { trace } = buildRc4Trace(KEY, 3000);
    const elapsed = performance.now() - start;
    // init, 256 key-schedule swaps, the generator reset, then one step per keystream byte.
    expect(trace.length).toBe(1 + 256 + 1 + 3000);
    expect(elapsed).toBeLessThan(500);
  });

  it(
    "reports zero violations on the 3000 byte trace too",
    { timeout: 60_000 },
    () => {
      const { trace } = buildRc4Trace(KEY, 3000);
      expect(traceViolations(trace, RC4_LINE_IDS)).toEqual([]);
    },
  );
});
