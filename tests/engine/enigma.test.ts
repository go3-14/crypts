import { describe, expect, it } from "vitest";
import {
  EnigmaSettingsError,
  REFLECTOR_B,
  ROTOR_NAMES,
  ROTOR_WIRINGS,
  enigmaDecrypt,
  enigmaEncrypt,
  enigmaPressKey,
  enigmaStepWindow,
  validateEnigmaSettings,
  type EnigmaOrder,
  type EnigmaSettings,
  type RotorName,
} from "../../app/engine/enigma";

const ORDER: EnigmaOrder = ["I", "II", "III"];

// A seeded generator, so every run tests the same settings. Math.random is not used here.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError("test index out of range");
  return item;
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = itemAt(out, i);
    const b = itemAt(out, j);
    out[i] = b;
    out[j] = a;
  }
  return out;
}

const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

function randomText(rand: () => number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += itemAt(LETTERS, Math.floor(rand() * 26));
  }
  return out;
}

// Three distinct rotors, random rings and window, and 0 to 10 plugboard pairs of distinct letters.
function randomSettings(rand: () => number): EnigmaSettings {
  const rotors = shuffled(ROTOR_NAMES, rand);
  const order: EnigmaOrder = [
    itemAt(rotors, 0),
    itemAt(rotors, 1),
    itemAt(rotors, 2),
  ];
  const pairCount = Math.floor(rand() * 11);
  const letters = shuffled(LETTERS, rand);
  const plugPairs: string[] = [];
  for (let p = 0; p < pairCount; p += 1) {
    plugPairs.push(itemAt(letters, 2 * p) + itemAt(letters, 2 * p + 1));
  }
  return {
    order,
    window: randomText(rand, 3),
    rings: randomText(rand, 3),
    plugPairs,
  };
}

function settings(overrides: Partial<EnigmaSettings> = {}): EnigmaSettings {
  return {
    order: ["I", "II", "III"],
    window: "AAA",
    rings: "AAA",
    plugPairs: [],
    ...overrides,
  };
}

function isPermutation(wiring: string): boolean {
  return /^[A-Z]{26}$/.test(wiring) && new Set(wiring).size === 26;
}

function reflect(code: number): number {
  return REFLECTOR_B.charCodeAt(code) - 65;
}

describe("enigma rotors, stepping and the core signal path", () => {
  it("encrypts AAAAA to BDZGO with rings AAA and start AAA", () => {
    expect(enigmaEncrypt("AAAAA", settings())).toBe("BDZGO");
  });

  it("encrypts AAAAA to EWTYX with rings BBB and start AAA", () => {
    expect(enigmaEncrypt("AAAAA", settings({ rings: "BBB" }))).toBe("EWTYX");
  });

  it("steps ADU to ADV, then AEW, then BFX, with the double step on the third press", () => {
    const seen: string[] = [];
    let window = "ADU";
    for (let press = 0; press < 3; press += 1) {
      window = enigmaStepWindow(window, ORDER);
      seen.push(window);
    }
    expect(seen).toEqual(["ADV", "AEW", "BFX"]);
  });

  it("decrypts the encrypted output from the same start settings", () => {
    const start = settings({ window: "KQZ", rings: "BCD" });
    const cipher = enigmaEncrypt("THEQUICKBROWNFOX", start);
    expect(enigmaDecrypt(cipher, start)).toBe("THEQUICKBROWNFOX");
  });

  it("decrypts BDZGO back to AAAAA with the start settings of the first vector", () => {
    expect(enigmaDecrypt("BDZGO", settings())).toBe("AAAAA");
  });

  it("has rotor wiring tables that are permutations of the 26 letters", () => {
    for (const name of ROTOR_NAMES) {
      expect(isPermutation(ROTOR_WIRINGS[name])).toBe(true);
    }
  });

  it("has a reflector that is an involution with no fixed point", () => {
    for (let code = 0; code < 26; code += 1) {
      expect(reflect(code)).not.toBe(code);
      expect(reflect(reflect(code))).toBe(code);
    }
  });

  it("returns one letter per press with nine signal stages and the stepped rotors", () => {
    const press = enigmaPressKey(settings(), "A");
    expect(press.output).toBe("B");
    expect(press.windowAfter).toBe("AAB");
    expect(press.stepped).toEqual([false, false, true]);
    expect(press.steps).toHaveLength(9);
    expect(press.steps.at(-1)?.letter).toBe("B");
  });
});

describe("enigma plugboard, validation and the no-self-map property", () => {
  const TEN_PAIRS = [
    "AB",
    "CD",
    "EF",
    "GH",
    "IJ",
    "KL",
    "MN",
    "OP",
    "QR",
    "ST",
  ];

  it("accepts a plugboard of 10 pairs and refuses 11 with plug-too-many", () => {
    expect(validateEnigmaSettings(settings({ plugPairs: TEN_PAIRS }))).toEqual({
      ok: true,
    });
    const eleven = validateEnigmaSettings(
      settings({ plugPairs: [...TEN_PAIRS, "UV"] }),
    );
    expect(eleven).toEqual({
      ok: false,
      reason: "plug-too-many",
      message: "Up to 10 pairs. This plugboard has 11.",
    });
  });

  it("refuses a letter that is in two pairs and names the letter", () => {
    expect(
      validateEnigmaSettings(settings({ plugPairs: ["AB", "BC"] })),
    ).toEqual({
      ok: false,
      reason: "plug-repeated",
      message: "A letter is in two pairs: B.",
    });
  });

  it("refuses a pair of one letter with itself", () => {
    expect(validateEnigmaSettings(settings({ plugPairs: ["AA"] }))).toEqual({
      ok: false,
      reason: "plug-same-letter",
      message: "Enter pairs of two different letters, such as AB CD.",
    });
  });

  it("refuses a malformed plugboard pair", () => {
    for (const pair of ["A", "ABC", "a1"]) {
      expect(validateEnigmaSettings(settings({ plugPairs: [pair] })).ok).toBe(
        false,
      );
    }
    expect(
      validateEnigmaSettings(settings({ plugPairs: ["A1"] })),
    ).toMatchObject({ ok: false, reason: "plug-malformed" });
  });

  it("refuses two positions with the same rotor", () => {
    expect(
      validateEnigmaSettings(settings({ order: ["I", "II", "I"] })),
    ).toEqual({
      ok: false,
      reason: "rotor-repeated",
      message: "Each rotor can be used once. Rotor I is used twice.",
    });
    expect(
      validateEnigmaSettings(settings({ order: ["II", "III", "III"] })),
    ).toMatchObject({
      ok: false,
      reason: "rotor-repeated",
      message: "Each rotor can be used once. Rotor III is used twice.",
    });
  });

  it("refuses a rotor name outside I to V", () => {
    const bogus = "VI" as unknown as RotorName;
    expect(
      validateEnigmaSettings(settings({ order: ["I", "II", bogus] })),
    ).toMatchObject({ ok: false, reason: "rotor-unknown" });
  });

  it("refuses a window that is not three letters", () => {
    for (const window of ["AB", "ABCD", "A1C", ""]) {
      expect(validateEnigmaSettings(settings({ window }))).toEqual({
        ok: false,
        reason: "window-length",
        message: "Enter one letter for each window position.",
      });
    }
  });

  it("refuses ring settings that are not three letters", () => {
    expect(validateEnigmaSettings(settings({ rings: "AB" }))).toMatchObject({
      ok: false,
      reason: "ring-length",
    });
  });

  it("makes the encrypt and decrypt functions throw the same refusal", () => {
    const bad = settings({ window: "AB" });
    expect(() => enigmaEncrypt("AAAAA", bad)).toThrow(EnigmaSettingsError);
    expect(() => enigmaDecrypt("AAAAA", bad)).toThrow(EnigmaSettingsError);
    try {
      enigmaEncrypt("AAAAA", bad);
    } catch (error) {
      expect(error).toBeInstanceOf(EnigmaSettingsError);
      expect((error as EnigmaSettingsError).reason).toBe("window-length");
    }
  });

  it("swaps a plugged letter at entry and exit", () => {
    const plain = enigmaEncrypt("B", settings());
    const swapped = (letter: string): string =>
      letter === "A" ? "B" : letter === "B" ? "A" : letter;
    expect(enigmaEncrypt("A", settings({ plugPairs: ["AB"] }))).toBe(
      swapped(plain),
    );
  });

  it("never encrypts a letter to itself, for 500 seeded settings and 200 letters each", () => {
    const rand = mulberry32(20261228);
    for (let s = 0; s < 500; s += 1) {
      const start = randomSettings(rand);
      expect(validateEnigmaSettings(start)).toEqual({ ok: true });
      const plain = randomText(rand, 200);
      const cipher = enigmaEncrypt(plain, start);
      for (let i = 0; i < plain.length; i += 1) {
        if (cipher.charAt(i) === plain.charAt(i)) {
          throw new Error(
            `self-map at setting ${s}, letter ${i}: ${plain.charAt(i)}`,
          );
        }
      }
    }
  });

  it("decrypts the ciphertext from the same start to the plaintext, for 500 seeded settings", () => {
    const rand = mulberry32(1930);
    for (let s = 0; s < 500; s += 1) {
      const start = randomSettings(rand);
      const plain = randomText(rand, 200);
      expect(enigmaDecrypt(enigmaEncrypt(plain, start), start)).toBe(plain);
    }
  });

  it("returns the window to AAA for the first time after 16,900 presses (26 times 25 times 26)", () => {
    let window = "AAA";
    let firstReturn = 0;
    for (let press = 1; press <= 16900; press += 1) {
      window = enigmaStepWindow(window, ORDER);
      if (window === "AAA" && firstReturn === 0) firstReturn = press;
    }
    expect(firstReturn).toBe(16900);
  });
});

// These entries copy the research check results as literal values. The AAAAA values and the ADU steps
// are the check settings used in the research. No published full-machine message was found, so the
// tests here make no claim against one, and the page keeps its no-claim wording.
describe("enigma research checks, recorded as literal values", () => {
  it("moves the middle rotor exactly once in 26 presses from AAA with I, II and III, on press 22", () => {
    let window = "AAA";
    const middleMoves: number[] = [];
    for (let press = 1; press <= 26; press += 1) {
      const middleBefore = window.charAt(1);
      window = enigmaStepWindow(window, ORDER);
      if (window.charAt(1) !== middleBefore) middleMoves.push(press);
    }
    expect(middleMoves).toEqual([22]);
    expect(window.charAt(2)).toBe("A");
  });

  it("encrypts no letter to itself over 300 seeded settings and 60000 presses, with a plugboard", () => {
    const rand = mulberry32(7);
    let presses = 0;
    let selfMaps = 0;
    for (let s = 0; s < 300; s += 1) {
      const start = randomSettings(rand);
      const plain = randomText(rand, 200);
      const cipher = enigmaEncrypt(plain, start);
      presses += plain.length;
      for (let i = 0; i < plain.length; i += 1) {
        if (cipher.charAt(i) === plain.charAt(i)) selfMaps += 1;
      }
    }
    expect(presses).toBe(60000);
    expect(selfMaps).toBe(0);
  });
});
