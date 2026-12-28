import { describe, expect, it } from "vitest";
import { ENIGMA_ATTACK_ROWS } from "../../app/algorithms/enigma/attack-rows";
import {
  ENIGMA_DOUBLE_STEP,
  ENIGMA_WORKING_SETTINGS,
  ENIGMA_WORKING_TEXT,
} from "../../app/algorithms/enigma/examples";
import {
  ENIGMA_KEY_FORM_LIMIT,
  formatEnigmaKeyForm,
  parseEnigmaKeyForm,
} from "../../app/algorithms/enigma/keyForm";
import {
  ENIGMA_PRACTICE,
  enigmaPracticeView,
} from "../../app/algorithms/enigma/practice";
import { ENIGMA_LINE_IDS } from "../../app/algorithms/enigma/listing";
import {
  applyEnigmaPayload,
  buildEnigmaPayload,
  type EnigmaShareState,
} from "../../app/algorithms/enigma/share";
import { buildEnigmaTrace } from "../../app/algorithms/enigma/trace";
import { ENIGMA_MANIFEST } from "../../app/algorithms/enigma/manifest";
import {
  ROTOR_WIRINGS,
  enigmaDecrypt,
  enigmaEncrypt,
  enigmaLetters,
  enigmaPressKey,
  type EnigmaSettings,
} from "../../app/engine/enigma";
import { decodeShare, encodeShare } from "../../app/share/codec";
import { traceViolations, type Pane } from "../../app/trace/index";

const WORKING_K = "I II III / AAA / AAA / AB CD";

function paneOf(panes: readonly Pane[], id: string): Pane {
  const pane = panes.find((candidate) => candidate.id === id);
  if (pane === undefined) {
    throw new Error(`no pane ${id}`);
  }
  return pane;
}

// The ciphertext of the working example. The page makes it with enigmaEncrypt, so the tests make it the same way.
const ENIGMA_WORKING_CIPHERTEXT = enigmaEncrypt(
  ENIGMA_WORKING_TEXT,
  ENIGMA_WORKING_SETTINGS,
);

describe("Enigma foundation: k form", () => {
  it("k form round-trips the working key I II III / AAA / AAA / AB CD", () => {
    expect(formatEnigmaKeyForm(ENIGMA_WORKING_SETTINGS)).toBe(WORKING_K);
    const parsed = parseEnigmaKeyForm(WORKING_K);
    expect(parsed).toEqual({ ok: true, settings: ENIGMA_WORKING_SETTINGS });
    if (parsed.ok) {
      expect(formatEnigmaKeyForm(parsed.settings)).toBe(WORKING_K);
    }
  });

  it("k form accepts an empty plugboard group and writes it back without a trailing space", () => {
    const parsed = parseEnigmaKeyForm("II IV V / KEY / AAA /");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.settings.plugPairs).toEqual([]);
      expect(formatEnigmaKeyForm(parsed.settings)).toBe(
        "II IV V / KEY / AAA /",
      );
    }
  });

  it("k form refuses a repeated rotor with the page's message", () => {
    const parsed = parseEnigmaKeyForm("I I III / ADU / AAA / AB CD");
    expect(parsed).toEqual({
      ok: false,
      reason: "rotor-repeated",
      message: "Each rotor can be used once. Rotor I is used twice.",
    });
  });

  it.each([
    ["a fourth rotor name", "I II III IV / ADU / AAA / AB CD", "rotor-unknown"],
    [
      "a rotor name that is not I to V",
      "I II VI / ADU / AAA / AB CD",
      "rotor-unknown",
    ],
    ["a window of two letters", "I II III / AD / AAA / AB CD", "window-length"],
    ["a ring of two letters", "I II III / ADU / AA / AB CD", "ring-length"],
    [
      "a pair with the same letter twice",
      "I II III / ADU / AAA / AA",
      "plug-same-letter",
    ],
    ["a letter in two pairs", "I II III / ADU / AAA / AB BC", "plug-repeated"],
    [
      "eleven plugboard pairs",
      "I II III / ADU / AAA / AB CD EF GH IJ KL MN OP QR ST UV",
      "plug-too-many",
    ],
    ["too few groups", "I II III / ADU", "shape"],
    ["too many groups", "I II III / ADU / AAA / AB / extra", "shape"],
  ])("k form refuses %s and sets nothing", (_name, text, reason) => {
    const parsed = parseEnigmaKeyForm(text);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.reason).toBe(reason);
      expect(parsed.message.length).toBeGreaterThan(0);
    }
  });

  it("k form refuses a text longer than the link cap", () => {
    const parsed = parseEnigmaKeyForm(
      "I II III / ADU / AAA / ".padEnd(ENIGMA_KEY_FORM_LIMIT + 1, "A"),
    );
    expect(parsed).toMatchObject({ ok: false, reason: "too-long" });
  });
});

describe("Enigma foundation: working example and double step", () => {
  it("working example uses window AAA; the double step example keeps its own window ADU", () => {
    expect(ENIGMA_WORKING_SETTINGS.window).toBe("AAA");
    expect(ENIGMA_DOUBLE_STEP.window).toBe("ADU");
  });

  it("working example is the 302-letter opening, encrypted with the working settings", () => {
    expect(enigmaLetters(ENIGMA_WORKING_TEXT)).toHaveLength(302);
    expect(ENIGMA_WORKING_CIPHERTEXT).toBe(
      enigmaEncrypt(ENIGMA_WORKING_TEXT, ENIGMA_WORKING_SETTINGS),
    );
    expect(
      enigmaDecrypt(ENIGMA_WORKING_CIPHERTEXT, ENIGMA_WORKING_SETTINGS),
    ).toBe(enigmaLetters(ENIGMA_WORKING_TEXT));
  });

  it("no letter of the working example encrypts to itself", () => {
    const plain = enigmaLetters(ENIGMA_WORKING_TEXT);
    for (let i = 0; i < plain.length; i++) {
      expect(ENIGMA_WORKING_CIPHERTEXT.charAt(i)).not.toBe(plain.charAt(i));
    }
  });

  it("double step example presses give ADV, AEW and BFX and step the middle rotor twice", () => {
    let window = ENIGMA_DOUBLE_STEP.window;
    const stepped: boolean[][] = [];
    const windows: string[] = [];
    for (const letter of ENIGMA_DOUBLE_STEP.message) {
      const press = enigmaPressKey(
        {
          order: ENIGMA_DOUBLE_STEP.order,
          window,
          rings: "AAA",
          plugPairs: [],
        },
        letter,
      );
      stepped.push([...press.stepped]);
      windows.push(press.windowAfter);
      window = press.windowAfter;
    }
    expect(windows).toEqual(["ADV", "AEW", "BFX"]);
    expect(stepped).toEqual([
      [false, false, true],
      [false, true, true],
      [true, true, true],
    ]);
  });
});

describe("Enigma foundation: practice", () => {
  it("practice passage is 501 letters and its ciphertext is the engine output with the hidden settings", () => {
    expect(enigmaLetters(ENIGMA_PRACTICE.hiddenPlaintext)).toHaveLength(501);
    expect(ENIGMA_PRACTICE.letters).toBe(501);
    expect(ENIGMA_PRACTICE.ciphertext).toHaveLength(501);
    expect(ENIGMA_PRACTICE.ciphertext).toBe(
      enigmaEncrypt(
        ENIGMA_PRACTICE.hiddenPlaintext,
        ENIGMA_PRACTICE.hiddenSettings,
      ),
    );
  });

  it("practice hidden settings are rotors II IV V, window KEY, rings AAA and the four stored pairs", () => {
    expect(ENIGMA_PRACTICE.hiddenSettings).toEqual({
      order: ["II", "IV", "V"],
      window: "KEY",
      rings: "AAA",
      plugPairs: ["EZ", "KP", "LM", "BD"],
    });
    expect(ENIGMA_PRACTICE.hiddenSettingsForm).toBe(
      "II IV V / KEY / AAA / EZ KP LM BD",
    );
  });

  it("practice default view has no hidden settings, hidden form or plaintext", () => {
    const view = enigmaPracticeView();
    expect(Object.keys(view).sort()).toEqual([
      "ciphertext",
      "letters",
      "source",
    ]);
    expect(view).not.toHaveProperty("hiddenSettings");
    expect(view).not.toHaveProperty("hiddenSettingsForm");
    expect(view).not.toHaveProperty("hiddenPlaintext");
    expect(JSON.stringify(view)).not.toContain("EZ KP LM BD");
  });
});

describe("Enigma foundation: attack rows and manifest", () => {
  it("attack rows are crib dragging and staged search, copied from the UI spec table", () => {
    expect(ENIGMA_ATTACK_ROWS.map((row) => row.id)).toEqual([
      "crib-dragging",
      "staged-search",
    ]);
    expect(ENIGMA_ATTACK_ROWS.map((row) => row.technique.id)).toEqual([
      "crib-dragging",
      "staged-search",
    ]);
    expect(ENIGMA_ATTACK_ROWS.map((row) => row.demo)).toEqual([
      "live-below",
      "live-below-limited",
    ]);
    expect(ENIGMA_ATTACK_ROWS.map((row) => row.feasibility)).toEqual([
      "misuse-only",
      "toy-only",
    ]);
  });

  it("manifest is the enigma slug and carries the attack rows", () => {
    expect(ENIGMA_MANIFEST.slug).toBe("enigma");
    expect(ENIGMA_MANIFEST.attacks).toBe(ENIGMA_ATTACK_ROWS);
  });
});

describe("Enigma foundation: share payload", () => {
  const state: EnigmaShareState = {
    ciphertext: "RKH",
    settings: ENIGMA_WORKING_SETTINGS,
    stepId: "enc/start",
    sectionId: null,
  };

  it("share payload writes the enigma algorithm, the ciphertext in i and the k form in k only", () => {
    const payload = buildEnigmaPayload(state);
    expect(payload.a).toBe("enigma");
    expect(payload.i).toBe("RKH");
    expect(payload.k).toBe(WORKING_K);
    const allowed = ["v", "a", "m", "s", "i", "f", "k", "sec"];
    for (const key of Object.keys(payload)) {
      expect(allowed).toContain(key);
    }
    expect(payload).not.toHaveProperty("hiddenSettings");
  });

  it("share payload round-trips through the codec and restores the settings", () => {
    const encoded = encodeShare(buildEnigmaPayload(state));
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.fragment).not.toContain("?");
    const decoded = decodeShare(encoded.fragment);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(applyEnigmaPayload(decoded.payload)).toEqual({
      ok: true,
      state: {
        ciphertext: "RKH",
        settings: ENIGMA_WORKING_SETTINGS,
        stepId: "enc/start",
        sectionId: null,
      },
    });
  });

  it("share payload with a malformed k value or another algorithm is refused", () => {
    const base = buildEnigmaPayload(state);
    expect(
      applyEnigmaPayload({ ...base, k: "I I III / ADU / AAA / AB CD" }),
    ).toEqual({
      ok: false,
      reason: "cannot-read",
    });
    expect(applyEnigmaPayload({ ...base, a: "affine" })).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });
});

describe("Enigma foundation: trace", () => {
  const trace = buildEnigmaTrace({
    text: ENIGMA_WORKING_TEXT,
    settings: ENIGMA_WORKING_SETTINGS,
  });

  it("trace for the working example passes the envelope checker with zero violations", () => {
    expect(traceViolations(trace, ENIGMA_LINE_IDS)).toEqual([]);
  });

  it("wiring grid has 3 rows and 26 columns, and each row is a permutation of the alphabet", () => {
    const grid = paneOf(trace.at(0).panes, "wiring");
    expect(grid.kind).toBe("grid");
    if (grid.kind !== "grid") return;
    expect(grid.rows).toBe(3);
    expect(grid.cols).toBe(26);
    const rows = [0, 1, 2].map((row) =>
      grid.cells.slice(row * 26, row * 26 + 26).join(""),
    );
    const order = ENIGMA_WORKING_SETTINGS.order;
    expect(rows).toEqual(order.map((rotor) => ROTOR_WIRINGS[rotor]));
    for (const row of rows) {
      expect(row.split("").sort().join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    }
  });

  it("signal tape for the first letter lists the nine stages in order and ends at the output letter", () => {
    const stageLines = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
      (index) => trace.at(index).line.id,
    );
    expect(stageLines).toEqual([
      "plug-in",
      "right-fwd",
      "middle-fwd",
      "left-fwd",
      "reflector",
      "left-back",
      "middle-back",
      "right-back",
      "plug-out",
    ]);
    const ninth = trace.at(9);
    const signal = paneOf(ninth.panes, "signal");
    expect(signal.kind).toBe("tape");
    if (signal.kind !== "tape") return;
    const firstPress = enigmaPressKey(
      ENIGMA_WORKING_SETTINGS,
      ENIGMA_WORKING_TEXT.charAt(0),
    );
    expect(signal.cells.slice(0, 9)).toEqual(
      firstPress.steps.map((step) => step.letter),
    );
    expect(signal.cells[8]).toBe(firstPress.output);
  });

  it("trace output cells equal enigmaEncrypt of the working example", () => {
    const last = trace.at(trace.length - 1);
    const out = paneOf(last.panes, "out");
    expect(out.kind).toBe("tape");
    if (out.kind !== "tape") return;
    expect(out.cells.join("")).toBe(ENIGMA_WORKING_CIPHERTEXT);
    expect(out.filled).toBe(302);
  });
});
