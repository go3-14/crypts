// The report on a ranking (plan 04-45, D-10 and D-11): the fixed Autokey and Enigma tie from 200 to 400 letters,
// the closeness tie from tieRule.ts, the entries of the ranking list, the guess place and the accuracy row.
import { describe, expect, test } from "vitest";
import type { Candidate, FamilyName } from "../../app/lab/identify/rank";
import {
  accuracyRow,
  findTie,
  guessPlace,
  inTieBand,
  placeNote,
  rankedEntries,
  type AccuracyFile,
  type ConfusionFile,
} from "../../app/lab/identify/report";

const FAMILIES: FamilyName[] = [
  "English",
  "Monoalphabetic",
  "Transposition",
  "Vigenere",
  "Autokey",
  "Enigma",
  "Playfair",
  "Hill2",
  "Hill3",
];

// Candidates in the order given, with rank positions 1 to 9 and the given distances.
function ranking(
  order: FamilyName[],
  distances: number[],
  insideCounts?: number[],
): Candidate[] {
  return order.map((family, index) => ({
    family,
    inside: insideCounts?.[index] ?? 9 - index,
    distance: distances[index] ?? 0,
    fits: [],
  }));
}

const CONFUSION: ConfusionFile = {
  families: FAMILIES,
  byLength: [
    {
      length: 200,
      counts: FAMILIES.map((_, row) =>
        FAMILIES.map((__, col) =>
          row === col ? 80 : row === 3 && col === 2 ? 7 : 1,
        ),
      ),
    },
  ],
};

const ACCURACY: AccuracyFile = {
  asOf: "2026-12-28",
  byLength: [
    { length: 50, top1Rate: 0.4878, samples: 900 },
    { length: 100, top1Rate: 0.5956, samples: 900 },
    { length: 200, top1Rate: 0.7533, samples: 900 },
    { length: 400, top1Rate: 0.8144, samples: 900 },
    { length: 1000, top1Rate: 0.86, samples: 900 },
  ],
};

describe("the fixed tie band", () => {
  test("applies from 200 to 400 letters, inclusive", () => {
    expect(inTieBand(199)).toBe(false);
    expect(inTieBand(200)).toBe(true);
    expect(inTieBand(300)).toBe(true);
    expect(inTieBand(400)).toBe(true);
    expect(inTieBand(401)).toBe(false);
  });

  test("Autokey ranked first at 300 letters is a fixed tie with Enigma, whatever the scores", () => {
    const c = ranking(
      [
        "Autokey",
        "English",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 3, 9, 4, 4, 4, 4, 4, 4],
    );
    const tie = findTie(c, 300, 200, CONFUSION);
    expect(tie).not.toBeNull();
    expect(tie?.reason).toBe("band");
    expect([tie?.first, tie?.second]).toEqual(["Autokey", "Enigma"]);
  });

  test("Enigma ranked first at 400 letters is a fixed tie too", () => {
    const c = ranking(
      [
        "Enigma",
        "Autokey",
        "English",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.2, 9, 3, 4, 4, 4, 4, 4, 4],
    );
    expect(findTie(c, 400, 400, CONFUSION)?.reason).toBe("band");
  });

  test("the band does not apply at 401 letters, or when neither family ranks first", () => {
    const first = ranking(
      [
        "Autokey",
        "Enigma",
        "English",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 9, 3, 4, 4, 4, 4, 4, 4],
    );
    expect(findTie(first, 401, 400, CONFUSION)?.reason ?? null).not.toBe(
      "band",
    );
    const other = ranking(
      [
        "English",
        "Autokey",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 9, 9, 4, 4, 4, 4, 4, 4],
    );
    expect(findTie(other, 300, 200, CONFUSION)).toBeNull();
  });
});

describe("the closeness tie", () => {
  test("two families with equal inside counts and distances within 0.5 are a closeness tie, with confusion counts", () => {
    const c = ranking(
      [
        "Vigenere",
        "Transposition",
        "English",
        "Hill2",
        "Hill3",
        "Playfair",
        "Autokey",
        "Enigma",
        "Monoalphabetic",
      ],
      [1.0, 1.3, 3, 4, 4, 4, 4, 4, 4],
      [8, 8, 7, 6, 5, 4, 3, 2, 1],
    );
    const tie = findTie(c, 200, 200, CONFUSION);
    expect(tie?.reason).toBe("closeness");
    expect([tie?.first, tie?.second]).toEqual(["Vigenere", "Transposition"]);
    // Row Vigenere: 80 on the diagonal, 7 for Transposition, 1 for each of the other seven families: 94.
    // Row Transposition: 80 on the diagonal and 1 for each of the other eight families: 88.
    expect(tie?.confusion).toEqual({ length: 200, x: 7, nA: 94, y: 1, nB: 88 });
  });

  test("a gap above 0.5 is not a tie", () => {
    const c = ranking(
      [
        "Vigenere",
        "Transposition",
        "English",
        "Hill2",
        "Hill3",
        "Playfair",
        "Autokey",
        "Enigma",
        "Monoalphabetic",
      ],
      [1.0, 2.0, 3, 4, 4, 4, 4, 4, 4],
      [8, 8, 7, 6, 5, 4, 3, 2, 1],
    );
    expect(findTie(c, 200, 200, CONFUSION)).toBeNull();
  });

  test("a pair with no confusion counts at the length has a null confusion", () => {
    const c = ranking(
      [
        "Vigenere",
        "Transposition",
        "English",
        "Hill2",
        "Hill3",
        "Playfair",
        "Autokey",
        "Enigma",
        "Monoalphabetic",
      ],
      [1.0, 1.1, 3, 4, 4, 4, 4, 4, 4],
      [8, 8, 7, 6, 5, 4, 3, 2, 1],
    );
    expect(findTie(c, 1000, 1000, CONFUSION)?.confusion ?? null).toBeNull();
  });
});

describe("the ranking list", () => {
  test("without a tie, nine family entries are numbered 1 to 9", () => {
    const c = ranking(
      [
        "English",
        "Monoalphabetic",
        "Transposition",
        "Vigenere",
        "Autokey",
        "Enigma",
        "Playfair",
        "Hill2",
        "Hill3",
      ],
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
    );
    const entries = rankedEntries(c, null);
    expect(entries.map((e) => e.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(entries.every((e) => e.kind === "family")).toBe(true);
  });

  test("a tie becomes one entry at rank 1 and the other families follow from rank 3", () => {
    const c = ranking(
      [
        "Autokey",
        "English",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 3, 9, 4, 4, 4, 4, 4, 4],
    );
    const entries = rankedEntries(c, findTie(c, 300, 200, CONFUSION));
    expect(entries[0]).toMatchObject({ kind: "tie", rank: 1 });
    expect(entries.slice(1).map((e) => e.rank)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    const families = entries.flatMap((e) =>
      e.kind === "tie" ? [] : [e.candidate.family],
    );
    expect(families).not.toContain("Autokey");
    expect(families).not.toContain("Enigma");
  });
});

describe("the guess place", () => {
  test("gives the rank of a family, or its tie", () => {
    const c = ranking(
      [
        "Autokey",
        "English",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 3, 9, 4, 4, 4, 4, 4, 4],
    );
    const entries = rankedEntries(c, findTie(c, 300, 200, CONFUSION));
    expect(guessPlace(entries, "Enigma")).toEqual({ rank: 1, inTie: true });
    expect(guessPlace(entries, "English")).toEqual({ rank: 3, inTie: false });
    expect(guessPlace(entries, "Hill3")).toEqual({ rank: 5, inTie: false });
  });
});

describe("the place note", () => {
  test("explains a family whose place differs from its score, and names the tie (C-02)", () => {
    const c = ranking(
      [
        "Autokey",
        "English",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 3, 9, 4, 4, 4, 4, 4, 4],
    );
    const tie = findTie(c, 300, 200, CONFUSION);
    const entries = rankedEntries(c, tie);
    // English scored second, but the tie holds places 1 and 2, so it is shown third.
    expect(
      placeNote(
        c,
        tie,
        "English",
        guessPlace(entries, "English") ?? { rank: 0, inTie: false },
      ),
    ).toBe(
      "Its score ranks it 2 of 9. The tie of Autokey and Enigma holds places 1 and 2.",
    );
    // Enigma is in the tie at 1 but scored third.
    expect(
      placeNote(
        c,
        tie,
        "Enigma",
        guessPlace(entries, "Enigma") ?? { rank: 0, inTie: false },
      ),
    ).toBe(
      "Its score ranks it 3 of 9. The tie of Autokey and Enigma holds places 1 and 2.",
    );
  });

  test("is null when the place and the score agree", () => {
    const c = ranking(
      [
        "Autokey",
        "English",
        "Enigma",
        "Hill2",
        "Hill3",
        "Playfair",
        "Vigenere",
        "Monoalphabetic",
        "Transposition",
      ],
      [0.1, 3, 9, 4, 4, 4, 4, 4, 4],
    );
    const tie = findTie(c, 300, 200, CONFUSION);
    const entries = rankedEntries(c, tie);
    // Hill3 is scored fifth and shown fifth, so nothing needs explaining.
    expect(
      placeNote(
        c,
        tie,
        "Hill3",
        guessPlace(entries, "Hill3") ?? { rank: 0, inTie: false },
      ),
    ).toBeNull();
    // Without a tie every place is the score place.
    expect(placeNote(c, null, "English", { rank: 2, inTie: false })).toBeNull();
  });
});

describe("the accuracy row", () => {
  test("reads the largest measured length at or below the text", () => {
    expect(accuracyRow(200, ACCURACY)).toMatchObject({
      length: 200,
      top1Rate: 0.7533,
    });
    expect(accuracyRow(399, ACCURACY)).toMatchObject({ length: 200 });
    expect(accuracyRow(401, ACCURACY)).toMatchObject({ length: 400 });
    expect(accuracyRow(5000, ACCURACY)).toMatchObject({ length: 1000 });
  });

  test("is null below the first measured length", () => {
    expect(accuracyRow(40, ACCURACY)).toBeNull();
  });
});
