// Open Item 30. A practice passage is the text a learner breaks without having read it, so no practice
// passage may share a run of 30 letters with any other text the site shows: another practice passage or the
// working example. The lab's default example is the same opening (checked below), and the too-short examples
// are prefixes of the working example by design, so each shared text is listed once.
import { describe, expect, it } from "vitest";
import { AUTOKEY_PRACTICE } from "../../app/algorithms/autokey/practice";
import { ENIGMA_PRACTICE } from "../../app/algorithms/enigma/practice";
import { PLAYFAIR_PRACTICE_PASSAGE } from "../../app/algorithms/playfair/practice";
import { RAIL_PRACTICE_PASSAGE } from "../../app/algorithms/rail-fence/practice";
import { COLUMNAR_PRACTICE_PASSAGE } from "../../app/algorithms/columnar-transposition/practice";
import { PRACTICE_PASSAGE as CAESAR_PASSAGE } from "../../app/algorithms/caesar/practice";
import { PRACTICE_PASSAGE as AFFINE_PASSAGE } from "../../app/algorithms/affine/practice";
import { PRACTICE_PASSAGE as SUBSTITUTION_PASSAGE } from "../../app/algorithms/substitution/practice";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";

const RUN = 30;

// Letters only, in capitals, so punctuation and spacing cannot hide a shared run.
function lettersOnly(text: string): string {
  return text.toUpperCase().replace(/[^A-Z]/g, "");
}

// Every run of RUN letters in a text.
function runsOf(text: string): Set<string> {
  const letters = lettersOnly(text);
  const runs = new Set<string>();
  for (let start = 0; start + RUN <= letters.length; start++) {
    runs.add(letters.slice(start, start + RUN));
  }
  return runs;
}

const TEXTS: readonly { name: string; text: string }[] = [
  { name: "Autokey practice (chapter 59)", text: AUTOKEY_PRACTICE.passage },
  {
    name: "Enigma practice (chapter 35)",
    text: ENIGMA_PRACTICE.hiddenPlaintext,
  },
  { name: "Playfair practice (chapter 43)", text: PLAYFAIR_PRACTICE_PASSAGE },
  { name: "Rail fence practice (chapter 3)", text: RAIL_PRACTICE_PASSAGE },
  { name: "Columnar practice (chapter 38)", text: COLUMNAR_PRACTICE_PASSAGE },
  { name: "Caesar practice (Phase 3)", text: CAESAR_PASSAGE },
  { name: "Affine practice (Phase 3)", text: AFFINE_PASSAGE },
  { name: "Substitution practice (Phase 3)", text: SUBSTITUTION_PASSAGE },
  { name: "Working example", text: CAESAR_EXAMPLE.plaintext },
];

describe("practice passages share no 30-letter run with another text (OI30)", () => {
  it("every text has at least one run to compare", () => {
    for (const { name, text } of TEXTS) {
      expect(runsOf(text).size, name).toBeGreaterThan(0);
    }
  });

  for (let i = 0; i < TEXTS.length; i++) {
    for (let j = i + 1; j < TEXTS.length; j++) {
      const a = TEXTS[i];
      const b = TEXTS[j];
      if (a === undefined || b === undefined) continue;
      it(`${a.name} and ${b.name} share no run of ${RUN} letters`, () => {
        const runsA = runsOf(a.text);
        const shared = [...runsOf(b.text)].filter((run) => runsA.has(run));
        expect(shared, `shared run: ${shared[0] ?? ""}`).toEqual([]);
      });
    }
  }
});

describe("the lab example is the working example's text", () => {
  it("the lab's default example has the working example's letters", () => {
    expect(lettersOnly(ANALYSIS_EXAMPLE.plaintext)).toBe(
      lettersOnly(CAESAR_EXAMPLE.plaintext),
    );
  });
});
