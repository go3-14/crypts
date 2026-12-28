// Autokey page data (plan 04-08): the manifest, the examples, the practice text with its hidden primer,
// the share payload and the attack rows. The practice primer must stay out of every default view and out
// of every share payload.
import { describe, expect, it } from "vitest";
import catalogue from "../../app/catalogue/catalogue.json";
import { AUTOKEY_ATTACK_ROWS } from "../../app/algorithms/autokey/attack-rows";
import {
  AUTOKEY_EXAMPLE,
  AUTOKEY_EXAMPLES,
  AUTOKEY_TOO_SHORT_EXAMPLE,
} from "../../app/algorithms/autokey/examples";
import { autokeyLines } from "../../app/algorithms/autokey/listing";
import {
  AUTOKEY_MANIFEST,
  AUTOKEY_SECTIONS,
} from "../../app/algorithms/autokey/manifest";
import {
  AUTOKEY_PRACTICE,
  autokeyPracticeView,
} from "../../app/algorithms/autokey/practice";
import { buildAutokeyPayload } from "../../app/algorithms/autokey/share";
import { buildAutokeyTrace } from "../../app/algorithms/autokey/trace";
import { autokeyEncrypt, checkPrimer } from "../../app/engine/autokey";
import { lettersOf } from "../../app/engine/vigenere";
import { decodeShare, encodeShare } from "../../app/share/codec";
import { traceViolations } from "../../app/trace/invariants";

const LINE_IDS = new Set(autokeyLines().map((line) => line.id));
const HIDDEN_PRIMER = "SISTER";

// Every run of three words in a row, lower-cased, with punctuation dropped.
function threeWordRuns(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const runs = new Set<string>();
  for (let i = 0; i + 2 < words.length; i += 1) {
    runs.add(words.slice(i, i + 3).join(" "));
  }
  return runs;
}

describe("practice text", () => {
  it("has a passage of 200 letters", () => {
    expect(lettersOf(AUTOKEY_PRACTICE.passage)).toHaveLength(200);
    expect(AUTOKEY_PRACTICE.letters).toBe(200);
  });

  it("stores the ciphertext that autokeyEncrypt gives for the passage with SISTER", () => {
    expect(AUTOKEY_PRACTICE.ciphertext).toBe(
      autokeyEncrypt(AUTOKEY_PRACTICE.passage, HIDDEN_PRIMER),
    );
    expect(AUTOKEY_PRACTICE.hiddenPrimer).toBe(HIDDEN_PRIMER);
    expect(checkPrimer(AUTOKEY_PRACTICE.hiddenPrimer).ok).toBe(true);
  });

  it("keeps the hidden primer out of the default practice view", () => {
    const view = autokeyPracticeView();
    expect(Object.keys(view).sort()).toEqual([
      "ciphertext",
      "letters",
      "source",
    ]);
    expect(JSON.stringify(view)).not.toContain(HIDDEN_PRIMER);
    expect("hiddenPrimer" in view).toBe(false);
    expect("passage" in view).toBe(false);
  });
});

describe("working example and too-short example", () => {
  it("uses chapter 1 with 302 letters and the primer LEMON", () => {
    expect(lettersOf(AUTOKEY_EXAMPLE.plaintext)).toHaveLength(302);
    expect(AUTOKEY_EXAMPLE.primer).toBe("LEMON");
    expect(checkPrimer(AUTOKEY_EXAMPLE.primer).ok).toBe(true);
  });

  it("gives a working-example trace that passes traceViolations", () => {
    const trace = buildAutokeyTrace({
      text: AUTOKEY_EXAMPLE.plaintext,
      primer: AUTOKEY_EXAMPLE.primer,
    });
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
  });

  it("uses the first 50 letters of the working example with a 12-letter primer", () => {
    const letters = lettersOf(AUTOKEY_TOO_SHORT_EXAMPLE.plaintext);
    expect(letters).toHaveLength(50);
    expect(AUTOKEY_TOO_SHORT_EXAMPLE.plaintext).toBe(
      AUTOKEY_EXAMPLE.plaintext.slice(
        0,
        AUTOKEY_TOO_SHORT_EXAMPLE.plaintext.length,
      ),
    );
    expect(AUTOKEY_TOO_SHORT_EXAMPLE.source.note).toContain("Chapter 1");
    expect(AUTOKEY_TOO_SHORT_EXAMPLE.primer).toHaveLength(12);
    expect(checkPrimer(AUTOKEY_TOO_SHORT_EXAMPLE.primer).ok).toBe(true);
    expect(AUTOKEY_EXAMPLES).toEqual([
      AUTOKEY_EXAMPLE,
      AUTOKEY_TOO_SHORT_EXAMPLE,
    ]);
  });

  it("never carries the hidden primer", () => {
    for (const example of AUTOKEY_EXAMPLES) {
      expect(example.primer).not.toBe(HIDDEN_PRIMER);
    }
  });

  it("does not share letter positions with the practice passage", () => {
    const working = lettersOf(AUTOKEY_EXAMPLE.plaintext);
    const practice = lettersOf(AUTOKEY_PRACTICE.passage);
    expect(working.includes(practice.slice(0, 20))).toBe(false);
  });

  it("shares no three words in a row with the practice passage", () => {
    const practiceRuns = threeWordRuns(AUTOKEY_PRACTICE.passage);
    for (const example of AUTOKEY_EXAMPLES) {
      const shared = [...threeWordRuns(example.plaintext)].filter((run) =>
        practiceRuns.has(run),
      );
      expect(shared, example.id).toEqual([]);
    }
  });
});

describe("manifest", () => {
  it("declares slug autokey and the four page sections", () => {
    expect(AUTOKEY_MANIFEST.slug).toBe("autokey");
    expect([...AUTOKEY_SECTIONS]).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
    expect(AUTOKEY_MANIFEST.summary).toHaveLength(3);
    expect(AUTOKEY_MANIFEST.attacks).toEqual([]);
  });

  it("matches the catalogue entry: Polyalphabetic and published by plan 04-46", () => {
    const entry = (catalogue as Array<Record<string, unknown>>).find(
      (item) => item.slug === "autokey",
    );
    expect(entry).toMatchObject({ family: "Polyalphabetic", available: true });
  });
});

describe("share payload", () => {
  const ciphertext = autokeyEncrypt(
    AUTOKEY_EXAMPLE.plaintext,
    AUTOKEY_EXAMPLE.primer,
  );
  const payload = buildAutokeyPayload({
    mode: "encrypt",
    stepId: "enc/start",
    ciphertext,
    primer: AUTOKEY_EXAMPLE.primer,
    sectionId: null,
  });

  it("puts the ciphertext in i and the primer in k, and nothing else in i", () => {
    expect(payload.a).toBe("autokey");
    expect(payload.i).toBe(ciphertext);
    expect(payload.k).toBe("LEMON");
    expect(payload.i).not.toContain(payload.k);
    expect("sec" in payload).toBe(false);
  });

  it("encodes to a fragment with no query string and decodes to the same payload", () => {
    const encoded = encodeShare(payload);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.fragment).not.toContain("?");
    const decoded = decodeShare(encoded.fragment);
    expect(decoded).toEqual({ ok: true, payload });
  });

  it("never carries the hidden primer", () => {
    expect(JSON.stringify(payload)).not.toContain(HIDDEN_PRIMER);
  });
});

describe("attack rows", () => {
  it("has the three rows of the UI-SPEC table, with their technique ids", () => {
    expect(AUTOKEY_ATTACK_ROWS.map((row) => row.id)).toEqual([
      "primer-hill-climb",
      "probable-word",
      "per-chain",
    ]);
    expect(AUTOKEY_ATTACK_ROWS.map((row) => row.technique.id)).toEqual([
      "primer-hill-climb",
      "probable-word",
      "per-chain-chi",
    ]);
  });

  it("gives the demo kinds and feasibility of the UI-SPEC table", () => {
    expect(AUTOKEY_ATTACK_ROWS.map((row) => row.demo)).toEqual([
      "live-below",
      "live-below-limited",
      "live-below-limited",
    ]);
    expect(AUTOKEY_ATTACK_ROWS.map((row) => row.feasibility)).toEqual([
      "practical",
      "misuse-only",
      "toy-only",
    ]);
    expect(new Set(AUTOKEY_ATTACK_ROWS.map((row) => row.id)).size).toBe(3);
  });
});
