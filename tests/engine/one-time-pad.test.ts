import { describe, expect, test } from "vitest";
import {
  buildOtpPayload,
  applyOtpPayload,
} from "../../app/algorithms/one-time-pad/share";
import {
  FLIP_DEMO,
  HIDDEN_PAIRS,
  OTP_EXAMPLE,
} from "../../app/algorithms/one-time-pad/examples";
import {
  checkInput,
  editMessage,
  editPad,
  exampleInput,
  newPad,
  switchMode,
  type OtpInput,
} from "../../app/algorithms/one-time-pad/inputState";
import {
  OTP_LISTING_LINES,
  otpLines,
} from "../../app/algorithms/one-time-pad/listing";
import { buildOtpTrace } from "../../app/algorithms/one-time-pad/trace";
import {
  flipBit,
  rankPositions,
  xorOverlap,
} from "../../app/attacks/reusedPad";
import { PAD_BYTE_LIMIT } from "../../app/engine/limits";
import { applyPad } from "../../app/engine/onetimepad";
import { decodeShare, encodeShare } from "../../app/share/codec";
import { traceViolations } from "../../app/trace/index";

const bytes = (text: string) => new TextEncoder().encode(text);
const text = (data: Uint8Array) => new TextDecoder().decode(data);
// A stand-in for the browser's random source, so each call gives other bytes.
function countingPads() {
  let calls = 0;
  return (length: number) => {
    calls += 1;
    return Uint8Array.from({ length }, (_, i) => (calls * 101 + i * 37) % 256);
  };
}
function valid(input: OtpInput) {
  const check = checkInput(input);
  if (!check.ok) throw new Error(JSON.stringify(check));
  return check;
}

describe("applyPad", () => {
  test("XORs each byte with the pad byte at the same place", () => {
    expect(
      applyPad(
        Uint8Array.of(0x50, 0x00, 0xff),
        Uint8Array.of(0x3a, 0x7c, 0xff),
      ),
    ).toEqual(Uint8Array.of(0x6a, 0x7c, 0x00));
  });

  test("the same pad undoes itself", () => {
    const pad = countingPads()(5);
    expect(text(applyPad(applyPad(bytes("HELLO"), pad), pad))).toBe("HELLO");
  });

  test("a longer pad is allowed and its extra bytes are not used", () => {
    expect(applyPad(Uint8Array.of(1), Uint8Array.of(2, 3))).toEqual(
      Uint8Array.of(3),
    );
  });

  test("a pad shorter than the message is refused, never repeated", () => {
    expect(() => applyPad(bytes("HELLO"), Uint8Array.of(1, 2))).toThrow(
      RangeError,
    );
  });

  test("some pad turns a ciphertext into any message of the same length", () => {
    const ciphertext = applyPad(bytes("ATTACK"), countingPads()(6));
    const pad = applyPad(ciphertext, bytes("DEFEND"));
    expect(text(applyPad(ciphertext, pad))).toBe("DEFEND");
  });
});

describe("the page's input", () => {
  test("the example checks, and its pad is as long as its message", () => {
    const check = valid(exampleInput());
    expect(text(check.message)).toBe(OTP_EXAMPLE.message);
    expect(check.pad).toHaveLength(check.message.length);
    expect(exampleInput().padSource).toBe("example");
  });

  test("changing the message makes a new pad of the new length", () => {
    const random = countingPads();
    const first = editMessage(exampleInput(), "HELLO", random);
    const second = editMessage(first, "HELLP", random);
    expect(first.padSource).toBe("random");
    expect(valid(first).pad).toHaveLength(5);
    expect(valid(second).pad).toHaveLength(5);
    expect(valid(second).pad).not.toEqual(valid(first).pad);
  });

  test("a typed pad stays when the message changes, and a short one is refused", () => {
    const random = countingPads();
    const typed = editPad(editMessage(exampleInput(), "HI", random), "0102");
    expect(typed.padSource).toBe("typed");
    expect(valid(typed).pad).toEqual(Uint8Array.of(1, 2));
    const longer = editMessage(typed, "HIT", random);
    expect(longer.pad.text).toBe("0102");
    expect(checkInput(longer)).toEqual({
      ok: false,
      message: null,
      pad: "The pad has 2 bytes and the message has 3. The pad must be at least as long as the message. Add 1 byte.",
    });
  });

  test("a message over the limit is refused and named", () => {
    const long = editMessage(
      exampleInput(),
      "A".repeat(PAD_BYTE_LIMIT + 1),
      countingPads(),
    );
    const check = checkInput(long);
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.message).toBe(
        "This is 257 bytes. The limit is 256. Remove 1 byte.",
      );
      expect(check.pad).toBeNull();
    }
  });

  test("characters outside ASCII count as their UTF-8 bytes", () => {
    const input = editMessage(exampleInput(), "é€", countingPads());
    expect(valid(input).pad).toHaveLength(5);
  });

  test("an empty message is allowed and has an empty output", () => {
    expect(
      valid(editMessage(exampleInput(), "", countingPads())).output,
    ).toHaveLength(0);
  });

  test("a new pad moves to hex when the pad field was in text", () => {
    const input = exampleInput();
    const next = newPad(
      { ...input, pad: { text: "abc", format: "text" } },
      () => Uint8Array.from({ length: 27 }, () => 0xff),
    );
    expect(next.pad).toEqual({
      text: Array(27).fill("ff").join(" "),
      format: "hex",
    });
  });

  test("switching to Decrypt puts the ciphertext in the field and keeps the pad", () => {
    const before = exampleInput();
    const decrypting = switchMode(before, "decrypt");
    expect(decrypting.pad).toEqual(before.pad);
    expect(decrypting.message.format).toBe("hex");
    expect(text(valid(decrypting).output)).toBe(OTP_EXAMPLE.message);
    const back = switchMode(decrypting, "encrypt");
    expect(back.message).toEqual({ text: OTP_EXAMPLE.message, format: "text" });
  });

  test("editing the ciphertext in Decrypt never replaces the pad", () => {
    const decrypting = switchMode(exampleInput(), "decrypt");
    const edited = editMessage(decrypting, "00ff", countingPads());
    expect(edited.pad).toEqual(decrypting.pad);
    expect(edited.padSource).toBe("example");
  });
});

describe("the steps", () => {
  const lineIds = new Set(OTP_LISTING_LINES.map((line) => line.id));

  test.each(["encrypt", "decrypt"] as const)(
    "%s is well formed and ends with the cipher's own output",
    (mode) => {
      const input = switchMode(exampleInput(), mode);
      const { message, pad, output } = valid(input);
      const trace = buildOtpTrace({ mode, message, pad });
      expect(traceViolations(trace, lineIds)).toEqual([]);
      expect(trace.length).toBe(message.length + 1);
      const out = trace
        .at(trace.length - 1)
        .panes.find((pane) => pane.id === "out");
      expect(out?.kind === "tape" ? out.cells : null).toEqual([...output]);
      expect(otpLines(mode).map((line) => line.id)).toEqual([...lineIds]);
    },
  );

  test("a step names the byte, the pad byte and the result", () => {
    const trace = buildOtpTrace({
      mode: "encrypt",
      message: bytes("P1"),
      pad: Uint8Array.of(0x3a, 0x01),
    });
    expect(trace.at(1).id).toBe("enc/b1");
    expect(trace.at(1).note).toBe(
      "Byte 1 of the message is 50 (P). XOR with pad byte 3a gives 6a.",
    );
    expect(trace.at(1).links[0]?.from).toEqual([
      { pane: "in", cell: 0 },
      { pane: "pad", cell: 0 },
    ]);
  });
});

describe("the share link", () => {
  const roundTrip = (input: OtpInput, stepId = "enc/b2") => {
    const built = encodeShare(
      buildOtpPayload({ input, stepId, sectionId: "how-it-breaks" }),
    );
    if (!built.ok) throw new Error(built.reason);
    const decoded = decodeShare(built.fragment);
    if (!decoded.ok) throw new Error(decoded.reason);
    return applyOtpPayload(decoded.payload);
  };

  test("restores the message, pad, mode, step and section, and says the pad came from a link", () => {
    const input = exampleInput();
    const back = roundTrip(input);
    if (!back.ok) throw new Error(back.reason);
    expect(back.state.input.message).toEqual(input.message);
    expect(valid(back.state.input).pad).toEqual(valid(input).pad);
    expect(back.state.input.padSource).toBe("link");
    expect(back.state.stepId).toBe("enc/b2");
    expect(back.state.sectionId).toBe("how-it-breaks");
  });

  test("the longest message fits in a link, in every format", () => {
    const random = countingPads();
    const message = random(PAD_BYTE_LIMIT);
    for (const format of ["hex", "binary", "base64"] as const) {
      const shown = {
        hex: Array.from(message, (b) => b.toString(16).padStart(2, "0")).join(
          "",
        ),
        binary: Array.from(message, (b) => b.toString(2).padStart(8, "0")).join(
          " ",
        ),
        base64: Buffer.from(message).toString("base64"),
      }[format];
      const input = editMessage(
        { ...exampleInput(), message: { text: "", format } },
        shown,
        random,
      );
      const back = roundTrip(input);
      if (!back.ok) throw new Error(back.reason);
      expect(valid(back.state.input).message).toEqual(message);
    }
  });

  test("refuses another cipher's link, and one whose pad is too short", () => {
    const payload = buildOtpPayload({
      input: exampleInput(),
      stepId: "enc/start",
      sectionId: null,
    });
    expect(applyOtpPayload({ ...payload, a: "aes" })).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
    expect(applyOtpPayload({ ...payload, k: "00" })).toEqual({
      ok: false,
      reason: "cannot-read",
    });
  });
});

describe("the example data", () => {
  test("the second reading in the perfect secrecy part is as long as the message", () => {
    expect(OTP_EXAMPLE.otherReading).toHaveLength(OTP_EXAMPLE.message.length);
    expect(OTP_EXAMPLE.otherReading).not.toBe(OTP_EXAMPLE.message);
  });

  test.each(HIDDEN_PAIRS.map((pair, i) => [i, pair] as const))(
    "hidden pair %i can be started with its crib, and the ranking lists the true place",
    (_i, pair) => {
      expect(bytes(pair.first)).toHaveLength(bytes(pair.second).length);
      const xor = xorOverlap(bytes(pair.first), bytes(pair.second));
      const places = [pair.first, pair.second].flatMap((message) => {
        const at = message.indexOf(pair.crib);
        return at === -1 ? [] : [at];
      });
      expect(places.length).toBeGreaterThan(0);
      const top = rankPositions(xor, bytes(pair.crib))
        .ranked.slice(0, 5)
        .map(({ position }) => position);
      expect(places.some((place) => top.includes(place))).toBe(true);
    },
  );

  test("the flipping goal is one bit away from the message", () => {
    const from = bytes(FLIP_DEMO.message);
    const reached = from.some((_, i) =>
      [0, 1, 2, 3, 4, 5, 6, 7].some(
        (bit) => text(flipBit(from, i, bit)) === FLIP_DEMO.goal,
      ),
    );
    expect(reached).toBe(true);
  });
});
