import { describe, expect, it } from "vitest";
import { tapeCellText, wordText } from "../../app/trace/cellText";

// The text of a value in each format (FORMAT.md, `format`). The expected strings are written out here,
// not computed the way the code computes them.
describe("tapeCellText: a tape cell in its format", () => {
  it("shows a string as it is, in every format (the Vigenere letters are format char)", () => {
    expect(tapeCellText("R", "char")).toBe("R");
    expect(tapeCellText("R", "hex")).toBe("R");
    expect(tapeCellText("", "bin")).toBe("");
  });

  it("shows a byte in hex as two lowercase digits, and a larger value with more digits", () => {
    expect(tapeCellText(0xb2, "hex")).toBe("b2");
    expect(tapeCellText(5, "hex")).toBe("05");
    expect(tapeCellText(0, "hex")).toBe("00");
    expect(tapeCellText(0x1ff, "hex")).toBe("1ff");
  });

  it("shows a value in decimal for dec, and as its decimal text for char", () => {
    expect(tapeCellText(178, "dec")).toBe("178");
    expect(tapeCellText(7, "char")).toBe("7");
  });

  it("shows a byte in binary as eight digits, and a bigint as its digits", () => {
    expect(tapeCellText(5, "bin")).toBe("00000101");
    expect(tapeCellText(255, "bin")).toBe("11111111");
    expect(tapeCellText(5n, "hex")).toBe("05");
  });
});

describe("wordText: a 32-bit word in its format", () => {
  it("shows hex as eight lowercase digits, as the key schedule always has", () => {
    expect(wordText(0xa0fafe17, "hex")).toBe("a0fafe17");
    expect(wordText(0x2a, "hex")).toBe("0000002a");
  });

  it("shows dec as decimal and bin as 32 binary digits", () => {
    expect(wordText(42, "dec")).toBe("42");
    expect(wordText(5, "bin")).toBe("00000000000000000000000000000101");
  });

  it("shows char as the four bytes, most significant first, a dot for a byte that is not printable", () => {
    // 0x41 'A', 0x42 'B', 0x00 not printable, 0x7f not printable.
    expect(wordText(0x4142007f, "char")).toBe("AB\u00b7\u00b7");
    expect(wordText(0x48695f21, "char")).toBe("Hi_!");
  });

  it("throws for a value outside the unsigned 32-bit range, in every format", () => {
    expect(() => wordText(-1, "hex")).toThrow(RangeError);
    expect(() => wordText(0x100000000, "dec")).toThrow(RangeError);
  });
});
