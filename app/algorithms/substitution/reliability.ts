// The substitution reliability note and the restart study table. Every rate these read comes from
// attacks/reliability.json, which scripts/measure-substitution.mjs writes from the page's own search. This
// module types no rate. If the file is absent (null), the note says Not measured and gives no rate. Pure
// functions, no DOM, no React.
//
// The lookup follows UI-SPEC "Search lookup". First the length: the largest measured length at or below the
// text's letters, capped at the scoring limit of 400. Then the restart count: at that length, the largest
// measured count at or below the chosen restarts. The 20 restart figures come from the grid (300 texts a
// cell). The other counts come from the restart study (200 texts a cell).
import reliabilityJson from "./attacks/reliability.json";
import { SEARCH_TEXT_LETTER_LIMIT } from "../../engine/substitution-search";
import {
  bandFor,
  type ReliabilityBand,
  type ReliabilityRow,
} from "../../attacks/reliabilityLookup";

export interface RestartStudyRow extends ReliabilityRow {
  readonly restarts: number;
}

// The file as built. The grid rows are measured at restarts (20). The study holds 20 and 60 restarts.
export interface SubstitutionTable {
  readonly restarts: number;
  readonly rows: readonly ReliabilityRow[];
  readonly restartStudy: { readonly rows: readonly RestartStudyRow[] };
}

const SUBSTITUTION_TABLE = reliabilityJson as SubstitutionTable;

export interface SubstitutionReliability {
  readonly status: "measured" | "not-measured";
  readonly band: ReliabilityBand;
  // The text's own letters, before the scoring cap.
  readonly letters: number;
  // The letters the note reads from, capped at SEARCH_TEXT_LETTER_LIMIT.
  readonly scoredLetters: number;
  // The chosen restart count.
  readonly restarts: number;
  readonly measuredLength: number | null;
  readonly measuredRestarts: number | null;
  readonly successes: number | null;
  readonly texts: number | null;
  readonly rate: number | null;
}

interface Cell {
  readonly letters: number;
  readonly restarts: number;
  readonly texts: number;
  readonly successes: number;
  readonly rate: number;
}

// Every measured cell. A 20 restart study row is left out, because the grid is the source for 20 restarts.
function measuredCells(table: SubstitutionTable): Cell[] {
  const grid: Cell[] = table.rows.map((row) => ({
    letters: row.letters,
    restarts: table.restarts,
    texts: row.texts,
    successes: row.successes,
    rate: row.rate,
  }));
  const study: Cell[] = table.restartStudy.rows
    .filter((row) => row.restarts !== table.restarts)
    .map((row) => ({
      letters: row.letters,
      restarts: row.restarts,
      texts: row.texts,
      successes: row.successes,
      rate: row.rate,
    }));
  return [...grid, ...study];
}

// The reliability reading for a text of letterCount letters with the chosen restart count. Pass null for
// the table to read an absent file.
export function substitutionReliability(
  letterCount: number,
  restarts: number,
  table: SubstitutionTable | null = SUBSTITUTION_TABLE,
): SubstitutionReliability {
  const scoredLetters = Math.min(letterCount, SEARCH_TEXT_LETTER_LIMIT);
  const notMeasured: SubstitutionReliability = {
    status: "not-measured",
    band: "not-measured",
    letters: letterCount,
    scoredLetters,
    restarts,
    measuredLength: null,
    measuredRestarts: null,
    successes: null,
    texts: null,
    rate: null,
  };
  if (table === null) return notMeasured;

  const cells = measuredCells(table);
  const lengths = [...new Set(cells.map((cell) => cell.letters))]
    .filter((length) => length <= scoredLetters)
    .sort((a, b) => b - a);
  // Only the largest measured length at or below the text counts. A missing restart count there is Not
  // measured, and a shorter length is not used for it.
  const length = lengths[0];
  if (length === undefined) return notMeasured;
  const cell = cells
    .filter((item) => item.letters === length && item.restarts <= restarts)
    .sort((a, b) => b.restarts - a.restarts)[0];
  if (cell === undefined) return notMeasured;

  return {
    status: "measured",
    band: bandFor(cell.rate),
    letters: letterCount,
    scoredLetters,
    restarts,
    measuredLength: cell.letters,
    measuredRestarts: cell.restarts,
    successes: cell.successes,
    texts: cell.texts,
    rate: cell.rate,
  };
}

const BAND_WORD: Record<Exclude<ReliabilityBand, "not-measured">, string> = {
  "usually-works": "Usually works",
  marginal: "Marginal",
  "often-fails": "Often fails",
};

export type SubstitutionReliabilityCopy = {
  // The bold word that opens the note. The note component adds the full stop.
  lead: string;
  body: string;
};

// Thousands separators, as the copy shows them (1,000).
function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// The note text. It names the length and the restart count the rate is read from, and says so when either
// differs from the chosen text and restarts. The band is given in words, never colour alone.
export function substitutionReliabilityCopy(
  lookup: SubstitutionReliability,
): SubstitutionReliabilityCopy {
  if (lookup.letters === 0) {
    return {
      lead: "Reliability",
      body: "This text has no letters, so there is nothing to search and no success rate to show.",
    };
  }
  if (
    lookup.status !== "measured" ||
    lookup.measuredLength === null ||
    lookup.measuredRestarts === null ||
    lookup.successes === null ||
    lookup.texts === null ||
    lookup.band === "not-measured"
  ) {
    return {
      lead: "Not measured",
      body: "No measured row exists at or below these values, so there is no rate to show.",
    };
  }
  const length = lookup.measuredLength;
  const restarts = lookup.measuredRestarts;
  const parts = [
    `In our tests with ${length} letters and ${restarts} restarts, the search recovered the key in ${formatCount(lookup.successes)} of ${formatCount(lookup.texts)} texts. Band: ${BAND_WORD[lookup.band]}.`,
  ];
  if (length !== lookup.scoredLetters) {
    parts.push(
      `Measured at ${length} letters, the next shorter measured length, because this text has ${lookup.letters} letters.`,
    );
  }
  if (restarts !== lookup.restarts) {
    parts.push(
      `Measured with ${restarts} restarts, the next lower measured count, because ${lookup.restarts} restarts were not measured at this length.`,
    );
  }
  if (lookup.letters > SEARCH_TEXT_LETTER_LIMIT) {
    parts.push(
      `The note reads from the first ${SEARCH_TEXT_LETTER_LIMIT} letters of this text.`,
    );
  }
  // The measured success. A letter that never occurs cannot be determined, so it does not count.
  parts.push(
    "A text counts as recovered when the best key decrypts every letter of it exactly. A letter that never occurs in the text cannot be determined, so it does not count.",
  );
  return { lead: "Reliability", body: parts.join(" ") };
}

export interface RestartStudyView {
  readonly letters: number;
  readonly restarts: number;
  readonly texts: number;
  readonly successes: number;
  readonly rate: number;
  readonly band: ReliabilityBand;
}

// The restart study rows, sorted by length and then by restart count, for the table below Run.
export function restartStudyRows(
  table: SubstitutionTable | null = SUBSTITUTION_TABLE,
): RestartStudyView[] {
  if (table === null) return [];
  return [...table.restartStudy.rows]
    .sort((a, b) => a.letters - b.letters || a.restarts - b.restarts)
    .map((row) => ({
      letters: row.letters,
      restarts: row.restarts,
      texts: row.texts,
      successes: row.successes,
      rate: row.rate,
      band: bandFor(row.rate),
    }));
}

// The rate as a percentage for the table, with one decimal place, in words. Computed from the stored rate.
export function percentWords(rate: number): string {
  return `${(rate * 100).toFixed(1)} percent`;
}

export function bandWord(band: ReliabilityBand): string {
  return band === "not-measured" ? "Not measured" : BAND_WORD[band];
}
