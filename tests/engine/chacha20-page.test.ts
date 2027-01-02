import { describe, expect, test } from "vitest";
import { CHACHA_ATTACK_MAP } from "../../app/algorithms/chacha20/attack-map";
import {
  CHACHA_EXAMPLE,
  CHACHA_FLIP,
  CHACHA_PAIRS,
} from "../../app/algorithms/chacha20/examples";
import {
  blockCount,
  checkInput,
  exampleInput,
  newKey,
  newNonce,
  switchMode,
} from "../../app/algorithms/chacha20/inputState";
import { CHACHA_LISTING } from "../../app/algorithms/chacha20/listing";
import {
  applyChachaPayload,
  buildChachaPayload,
} from "../../app/algorithms/chacha20/share";
import {
  buildChachaTrace,
  switchDetail,
  viewOfStepId,
} from "../../app/algorithms/chacha20/trace";
import { chacha20Xor, chachaBlock } from "../../app/engine/chacha20";
import { decodeShare, encodeShare } from "../../app/share/codec";
import { traceViolations } from "../../app/trace";

const KEY = Uint8Array.from({ length: 32 }, (_, i) => i);
const NONCE = Uint8Array.of(0, 0, 0, 9, 0, 0, 0, 0x4a, 0, 0, 0, 0);
const MESSAGE = Uint8Array.from({ length: 100 }, (_, i) => i);
const base = {
  mode: "encrypt" as const,
  message: MESSAGE,
  key: KEY,
  nonce: NONCE,
  counter: 1,
};
const LINES = new Set(CHACHA_LISTING.map((line) => line.id));
const counting = (length: number) =>
  Uint8Array.from({ length }, (_, i) => 200 - i);

type Built = ReturnType<typeof buildChachaTrace>;
const cells = (trace: Built, stepId: string, paneId: string) => {
  const pane = trace
    .at(trace.find(stepId))
    .panes.find((item) => item.id === paneId);
  if (pane === undefined || pane.kind === "curve") throw new Error(paneId);
  return [...pane.cells];
};

describe("the steps", () => {
  test("one step per quarter round, or one per operation", () => {
    const quarters = buildChachaTrace({ ...base, block: 0, detail: false });
    const operations = buildChachaTrace({ ...base, block: 0, detail: true });
    // Setup, 80 quarter rounds, the addition, the bytes and the XOR.
    expect(quarters.length).toBe(84);
    expect(operations.length).toBe(964);
    expect(traceViolations(quarters, LINES)).toEqual([]);
    expect(traceViolations(operations, LINES)).toEqual([]);
  });

  test("the states are those of the tested block function, in both views", () => {
    const block = chachaBlock(KEY, 1, NONCE);
    for (const detail of [false, true]) {
      const trace = buildChachaTrace({ ...base, block: 0, detail });
      const last = detail ? "b1/r20/q4/s12" : "b1/r20/q4";
      expect(cells(trace, "b1/start", "state")).toEqual([...block.initial]);
      expect(cells(trace, last, "state")).toEqual([...block.mixed]);
      expect(cells(trace, "b1/add", "state")).toEqual([...block.final]);
      expect(cells(trace, "b1/bytes", "stream")).toEqual([...block.keystream]);
      expect(cells(trace, "b1/xor", "out")).toEqual([
        ...chacha20Xor(KEY, 1, NONCE, MESSAGE).slice(0, 64),
      ]);
    }
  });

  test("the last block uses the next counter and only the bytes it needs", () => {
    const trace = buildChachaTrace({ ...base, block: 1, detail: false });
    expect(cells(trace, "b2/start", "state")[12]).toBe(2);
    expect(cells(trace, "b2/xor", "out")).toEqual([
      ...chacha20Xor(KEY, 1, NONCE, MESSAGE).slice(64),
    ]);
    expect(traceViolations(trace, LINES)).toEqual([]);
  });

  test("an empty message still shows the block", () => {
    const trace = buildChachaTrace({
      ...base,
      message: new Uint8Array(),
      block: 0,
      detail: false,
    });
    expect(traceViolations(trace, LINES)).toEqual([]);
  });

  test("switching the detail keeps the state on screen", () => {
    const quarters = buildChachaTrace({ ...base, block: 0, detail: false });
    const operations = buildChachaTrace({ ...base, block: 0, detail: true });
    for (let i = 0; i < quarters.length; i++) {
      const id = quarters.at(i).id;
      const there = switchDetail(id, true);
      expect(cells(operations, there, "state")).toEqual(
        cells(quarters, id, "state"),
      );
      expect(switchDetail(there, false)).toBe(id);
    }
    expect(switchDetail("b1/r3/q2/s5", false)).toBe("b1/r3/q2");
  });

  test("a step id names its block and its view", () => {
    expect(viewOfStepId("b3/r2/q1/s4")).toEqual({ block: 2, detail: true });
    expect(viewOfStepId("b1/add")).toEqual({ block: 0, detail: false });
    expect(viewOfStepId("nonsense")).toEqual({ block: 0, detail: false });
  });
});

describe("the input", () => {
  test("the example is readable and uses the key, nonce and counter of RFC 8439", () => {
    const check = checkInput(exampleInput());
    if (!check.ok) throw new Error("example refused");
    expect(check.key).toEqual(KEY);
    expect(check.nonce).toEqual(NONCE);
    expect(check.counter).toBe(1);
    expect(new TextDecoder().decode(check.message)).toBe(
      CHACHA_EXAMPLE.message,
    );
    // More than one block, so the block picker has something to show.
    expect(blockCount(check.message.length)).toBe(2);
  });

  test.each([
    [
      "key",
      { key: { text: "00 01", format: "hex" } },
      "The key has 2 bytes. It must have exactly 32. Add 30 bytes.",
    ],
    [
      "nonce",
      { nonce: { text: "00".repeat(13), format: "hex" } },
      "The nonce has 13 bytes. It must have exactly 12. Remove 1 byte.",
    ],
    [
      "counter",
      { counter: "1.5" },
      "The counter must be a whole number from 0 to 4294967295.",
    ],
    [
      "counter",
      { counter: "" },
      "The counter must be a whole number from 0 to 4294967295.",
    ],
    [
      "counter",
      { counter: "4294967295" },
      "This message needs 2 blocks, so the counter would pass its limit of 4294967295 and repeat a keystream. Use a smaller counter.",
    ],
    [
      "message",
      { message: { text: "x".repeat(257), format: "text" } },
      "This is 257 bytes. The limit is 256. Remove 1 byte.",
    ],
  ] as const)(
    "a wrong %s is explained under its field",
    (field, change, text) => {
      const check = checkInput({ ...exampleInput(), ...change });
      if (check.ok) throw new Error("accepted");
      expect(check[field]).toBe(text);
    },
  );

  test("new keys and nonces have the right size and keep the rest", () => {
    const keyed = newKey(exampleInput(), counting);
    const next = checkInput(newNonce(keyed, counting));
    if (!next.ok) throw new Error("refused");
    expect(next.key).toEqual(counting(32));
    expect(next.nonce).toEqual(counting(12));
    expect(keyed.keySource).toBe("random");
  });

  test("switching the mode twice gives the message back", () => {
    const there = switchMode(exampleInput(), "decrypt");
    expect(there.message.format).toBe("hex");
    expect(switchMode(there, "encrypt")).toEqual(exampleInput());
  });
});

describe("the share link", () => {
  const input = {
    ...exampleInput(),
    counter: "7",
    nonce: { text: "AAECAwQFBgcICQoL", format: "base64" as const },
  };

  test("brings back the message, key, nonce, counter and step", () => {
    const built = encodeShare(
      buildChachaPayload({ input, stepId: "b2/r3/q1/s4", sectionId: null }),
    );
    if (!built.ok) throw new Error(built.reason);
    const read = decodeShare(built.fragment);
    if (!read.ok) throw new Error(read.reason);
    const applied = applyChachaPayload(read.payload);
    if (!applied.ok) throw new Error(applied.reason);
    expect(applied.state.stepId).toBe("b2/r3/q1/s4");
    expect(applied.state.input.keySource).toBe("link");
    expect(checkInput(applied.state.input)).toEqual(checkInput(input));
  });

  test("256 random bytes still fit", () => {
    const random = Uint8Array.from({ length: 256 }, (_, i) => (i * 167) % 251);
    const text = Buffer.from(random).toString("base64");
    const built = encodeShare(
      buildChachaPayload({
        input: { ...input, message: { text, format: "base64" } },
        stepId: "b4/r20/q4/s12",
        sectionId: "how-it-breaks",
      }),
    );
    expect(built.ok).toBe(true);
  });

  test("a damaged key field or another cipher's link is refused", () => {
    const payload = buildChachaPayload({
      input,
      stepId: "b1/start",
      sectionId: null,
    });
    for (const k of [
      "",
      "00",
      `${payload.k}:1`,
      payload.k.replace(/7$/, "x"),
    ]) {
      expect(applyChachaPayload({ ...payload, k })).toEqual({
        ok: false,
        reason: "cannot-read",
      });
    }
    expect(applyChachaPayload({ ...payload, a: "otp" })).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });
});

describe("the built-in examples", () => {
  test("each pair has equal lengths and holds its crib", () => {
    for (const { first, second, crib } of CHACHA_PAIRS) {
      expect(first).toHaveLength(second.length);
      expect(`${first}|${second}`).toContain(crib);
    }
  });

  test("the flip goal is one bit away", () => {
    const encode = (text: string) => new TextEncoder().encode(text);
    const goal = encode(CHACHA_FLIP.goal);
    const changed = encode(CHACHA_FLIP.message)
      .map((byte, i) => byte ^ (goal[i] ?? 0))
      .filter((byte) => byte !== 0);
    expect([...changed]).toEqual([0x02]);
  });

  test("the attack table never says that reuse breaks the cipher itself", () => {
    const reuse = CHACHA_ATTACK_MAP.find((row) => row.id === "nonce-reuse");
    expect(reuse?.cause).toBe("misuse");
    expect(
      CHACHA_ATTACK_MAP.some((row) => row.feasibility === "none-known"),
    ).toBe(true);
  });
});
