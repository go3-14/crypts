import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FINITE_FIELD_NOTE,
  PICTURE,
  ROUND_STRUCTURE_NOTE,
  baseOperationId,
  explanationFor,
  hexByte,
  hexBytes,
  missingOperationLabel,
  mixColumnLine,
  operationNameFor,
  OVERVIEW_SUMMARY,
  sboxExample,
} from "../../../app/algorithms/aes/copy";
import { AES_MANIFEST } from "../../../app/algorithms/aes/manifest";
import {
  mixMatrix,
  mixRowTerms,
  workedFieldProduct,
  workedFormulaFor,
} from "../../../app/algorithms/aes/formula";
import {
  invMixColumn,
  invSubByte,
  mixColumn,
  subByte,
} from "../../../app/engine/aes";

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

  it("says round key 0 for the encrypt first AddRoundKey and links round key 0 to the cipher key", () => {
    const ark0 = explanationFor("encrypt", "ark0", 0, 10);
    expect(ark0?.happens).toBe(
      "Each state byte is XORed with the matching byte of round key 0.",
    );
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
    // The rounds text the page shows is the manifest's Rounds note (the page lists AES_MANIFEST.notes).
    const rounds = AES_MANIFEST.notes.find((note) => note.title === "Rounds");
    expect(rounds?.body).toContain("10, 12 or 14 rounds");
  });
});

describe("the Overview summary claims the standard check only for the worked example", () => {
  const CLAIM =
    "For the FIPS 197 Appendix B example, every round value can be checked against the standard.";
  const UI_SPEC = readFileSync(
    new URL(
      "../../../.planning/phases/02-aes-and-trace-format-freeze/02-UI-SPEC.md",
      import.meta.url,
    ),
    "utf8",
  );

  it("has one summary constant, and the page's Overview shows it through the manifest", () => {
    // The page prints AES_MANIFEST.summary (app/algorithms/aes/page.tsx), so this is the text it shows.
    expect(AES_MANIFEST.summary).toEqual([OVERVIEW_SUMMARY]);
  });

  it("ends with the worked-example claim, and no longer claims that every value of a learner's input can be checked", () => {
    expect(OVERVIEW_SUMMARY).toContain(
      "This page shows one block, round by round. " + CLAIM,
    );
    expect(OVERVIEW_SUMMARY).not.toContain("so every value can be checked");
    expect(OVERVIEW_SUMMARY).not.toMatch(
      /every value can be checked against FIPS 197/,
    );
  });

  it("matches the Overview summary row of the UI spec", () => {
    expect(UI_SPEC).toContain(`| Overview summary | ${OVERVIEW_SUMMARY} |`);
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

describe("orchestrator copy decisions", () => {
  it("InvSubBytes purpose says the inverse table undoes SubBytes", () => {
    const inv = explanationFor("decrypt", "inv-sub", 5, 10);
    expect(inv?.purpose).toBe(
      "This undoes SubBytes: the inverse table maps each S-box output back to its input.",
    );
  });

  it("the last encrypt round says why MixColumns is left out", () => {
    const last = explanationFor("encrypt", "ark-last", 10, 10);
    expect(last?.round?.purpose).toBe(
      "MixColumns is left out because it would add no security here: anyone could undo it without the key. Leaving it out also makes decryption line up with encryption.",
    );
  });

  it("decrypt round 0 ends with round key 0, not the cipher key", () => {
    const last = explanationFor("decrypt", "ark-last", 0, 10);
    expect(last?.round?.purpose).toBe(
      "This mirrors the last encryption round, which has no MixColumns, and it ends with round key 0.",
    );
    expect(last?.round?.purpose).not.toContain("cipher key");
  });

  it("the encrypt round 0 AddRoundKey sentence names round key 0 for every key size", () => {
    for (const nr of [10, 12, 14]) {
      const ark0 = explanationFor("encrypt", "ark0", 0, nr);
      expect(ark0?.happens).toContain("round key 0.");
    }
  });

  it("names the missing MixColumns in the round that lacks it", () => {
    expect(missingOperationLabel("encrypt", 10)).toBe(
      "No MixColumns in round 10",
    );
    expect(missingOperationLabel("encrypt", 12)).toBe(
      "No MixColumns in round 12",
    );
    expect(missingOperationLabel("decrypt", 0)).toBe(
      "No InvMixColumns in round 0",
    );
  });
});

describe("MixColumns terms come from the engine", () => {
  const column = [0xd4, 0xbf, 0x5d, 0x30];

  it("row 0 is 02 times d4, 03 times bf, 01 times 5d, 01 times 30, with products b3, da, 5d, 30", () => {
    const { terms, result } = mixRowTerms(false, column, 0);
    expect(terms.map((t) => t.coefficient)).toEqual([0x02, 0x03, 0x01, 0x01]);
    expect(terms.map((t) => t.byte)).toEqual(column);
    expect(terms.map((t) => t.product)).toEqual([0xb3, 0xda, 0x5d, 0x30]);
    expect(result).toBe(0x04);
  });

  it("every output row matches mixColumn, and the four products XOR to it", () => {
    const out = mixColumn(new Uint8Array(column));
    for (let row = 0; row < 4; row += 1) {
      const { terms, result } = mixRowTerms(false, column, row);
      expect(result).toBe(out[row]);
      expect(terms.reduce((acc, t) => acc ^ t.product, 0)).toBe(out[row]);
    }
  });

  it("the inverse matches invMixColumn for every row", () => {
    const inputColumn = [0x04, 0x66, 0x81, 0xe5];
    const out = invMixColumn(new Uint8Array(inputColumn));
    for (let row = 0; row < 4; row += 1) {
      expect(mixRowTerms(true, inputColumn, row).result).toBe(out[row]);
    }
  });

  it("the S-box lookup of 19 is d4, read from the engine", () => {
    expect(subByte(0x19)).toBe(0xd4);
    expect(invSubByte(0xd4)).toBe(0x19);
  });
});
