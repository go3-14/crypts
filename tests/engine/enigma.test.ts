import { describe, expect, it } from "vitest";
import {
  REFLECTOR_B,
  ROTOR_NAMES,
  ROTOR_WIRINGS,
  enigmaDecrypt,
  enigmaEncrypt,
  enigmaPressKey,
  enigmaStepWindow,
  type EnigmaSettings,
} from "../../app/engine/enigma";

const ORDER = ["I", "II", "III"] as const;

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
  return (
    /^[A-Z]{26}$/.test(wiring) && new Set(wiring).size === 26
  );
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
