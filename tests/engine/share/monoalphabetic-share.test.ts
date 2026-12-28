import { deflateSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { base64urlEncode } from "../../../app/share/base64url";
import {
  SHARE_PREFIX,
  decodeShare,
  encodeShare,
} from "../../../app/share/codec";
import { autokeyEncrypt } from "../../../app/engine/autokey";
import { buildAutokeyPayload } from "../../../app/algorithms/autokey/share";
import { buildHillPayload } from "../../../app/algorithms/hill/share";
import { buildPlayfairPayload } from "../../../app/algorithms/playfair/share";
import { buildEnigmaPayload } from "../../../app/algorithms/enigma/share";
import { buildRailPayload } from "../../../app/algorithms/rail-fence/share";
import { buildColumnarPayload } from "../../../app/algorithms/columnar-transposition/share";
import {
  RAIL_WORKED_RAILS,
  RAIL_WORKED_TEXT,
} from "../../../app/algorithms/rail-fence/examples";
import { COLUMNAR_EXAMPLE } from "../../../app/algorithms/columnar-transposition/examples";
import {
  PLAYFAIR_KEYWORD,
  PLAYFAIR_WORKING_TEXT,
} from "../../../app/algorithms/playfair/examples";
import {
  ENIGMA_WORKING_SETTINGS,
  ENIGMA_WORKING_TEXT,
} from "../../../app/algorithms/enigma/examples";
import { enigmaEncrypt } from "../../../app/engine/enigma";

const ENIGMA_WORKING_CIPHERTEXT = enigmaEncrypt(
  ENIGMA_WORKING_TEXT,
  ENIGMA_WORKING_SETTINGS,
);

// A 300 letter passage. The caesar link carries it in the input field.
const PASSAGE = "ATTACK AT DAWN ".repeat(20);

// Builds a version 1 fragment from raw bytes, so a test can send a payload the
// encoder would refuse. The bytes are ASCII only, so strToU8 is exact here.
function linkOfJson(json: string): string {
  return SHARE_PREFIX + base64urlEncode(deflateSync(strToU8(json)));
}

// The step id "shift" is the caesar page step used in the working example (plan 03-05).
const CAESAR_PAYLOAD = {
  v: 1 as const,
  a: "caesar" as const,
  m: "e" as const,
  s: "shift",
  i: PASSAGE,
  k: "3",
  f: "text" as const,
  sec: "how-it-works",
};

// The encoder and decoder must both accept a payload for the algorithm, so a
// round trip is checked in both directions.
function roundTrip(payload: Parameters<typeof encodeShare>[0]) {
  const built = encodeShare(payload);
  expect(built.ok).toBe(true);
  if (!built.ok) throw new Error(`encode refused: ${built.reason}`);
  return decodeShare(built.fragment);
}

describe("monoalphabetic share payloads", () => {
  it("round trips a caesar payload with the shift step and the text format", () => {
    const decoded = roundTrip(CAESAR_PAYLOAD);
    expect(decoded).toEqual({ ok: true, payload: CAESAR_PAYLOAD });
  });

  it("round trips atbash, affine and substitution payloads with f set to text", () => {
    const cases = [
      {
        v: 1 as const,
        a: "atbash" as const,
        m: "e" as const,
        s: "reverse",
        i: "HELLO WORLD",
        // The reversed alphabet, as the Atbash share payload sets it (plan 03-16).
        k: "ZYXWVUTSRQPONMLKJIHGFEDCBA",
        f: "text" as const,
      },
      {
        v: 1 as const,
        a: "affine" as const,
        m: "d" as const,
        s: "candidates",
        i: "HELLO WORLD",
        k: "5,8",
        f: "text" as const,
      },
      {
        v: 1 as const,
        a: "subst" as const,
        m: "e" as const,
        s: "mapping",
        i: "HELLO WORLD",
        k: "QWERTYUIOPASDFGHJKLZXCVBNM",
        f: "text" as const,
      },
    ];
    for (const payload of cases) {
      expect(roundTrip(payload)).toEqual({ ok: true, payload });
    }
  });

  it("round trips an autokey payload built by the Autokey page, with the primer in k", () => {
    const plaintext = "ATTACKATDAWN";
    const built = buildAutokeyPayload({
      mode: "encrypt",
      stepId: "enc/c2",
      ciphertext: autokeyEncrypt(plaintext, "QUEEN"),
      primer: "QUEEN",
      sectionId: null,
    });
    expect(built.a).toBe("autokey");
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("round trips a hill payload built by the Hill page, with the key letters in k", () => {
    const built = buildHillPayload({
      mode: "encrypt",
      stepId: "enc/b1",
      text: "ACT",
      key: [
        [3, 3],
        [2, 5],
      ],
      sectionId: null,
    });
    expect(built.a).toBe("hill");
    expect(built.k).toBe("DDCF");
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("round trips a playfair payload built by the Playfair page, with the keyword in k", () => {
    const built = buildPlayfairPayload({
      mode: "encrypt",
      stepId: "enc/p3",
      text: PLAYFAIR_WORKING_TEXT,
      keyword: PLAYFAIR_KEYWORD,
      sectionId: null,
    });
    expect(built.a).toBe("playfair");
    expect(built.k).toBe(PLAYFAIR_KEYWORD);
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("round trips an enigma payload built by the Enigma page, with the settings form in k", () => {
    const built = buildEnigmaPayload({
      ciphertext: ENIGMA_WORKING_CIPHERTEXT,
      settings: ENIGMA_WORKING_SETTINGS,
      stepId: "enc/start",
      sectionId: null,
    });
    expect(built.a).toBe("enigma");
    expect(built.i).toBe(ENIGMA_WORKING_CIPHERTEXT);
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("round trips a rail fence payload built by the rail fence page, with the rail count in k", () => {
    const built = buildRailPayload({
      mode: "encrypt",
      stepId: "enc/z3",
      text: RAIL_WORKED_TEXT,
      rails: RAIL_WORKED_RAILS,
      sectionId: null,
    });
    expect(built.a).toBe("rail");
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("round trips a columnar payload built by the columnar page, with the keyword in k", () => {
    const built = buildColumnarPayload({
      stepId: "enc/w3",
      text: COLUMNAR_EXAMPLE.plaintext,
      keyword: COLUMNAR_EXAMPLE.keyword,
      sectionId: null,
    });
    expect(built.a).toBe("columnar");
    expect(built.k).toBe(COLUMNAR_EXAMPLE.keyword);
    expect(roundTrip(built)).toEqual({ ok: true, payload: built });
  });

  it("refuses an algorithm value outside the picklist", () => {
    // The encoder refuses it, so the link is built by hand the way a tampered link would be.
    const json = JSON.stringify({
      v: 1,
      a: "des",
      m: "e",
      s: "enc/start",
      i: "00",
      k: "00",
      f: "hex",
    });
    expect(decodeShare(linkOfJson(json))).toEqual({
      ok: false,
      reason: "bad-schema",
    });
  });

  it("keeps the 2000 character cap on the input field", () => {
    const tooLong = { ...CAESAR_PAYLOAD, i: "A".repeat(2001) };
    expect(encodeShare(tooLong)).toEqual({
      ok: false,
      reason: "invalid-payload",
    });

    const json = JSON.stringify({ ...CAESAR_PAYLOAD, i: "A".repeat(2001) });
    expect(decodeShare(linkOfJson(json))).toEqual({
      ok: false,
      reason: "bad-schema",
    });
  });

  it("still decodes the existing Vigenere and AES payloads unchanged", () => {
    const vig = {
      v: 1 as const,
      a: "vig" as const,
      m: "e" as const,
      s: "enc/c3",
      i: "ATTACK AT DAWN",
      k: "LEMON",
      f: "text" as const,
    };
    expect(roundTrip(vig)).toEqual({ ok: true, payload: vig });

    const aes = {
      v: 1 as const,
      a: "aes" as const,
      m: "e" as const,
      s: "enc/start",
      i: "00112233445566778899aabbccddeeff",
      k: "000102030405060708090a0b0c0d0e0f",
      f: "hex" as const,
      n: 128 as const,
    };
    expect(roundTrip(aes)).toEqual({ ok: true, payload: aes });
  });
});
