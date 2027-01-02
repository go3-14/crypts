import { describe, expect, test } from "vitest";
import { RC4_ATTACK_MAP } from "../../app/algorithms/rc4/attack-map";
import {
  secondByteRun,
  topValue,
  type SecondByteResult,
} from "../../app/algorithms/rc4/attacks/secondByte";
import { RC4_EXAMPLE, RC4_HIDDEN } from "../../app/algorithms/rc4/examples";
import {
  checkInput,
  exampleInput,
  newKey,
  switchMode,
  switchSize,
  type Rc4Input,
} from "../../app/algorithms/rc4/inputState";
import { RC4_LISTING } from "../../app/algorithms/rc4/listing";
import {
  applyRc4Payload,
  buildRc4Payload,
} from "../../app/algorithms/rc4/share";
import {
  buildRc4Trace,
  sizeOfStepId,
  switchStepSize,
} from "../../app/algorithms/rc4/trace";
import { rc4Xor, schedule, toDigits } from "../../app/engine/rc4";
import { decodeShare, encodeShare } from "../../app/share/codec";
import { traceViolations } from "../../app/trace";

const KEY = Uint8Array.of(1, 2, 3, 4, 5);
const MESSAGE = new TextEncoder().encode("Meet at nine");
const LINES = new Set(RC4_LISTING.map((line) => line.id));
const build = (size: 16 | 256, message = MESSAGE, key = KEY) =>
  buildRc4Trace({ mode: "encrypt", message, key, size });

type Built = ReturnType<typeof build>;
const cells = (trace: Built, stepId: string, paneId: string) => {
  const pane = trace
    .at(trace.find(stepId))
    .panes.find((item) => item.id === paneId);
  if (pane === undefined || pane.kind === "curve") throw new Error(paneId);
  return [...pane.cells];
};
const seeded = (seed: number) => {
  let state = seed;
  return (length: number) =>
    Uint8Array.from({ length }, () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state >>> 24;
    });
};

describe("the steps", () => {
  test("one step per swap of the schedule and one per output value, in both sizes", () => {
    const small = build(16);
    const full = build(256);
    // Start, the schedule, the reset, then two digits or one byte for each of the 12 bytes.
    expect(small.length).toBe(1 + 16 + 1 + 24);
    expect(full.length).toBe(1 + 256 + 1 + 12);
    expect(traceViolations(small, LINES)).toEqual([]);
    expect(traceViolations(full, LINES)).toEqual([]);
  });

  test("the states and the output are those of the tested cipher", () => {
    const full = build(256);
    expect(cells(full, "n256/k256", "state")).toEqual([...schedule(KEY, 256)]);
    expect(cells(full, "n256/o12", "out")).toEqual([...rc4Xor(KEY, MESSAGE)]);
    const small = build(16);
    expect(cells(small, "n16/k16", "state")).toEqual([
      ...schedule(toDigits(KEY), 16),
    ]);
    const digits = rc4Xor(toDigits(KEY), toDigits(MESSAGE), 16);
    expect(cells(small, "n16/o24", "out")).toEqual(
      [...digits].map((digit) => digit.toString(16)),
    );
  });

  test("the first keystream byte is the one RFC 6229 lists", () => {
    expect(cells(build(256), "n256/o1", "stream")[0]).toBe(0xb2);
  });

  test("the teaching size reads the first 16 digits of a longer key", () => {
    const long = Uint8Array.from({ length: 20 }, (_, i) => i * 11);
    const trace = build(16, MESSAGE, long);
    expect(traceViolations(trace, LINES)).toEqual([]);
    expect(cells(trace, "n16/k16", "state")).toEqual([
      ...schedule(toDigits(long).slice(0, 16), 16),
    ]);
  });

  test("an empty message and the longest message are valid", () => {
    expect(traceViolations(build(16, new Uint8Array()), LINES)).toEqual([]);
    const longest = build(16, new Uint8Array(256));
    expect(longest.length).toBe(1 + 16 + 1 + 512);
    expect(traceViolations(longest, LINES)).toEqual([]);
  });

  test("switching the size keeps the place", () => {
    expect(switchStepSize("n16/start", 256)).toBe("n256/start");
    expect(switchStepSize("n256/k200", 16)).toBe("n16/k16");
    expect(switchStepSize("n16/k3", 256)).toBe("n256/k3");
    expect(switchStepSize("n16/reset", 256)).toBe("n256/reset");
    // Digits 5 and 6 are byte 3.
    expect(switchStepSize("n16/o5", 256)).toBe("n256/o3");
    expect(switchStepSize("n16/o6", 256)).toBe("n256/o3");
    expect(switchStepSize("n256/o3", 16)).toBe("n16/o5");
    expect(sizeOfStepId("n256/o3")).toBe(256);
    expect(sizeOfStepId("anything")).toBe(16);
  });
});

describe("the input", () => {
  const typed = (change: Partial<Rc4Input>) =>
    checkInput({ ...exampleInput(), ...change });

  test("the example is valid and opens on the teaching size", () => {
    expect(exampleInput().size).toBe(16);
    const check = checkInput(exampleInput());
    expect(check.ok && check.key).toEqual(KEY);
    expect(RC4_EXAMPLE.keyHex).toBe("01 02 03 04 05");
  });

  test("the output follows the size", () => {
    const real = typed({ size: 256 });
    expect(real.ok && real.output).toEqual(rc4Xor(KEY, MESSAGE));
    const small = typed({ size: 16 });
    expect(small.ok && small.output).not.toEqual(rc4Xor(KEY, MESSAGE));
  });

  test("an empty key, a long key and a long message are named", () => {
    const none = typed({ key: { text: "", format: "hex" } });
    expect(none.ok ? "" : none.key).toBe("Type a key of at least 1 byte.");
    const long = typed({ key: { text: "ab".repeat(257), format: "hex" } });
    expect(long.ok ? "" : long.key).toContain("The limit is 256");
    const wide = typed({ message: { text: "ab".repeat(257), format: "hex" } });
    expect(wide.ok ? "" : wide.message).toContain("The limit is 256");
  });

  test("a new key has 16 random bytes", () => {
    const next = newKey(exampleInput(), (length) =>
      new Uint8Array(length).fill(0xab),
    );
    expect(next.keySource).toBe("random");
    expect(next.key.text.split(" ")).toHaveLength(16);
  });

  test.each([16, 256] as const)(
    "size %i: switching to Decrypt and back gives the message",
    (size) => {
      const input = { ...exampleInput(), size };
      const there = switchMode(input, "decrypt");
      expect(there.message.format).toBe("hex");
      expect(switchMode(there, "encrypt").message).toEqual(input.message);
    },
  );

  test("changing the size in Decrypt keeps the decrypted message", () => {
    const decrypting = switchMode(exampleInput(), "decrypt");
    const real = checkInput(switchSize(decrypting, 256));
    expect(real.ok && real.output).toEqual(MESSAGE);
    expect(real.ok && real.message).toEqual(rc4Xor(KEY, MESSAGE));
  });
});

describe("the share link", () => {
  test.each([16, 256] as const)("size %i comes back whole", (size) => {
    const input = { ...exampleInput(), size };
    const payload = buildRc4Payload({
      input,
      stepId: `n${size}/o4`,
      sectionId: "how-it-breaks",
    });
    const sent = encodeShare(payload);
    if (!sent.ok) throw new Error("the link did not encode");
    const read = decodeShare(sent.fragment);
    if (!read.ok) throw new Error("the link did not decode");
    const applied = applyRc4Payload(read.payload);
    if (!applied.ok) throw new Error(applied.reason);
    expect(applied.state.input).toEqual({ ...input, keySource: "link" });
    expect(applied.state.stepId).toBe(`n${size}/o4`);
    expect(applied.state.sectionId).toBe("how-it-breaks");
  });

  test("another page's link and a broken key are refused", () => {
    const payload = buildRc4Payload({
      input: exampleInput(),
      stepId: "n16/start",
      sectionId: null,
    });
    expect(applyRc4Payload({ ...payload, a: "otp" })).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
    for (const k of ["", "0102", "32:0102", "16:", "16:zz", "16:01:02"]) {
      expect(applyRc4Payload({ ...payload, k }), k).toEqual({
        ok: false,
        reason: "cannot-read",
      });
    }
  });
});

describe("the second-byte attack", () => {
  const finish = (message: number[], total: number, seed: number) => {
    const run = secondByteRun({ message, total }, seeded(seed));
    for (;;) {
      const step = run.next();
      if (step.done) return step.value;
      expect(step.value.done).toBeLessThanOrEqual(total);
    }
  };
  const last = (result: SecondByteResult) => result.frames.at(-1)!;

  test("keeps growing counts and ends on the total", () => {
    const result = finish([0, 0], 65536, 3);
    const sizes = result.frames.map((frame) => frame.keys);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(sizes.length).toBeLessThanOrEqual(32);
    expect(last(result).keys).toBe(65536);
    for (const frame of result.frames) {
      expect(frame.counts.reduce((a, b) => a + b)).toBe(frame.keys);
    }
    expect(topValue(last(result).counts)).toBe(0);
  });

  test("finds the second byte of a message from the ciphertexts", () => {
    const message = [...new TextEncoder().encode("PIN 4071")];
    expect(topValue(last(finish(message, 65536, 4)).counts)).toBe(
      "I".charCodeAt(0),
    );
  });

  test("the samples are real ciphertexts of the message", () => {
    const message = [...MESSAGE];
    const keys = seeded(9)(16 * 256);
    const { samples } = finish(message, 1024, 9);
    expect(samples).toHaveLength(4);
    samples.forEach((sample, n) => {
      const key = keys.slice(16 * n, 16 * n + 16);
      expect(sample).toEqual([...rc4Xor(key, MESSAGE).slice(0, 8)]);
    });
  });

  test("a tie has no top value", () => {
    const counts = new Array<number>(256).fill(0);
    expect(topValue(counts)).toBeNull();
    counts[3] = 2;
    counts[9] = 2;
    expect(topValue(counts)).toBeNull();
    counts[9] = 3;
    expect(topValue(counts)).toBe(9);
  });

  test("a short message and a wrong total are refused", () => {
    const start = (message: number[], total: number) => () =>
      secondByteRun({ message, total }, seeded(1)).next();
    expect(start([1], 1024)).toThrow(RangeError);
    expect(start([1, 256], 1024)).toThrow(RangeError);
    expect(start([1, 2], 0)).toThrow(RangeError);
    expect(start([1, 2], 2 ** 24)).toThrow(RangeError);
  });
});

test("the attack rows are unique, and the hidden messages have a second byte", () => {
  const ids = RC4_ATTACK_MAP.map((row) => row.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toEqual([
    "second-byte-bias",
    "broadcast",
    "wep-key",
    "later-bytes",
    "key-reuse",
  ]);
  expect(RC4_HIDDEN.length).toBeGreaterThan(2);
  for (const message of RC4_HIDDEN) expect(message).toMatch(/^[ -~]{8,}$/);
});
