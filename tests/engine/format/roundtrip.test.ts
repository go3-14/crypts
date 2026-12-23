import fc from "fast-check";
import { TextDecoder, TextEncoder } from "node:util";
import { describe, expect, it } from "vitest";
import {
  BLOCK_BYTES,
  fitBlock,
  formatBytes,
  parseBytes,
  type ParseResult,
} from "../../../app/engine/format";

// The FIPS 197 Appendix B block, as the Base64 example shows it.
const FIPS_BLOCK = [
  0x32, 0x43, 0xf6, 0xa8, 0x88, 0x5a, 0x30, 0x8d, 0x31, 0x31, 0x98, 0xa2, 0xe0,
  0x37, 0x07, 0x34,
];
const FIPS_BASE64 = "MkP2qIhaMI0xMZii4DcHNA==";

// Platform decoder for comparison. Strict mode rejects invalid UTF-8. The
// BOM is kept (ignoreBOM true), because the engine keeps it too.
const fatalDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function platformDecode(bytes: Uint8Array): string | null {
  try {
    return fatalDecoder.decode(bytes);
  } catch {
    return null;
  }
}

// Returns the bytes of a successful parse, and fails the test otherwise.
function bytesOf(result: ParseResult): number[] {
  if (!result.ok) {
    throw new Error(`expected a successful parse, got ${result.reason}`);
  }
  return Array.from(result.bytes);
}

const bytesArb = fc.uint8Array({ minLength: 0, maxLength: BLOCK_BYTES });

// Code points from every UTF-8 width band, with the surrogate range left out,
// so each generated string is valid Unicode text.
const codePointArb = fc.oneof(
  fc.integer({ min: 0x0000, max: 0x007f }),
  fc.integer({ min: 0x0080, max: 0x07ff }),
  fc.integer({ min: 0x0800, max: 0xd7ff }),
  fc.integer({ min: 0xe000, max: 0xffff }),
  fc.integer({ min: 0x10000, max: 0x10ffff }),
);
const unicodeTextArb = fc
  .array(codePointArb, { maxLength: 24 })
  .map((cps) => String.fromCodePoint(...cps));

describe("round trips", () => {
  it("text: parse then format returns the same string, and the bytes match the platform UTF-8 encoder", () => {
    fc.assert(
      fc.property(unicodeTextArb, (text) => {
        const parsed = parseBytes(text, "text");
        if (!parsed.ok) return false;
        const platform = Array.from(new TextEncoder().encode(text));
        const formatted = formatBytes(parsed.bytes, "text");
        return (
          Array.from(parsed.bytes).join(",") === platform.join(",") &&
          formatted.ok === true &&
          formatted.text === text
        );
      }),
    );
  });

  it.each(["hex", "binary", "base64"] as const)(
    "%s: format then parse returns the same bytes for 0 to 16 bytes",
    (format) => {
      fc.assert(
        fc.property(bytesArb, (bytes) => {
          const formatted = formatBytes(bytes, format);
          if (!formatted.ok) return false;
          const parsed = parseBytes(formatted.text, format);
          return (
            parsed.ok &&
            Array.from(parsed.bytes).join(",") === Array.from(bytes).join(",")
          );
        }),
      );
    },
  );

  it("text: when formatBytes succeeds, parseBytes returns the same bytes for any input", () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 0, maxLength: 64 }), (bytes) => {
        const formatted = formatBytes(bytes, "text");
        if (!formatted.ok) return true;
        const parsed = parseBytes(formatted.text, "text");
        return (
          parsed.ok &&
          Array.from(parsed.bytes).join(",") === Array.from(bytes).join(",")
        );
      }),
    );
  });

  it("text: formatBytes agrees with the platform strict decoder for any bytes", () => {
    fc.assert(
      fc.property(fc.uint8Array({ minLength: 0, maxLength: 64 }), (bytes) => {
        const expected = platformDecode(bytes);
        const got = formatBytes(bytes, "text");
        if (expected === null) {
          return got.ok === false && got.reason === "not-utf8";
        }
        return got.ok === true && got.text === expected;
      }),
    );
  });

  it("text: formatBytes agrees with the platform decoder when one byte of valid UTF-8 is changed", () => {
    fc.assert(
      fc.property(
        unicodeTextArb,
        fc.nat(),
        fc.integer({ min: 0, max: 255 }),
        (text, pos, value) => {
          const encoded = new TextEncoder().encode(text);
          if (encoded.length === 0) return true;
          const mutated = Uint8Array.from(encoded);
          mutated[pos % mutated.length] = value;
          const expected = platformDecode(mutated);
          const got = formatBytes(mutated, "text");
          if (expected === null) {
            return got.ok === false && got.reason === "not-utf8";
          }
          return got.ok === true && got.text === expected;
        },
      ),
    );
  });
});

describe("unit cases", () => {
  it("counts text in UTF-8 bytes, so e with acute accent is 2 bytes", () => {
    expect(bytesOf(parseBytes("é", "text"))).toEqual([0xc3, 0xa9]);
  });

  it("counts an emoji as 4 bytes in text", () => {
    expect(bytesOf(parseBytes("\u{1F600}", "text"))).toHaveLength(4);
  });

  it("rejects a 0x prefix at the position of the x", () => {
    expect(parseBytes("0x3f", "hex")).toEqual({
      ok: false,
      reason: "invalid-hex-char",
      position: 1,
      char: "x",
    });
  });

  it("reports an odd number of hex digits with the digit count", () => {
    expect(parseBytes("3f8", "hex")).toEqual({
      ok: false,
      reason: "odd-hex-digits",
      count: 3,
    });
  });

  it("accepts upper and lower case hex with optional spaces", () => {
    expect(bytesOf(parseBytes("3F 8a", "hex"))).toEqual([0x3f, 0x8a]);
  });

  it("reports a tab in hex as an invalid character at its position", () => {
    expect(parseBytes("3f\t8", "hex")).toEqual({
      ok: false,
      reason: "invalid-hex-char",
      position: 2,
      char: "\t",
    });
  });

  it("reports an invalid binary character at its position in the input", () => {
    expect(parseBytes("0101 0102", "binary")).toEqual({
      ok: false,
      reason: "invalid-binary-char",
      position: 8,
      char: "2",
    });
  });

  it("reports a binary digit count that is not a multiple of 8", () => {
    expect(parseBytes("0101", "binary")).toEqual({
      ok: false,
      reason: "binary-length",
      count: 4,
    });
  });

  it("parses the FIPS 197 Appendix B block from Base64", () => {
    expect(bytesOf(parseBytes(FIPS_BASE64, "base64"))).toEqual(FIPS_BLOCK);
  });

  it("reports a Base64 character outside the standard alphabet", () => {
    expect(parseBytes("abc-", "base64")).toEqual({
      ok: false,
      reason: "invalid-base64-char",
      position: 3,
      char: "-",
    });
  });

  it("rejects the URL-safe underscore in Base64", () => {
    expect(parseBytes("ab_c", "base64")).toEqual({
      ok: false,
      reason: "invalid-base64-char",
      position: 2,
      char: "_",
    });
  });

  it("reports an equals sign that is not trailing padding at the first padding position", () => {
    expect(parseBytes("ab=c", "base64")).toEqual({
      ok: false,
      reason: "invalid-base64-char",
      position: 2,
      char: "=",
    });
  });

  it("rejects unpadded Base64 whose length is not a multiple of 4", () => {
    expect(parseBytes("MkP2qIhaMI0xMZii4DcHNA", "base64")).toEqual({
      ok: false,
      reason: "base64-undecodable",
    });
  });

  it("rejects Base64 with more than two padding signs", () => {
    expect(parseBytes("====", "base64")).toEqual({
      ok: false,
      reason: "base64-undecodable",
    });
  });

  it("rejects Base64 whose unused bits are not zero, so each byte string has one spelling", () => {
    expect(parseBytes("AB==", "base64")).toEqual({
      ok: false,
      reason: "base64-undecodable",
    });
  });

  it("accepts empty input in every format as zero bytes", () => {
    for (const format of ["text", "hex", "binary", "base64"] as const) {
      expect(bytesOf(parseBytes("", format))).toEqual([]);
    }
  });

  it("reports a binary input with a space-separated short byte as a length error", () => {
    expect(parseBytes("0 1", "binary")).toEqual({
      ok: false,
      reason: "binary-length",
      count: 2,
    });
  });

  it("gives the same bytes for hex and binary spellings of one value", () => {
    expect(bytesOf(parseBytes("32 43", "hex"))).toEqual(
      bytesOf(parseBytes("00110010 01000011", "binary")),
    );
  });

  it("formats hex as lowercase, two digits per byte, one space between bytes", () => {
    expect(formatBytes(Uint8Array.from(FIPS_BLOCK.slice(0, 4)), "hex")).toEqual(
      { ok: true, text: "32 43 f6 a8" },
    );
  });

  it("formats binary as eight digits per byte, one space between bytes", () => {
    expect(formatBytes(Uint8Array.from([0x32, 0x43]), "binary")).toEqual({
      ok: true,
      text: "00110010 01000011",
    });
  });

  it("formats Base64 as standard alphabet with padding", () => {
    expect(formatBytes(Uint8Array.from(FIPS_BLOCK), "base64")).toEqual({
      ok: true,
      text: FIPS_BASE64,
    });
  });

  it("formats empty bytes as empty text in every format", () => {
    for (const format of ["hex", "binary", "base64"] as const) {
      expect(formatBytes(new Uint8Array(0), format)).toEqual({
        ok: true,
        text: "",
      });
    }
  });

  it("returns not-utf8 for a continuation byte with no lead byte", () => {
    expect(formatBytes(Uint8Array.from([0x80]), "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
  });

  it("returns not-utf8 for an invalid two-byte sequence", () => {
    expect(formatBytes(Uint8Array.from([0xc3, 0x28]), "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
  });

  it("returns not-utf8 for an overlong encoding", () => {
    expect(formatBytes(Uint8Array.from([0xc0, 0xaf]), "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
  });

  it("returns not-utf8 for an encoded surrogate", () => {
    expect(formatBytes(Uint8Array.from([0xed, 0xa0, 0x80]), "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
  });

  it("returns not-utf8 for a code point above U+10FFFF", () => {
    expect(
      formatBytes(Uint8Array.from([0xf4, 0x90, 0x80, 0x80]), "text"),
    ).toEqual({ ok: false, reason: "not-utf8" });
  });

  it("returns not-utf8 for a truncated sequence", () => {
    expect(formatBytes(Uint8Array.from([0xe2, 0x82]), "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
  });

  it("returns not-utf8 and keeps the bytes when text cannot show them", () => {
    const bytes = Uint8Array.from([0xff, 0x41]);
    expect(formatBytes(bytes, "text")).toEqual({
      ok: false,
      reason: "not-utf8",
    });
    expect(Array.from(bytes)).toEqual([0xff, 0x41]);
  });

  it("rejects a lone surrogate in text, at its position, without a replacement character", () => {
    expect(parseBytes("a\uD800", "text")).toEqual({
      ok: false,
      reason: "not-utf8",
      position: 1,
      char: "\uD800",
    });
  });

  it("returns the block with zero filler for empty input", () => {
    expect(fitBlock(new Uint8Array(0))).toEqual({
      ok: true,
      block: new Uint8Array(BLOCK_BYTES),
      filler: 16,
    });
  });

  it("returns a full block with no filler for 16 bytes", () => {
    const input = Uint8Array.from(FIPS_BLOCK);
    expect(fitBlock(input)).toEqual({
      ok: true,
      block: input,
      filler: 0,
    });
  });

  it("pads a short block with zero bytes at the end and reports the filler count", () => {
    const result = fitBlock(Uint8Array.from([1, 2, 3, 4, 5]));
    expect(result).toEqual({
      ok: true,
      block: Uint8Array.from([1, 2, 3, 4, 5, ...new Array<number>(11).fill(0)]),
      filler: 11,
    });
  });

  it("rejects 17 bytes with too-long and the count, without truncating", () => {
    expect(fitBlock(new Uint8Array(17))).toEqual({
      ok: false,
      reason: "too-long",
      count: 17,
    });
  });

  it("does not return the input array as the block", () => {
    const input = Uint8Array.from([9]);
    const result = fitBlock(input);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.block).not.toBe(input);
      expect(input.length).toBe(1);
    }
  });
});
