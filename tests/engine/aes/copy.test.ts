import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FINITE_FIELD_NOTE,
  OVERVIEW,
  PICTURE,
  ROUND_STRUCTURE_NOTE,
  baseOperationId,
  explanationFor,
  hexByte,
  hexBytes,
  mixColumnLine,
  operationNameFor,
  sboxExample,
} from "../../../app/algorithms/aes/copy";
import {
  mixMatrix,
  workedFieldProduct,
  workedFormulaFor,
} from "../../../app/algorithms/aes/formula";
import { subByte } from "../../../app/engine/aes";

const COPY_FILES = [
  new URL("../../../app/algorithms/aes/copy.ts", import.meta.url),
  new URL("../../../app/algorithms/aes/formula.ts", import.meta.url),
];

describe("operation names", () => {
  it("names the inverse last round and the final AddRoundKey", () => {
    expect(operationNameFor("decrypt", "inv-shift-last")).toBe("InvShiftRows");
    expect(operationNameFor("decrypt", "inv-sub-last")).toBe("InvSubBytes");
    expect(operationNameFor("decrypt", "ark-last")).toBe("AddRoundKey");
    expect(operationNameFor("encrypt", "ark-last")).toBe("AddRoundKey");
    expect(operationNameFor("encrypt", "sub-last")).toBe("SubBytes");
  });

  it("names the start step and the mid-round operations in both directions", () => {
    expect(operationNameFor("encrypt", "load")).toBe("Start");
    expect(operationNameFor("decrypt", "load")).toBe("Start");
    expect(operationNameFor("encrypt", "mix")).toBe("MixColumns");
    expect(operationNameFor("decrypt", "inv-mix")).toBe("InvMixColumns");
    expect(operationNameFor("encrypt", "ark0")).toBe("AddRoundKey");
  });

  it("strips the unit suffix of a byte or column step", () => {
    expect(baseOperationId("sub/b3")).toBe("sub");
    expect(baseOperationId("mix/c2")).toBe("mix");
    expect(baseOperationId("inv-sub-last/b0")).toBe("inv-sub");
    expect(operationNameFor("encrypt", "shift/b13")).toBe("ShiftRows");
  });

  it("returns an id with no name unchanged", () => {
    expect(operationNameFor("encrypt", "out")).toBe("out");
  });
});

describe("explanations per direction", () => {
  it("start sentence", () => {
    const start = explanationFor("encrypt", "load", 0, 10);
    expect(start?.happens).toBe(
      "The 16 input bytes are loaded into the state, one column at a time.",
    );
  });

  it("start purpose sentence", () => {
    const start = explanationFor("encrypt", "load", 0, 10);
    expect(start?.purpose).toBe(
      "The state at step 0 is the input, so each later value can be checked against it.",
    );
  });

  it("says cipher key for the encrypt first AddRoundKey and names round key 0", () => {
    const ark0 = explanationFor("encrypt", "ark0", 0, 10);
    expect(ark0?.happens).toContain("cipher key");
    expect(ark0?.roundKeyZero).toBe(
      "Round key 0 is the first four words of the cipher key, copied without change.",
    );
  });

  it("does not call decrypt's first AddRoundKey the cipher key, because it XORs round key Nr", () => {
    const ark0 = explanationFor("decrypt", "ark0", 10, 10);
    expect(ark0?.happens).toBe(
      "Each state byte is XORed with round key 10, the same key used for that round in encryption.",
    );
    expect(ark0?.happens).not.toContain("cipher key");
    expect(ark0?.roundKeyZero).toBeNull();
  });

  it("uses round key 0 and the round 0 pair for decrypt's last AddRoundKey", () => {
    const last = explanationFor("decrypt", "ark-last", 0, 10);
    expect(last?.happens).toBe(
      "Each state byte is XORed with round key 0, the same key used for that round in encryption.",
    );
    expect(last?.roundKeyZero).toContain("first four words of the cipher key");
    expect(last?.round?.happens).toBe(
      "Round 0 has InvShiftRows, InvSubBytes and AddRoundKey. It has no InvMixColumns.",
    );
  });

  it("gives the last encrypt round pair with its round number, not round 0", () => {
    const last = explanationFor("encrypt", "ark-last", 10, 10);
    expect(last?.happens).toBe(
      "Each state byte is XORed with the matching byte of round key 10.",
    );
    expect(last?.purpose).toContain("open words 40 to 43");
    expect(last?.round?.happens).toBe(
      "Round 10 has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns.",
    );
  });

  it("gives the round r AddRoundKey its key schedule words", () => {
    const ark = explanationFor("encrypt", "ark", 3, 10);
    expect(ark?.happens).toBe(
      "Each state byte is XORed with the matching byte of round key 3.",
    );
    expect(ark?.purpose).toContain(
      "Round key 3 is in the key schedule: open words 12 to 15.",
    );
  });

  it("returns null for an id with no explanation", () => {
    expect(explanationFor("encrypt", "out", 0, 10)).toBeNull();
  });
});

describe("worked formulas", () => {
  it("workedFormulaFor returns the SubBytes formula", () => {
    const formula = workedFormulaFor(
      "sub",
      { input: 0x19, key: null, output: 0xd4 },
      "encrypt",
    );
    expect(formula?.general).toBe("b' = S(b)");
    expect(formula?.worked).toContain("\\mathtt{d4}");
    expect(formula?.worked).toContain("\\mathtt{19}");
  });

  it("gives no worked line when the output disagrees with the engine", () => {
    const formula = workedFormulaFor(
      "sub",
      { input: 0x19, key: null, output: 0x00 },
      "encrypt",
    );
    expect(formula?.general).toBe("b' = S(b)");
    expect(formula?.worked).toBeNull();
  });

  it("builds the AddRoundKey line as XOR with the round key", () => {
    const formula = workedFormulaFor(
      "ark",
      { input: 0x32, key: 0x2b, output: 0x19 },
      "encrypt",
    );
    expect(formula?.general).toBe("s' = s \\oplus k");
    expect(formula?.worked).toContain("\\mathtt{32}");
    expect(formula?.worked).toContain("\\mathtt{2b}");
    expect(formula?.worked).toContain("\\mathtt{19}");
  });

  it("gives no worked line for AddRoundKey without a key byte", () => {
    const formula = workedFormulaFor(
      "ark",
      { input: 0x32, key: null, output: 0x19 },
      "encrypt",
    );
    expect(formula?.worked).toBeNull();
  });

  it("gives the ShiftRows general formula in each direction, and no worked line", () => {
    const forward = workedFormulaFor(
      "shift",
      { input: 0, key: null, output: 0 },
      "encrypt",
    );
    const inverse = workedFormulaFor(
      "inv-shift",
      { input: 0, key: null, output: 0 },
      "decrypt",
    );
    expect(forward?.general).toBe("s'_{r,c} = s_{r,(c+r) \\bmod 4}");
    expect(inverse?.general).toBe("s'_{r,c} = s_{r,(c-r) \\bmod 4}");
    expect(forward?.worked).toBeNull();
  });

  it("builds the MixColumns worked line from the column, using the engine's matrix", () => {
    const column = [0xd4, 0xbf, 0x5d, 0x30];
    const formula = workedFormulaFor(
      "mix",
      { input: 0xd4, key: null, output: 0x04, column },
      "encrypt",
    );
    expect(formula?.general).toBe("s' = M \\cdot s");
    expect(formula?.worked).toBe(
      "s'_{0} = \\mathtt{02}\\cdot\\mathtt{d4} \\oplus \\mathtt{03}\\cdot\\mathtt{bf} \\oplus \\mathtt{5d} \\oplus \\mathtt{30} = \\mathtt{04}",
    );
  });

  it("gives no MixColumns worked line when the output disagrees", () => {
    const formula = workedFormulaFor(
      "mix",
      {
        input: 0xd4,
        key: null,
        output: 0x05,
        column: [0xd4, 0xbf, 0x5d, 0x30],
      },
      "encrypt",
    );
    expect(formula?.worked).toBeNull();
  });

  it("gives no formula for the start step or for a direction mismatch", () => {
    expect(
      workedFormulaFor("load", { input: 0, key: null, output: 0 }, "encrypt"),
    ).toBeNull();
    expect(
      workedFormulaFor("sub", { input: 0, key: null, output: 0 }, "decrypt"),
    ).toBeNull();
  });
});

describe("matrices and the field example come from the engine", () => {
  it("reads the MixColumns and InvMixColumns matrices", () => {
    expect(mixMatrix(false)[0]).toEqual([0x02, 0x03, 0x01, 0x01]);
    expect(mixMatrix(false)[3]).toEqual([0x03, 0x01, 0x01, 0x02]);
    expect(mixMatrix(true)[0]).toEqual([0x0e, 0x0b, 0x0d, 0x09]);
  });

  it("computes 02 times 87 as 15 for the finite field note", () => {
    expect(workedFieldProduct()).toEqual({
      left: 0x02,
      right: 0x87,
      product: 0x15,
    });
  });

  it("checks the S-box value that the example sentence uses", () => {
    expect(subByte(0x19)).toBe(0xd4);
    expect(sboxExample(0, 0x19, 0xd4, false)).toBe(
      "Example: byte 0, input 0x19. 0x19 is row 1, column 9. The result is d4.",
    );
    expect(sboxExample(0, 0x19, 0xd4, true)).toContain(
      "In decrypt: inverse S-box.",
    );
  });
});

describe("byte formatting and labels", () => {
  it("prints one byte as two lower-case digits and rejects other values", () => {
    expect(hexByte(0)).toBe("00");
    expect(hexByte(0x0a)).toBe("0a");
    expect(() => hexByte(256)).toThrow(RangeError);
    expect(() => hexByte(-1)).toThrow(RangeError);
  });

  it("joins bytes with spaces and builds the MixColumns line", () => {
    expect(hexBytes([0xd4, 0xbf, 0x5d, 0x30])).toBe("d4 bf 5d 30");
    expect(
      mixColumnLine(0, [0xd4, 0xbf, 0x5d, 0x30], [0x04, 0x66, 0x81, 0xe5]),
    ).toBe("Column 0 before: d4 bf 5d 30. After: 04 66 81 e5.");
  });

  it("has the picture and note labels from the copy contract", () => {
    expect(PICTURE.start).toBe(
      "Byte 0 is row 0, column 0. Bytes run down the columns.",
    );
    expect(FINITE_FIELD_NOTE.title).toBe("Finite field arithmetic");
    expect(ROUND_STRUCTURE_NOTE.title).toBe("Round structure");
    expect(ROUND_STRUCTURE_NOTE.body(10)).toContain(
      "Rounds 1 to 9 have four operations",
    );
    expect(OVERVIEW.facts[2]?.value).toBe("10, 12 or 14");
  });
});

describe("copy has no em dash and no en dash", () => {
  for (const file of COPY_FILES) {
    it(`${file.pathname.split("/").pop()} contains neither dash`, () => {
      const text = readFileSync(file, "utf8");
      expect(text).not.toMatch(/[\u2013\u2014]/);
    });
  }
});

describe("the AES stylesheet", () => {
  const css = readFileSync(
    new URL("../../../app/algorithms/aes/ui/aes.css", import.meta.url),
    "utf8",
  );

  it("uses tokens only, with no raw hex colour", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("has no rule for the root element or the body", () => {
    expect(css).not.toMatch(/(^|[\s,{}])(html|body|:root)\s*[{,]/m);
  });
});
