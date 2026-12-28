// The nine identification measurements as the page names and shows them (UI-SPEC section 7): the plain name, what
// each one measures, the lab view that shows it and the number format. Pure data and functions, no DOM.
import referenceData from "../data/english-digram-reference.json";
import type { LabViewLink } from "../viewLinks";
import { STATISTIC_NAMES, type StatisticName } from "./statistics";
import type { FamilyName } from "./rank";

export interface MeasureInfo {
  readonly stat: StatisticName;
  // The plain name, used in the table and in the card sentences.
  readonly name: string;
  // What the measurement measures, the table's third column.
  readonly measures: string;
  // The lab view that shows it, the table's fourth column and the link in a card sentence.
  readonly viewName: string;
  readonly view: LabViewLink;
  // Decimal places for the value.
  readonly digits: number;
}

// The mean English pair score of Moby-Dick, the reference shown beside the neighbouring pair score.
export const ENGLISH_PAIR_REFERENCE: number = referenceData.meanPairScore;

export const MEASURE_INFO: readonly MeasureInfo[] = [
  {
    stat: "ioc",
    name: "Index of coincidence",
    measures: "How often two letters picked at random are the same letter.",
    viewName: "Index and entropy",
    view: { section: "index-entropy" },
    digits: 4,
  },
  {
    stat: "peak",
    name: "Key-length peak",
    measures:
      "The highest average index of coincidence of the letter columns, for key lengths 2 to 20.",
    viewName: "Index of coincidence by key length",
    view: { section: "key-length" },
    digits: 4,
  },
  {
    stat: "chi2n",
    name: "Letter frequency fit",
    measures: "How close the letter counts are to English. Lower is closer.",
    viewName: "Letter frequencies",
    view: { section: "letters", order: "alphabetical" },
    digits: 3,
  },
  {
    stat: "sortedL1",
    name: "Sorted letter spread",
    measures:
      "How far the letter shares, sorted from largest to smallest, are from English shares sorted the same way. Lower is closer.",
    viewName: "Letter frequencies, Largest first",
    view: { section: "letters", order: "largest-first" },
    digits: 2,
  },
  {
    stat: "digPer",
    name: "Neighbouring pair score",
    measures:
      "The mean English score of the neighbouring letter pairs. Closer to the English reference is closer to English.",
    viewName: "Digram heatmap, Every neighbouring pair",
    view: { section: "digrams", pairs: "every" },
    digits: 4,
  },
  {
    stat: "blk2e",
    name: "Block pair match, from letter 1",
    measures: "How often two blocks of two letters, cut from letter 1, match.",
    viewName: "Digram heatmap, Blocks of two from letter 1",
    view: { section: "digrams", pairs: "blocks-from-1" },
    digits: 4,
  },
  {
    stat: "blk2o",
    name: "Block pair match, from letter 2",
    measures: "How often two blocks of two letters, cut from letter 2, match.",
    viewName: "Digram heatmap, Blocks of two from letter 2",
    view: { section: "digrams", pairs: "blocks-from-2" },
    digits: 4,
  },
  {
    stat: "dbl2e",
    name: "Double letters in blocks",
    measures:
      "The share of blocks of two, cut from letter 1, that are the same letter twice.",
    viewName: "Digram heatmap, Blocks of two from letter 1",
    view: { section: "digrams", pairs: "blocks-from-1" },
    digits: 4,
  },
  {
    stat: "blk3",
    name: "Block triple match",
    measures:
      "How often two blocks of three letters, cut from letter 1, match.",
    viewName: "Common digrams and trigrams, Blocks of three from letter 1",
    view: { section: "common-pairs", trigrams: "blocks-from-1" },
    digits: 4,
  },
];

// The info of each statistic, in STATISTIC_NAMES order.
export function infoFor(stat: StatisticName): MeasureInfo {
  const info = MEASURE_INFO.find((entry) => entry.stat === stat);
  if (info === undefined) {
    throw new Error(`no measurement info for ${stat}`);
  }
  return info;
}

// The statistics in their order, with their info, for a table or a list of cards.
export const MEASURES_IN_ORDER: readonly MeasureInfo[] =
  STATISTIC_NAMES.map(infoFor);

// The section id a view link points to. The link's fragment, and the id of the section it scrolls to.
export function linkSection(link: LabViewLink): string {
  return link.section;
}

// The "Your text" cell of the table, with its unit or its reference. A null value is never shown as a number.
export function textValue(
  info: MeasureInfo,
  value: number,
  peakPeriod: number | null,
): string {
  switch (info.stat) {
    case "peak":
      return peakPeriod === null
        ? value.toFixed(info.digits)
        : `${value.toFixed(info.digits)} at key length ${peakPeriod}`;
    case "chi2n":
      return `Chi-squared per letter ${value.toFixed(info.digits)}`;
    case "sortedL1":
      return `${value.toFixed(info.digits)} percentage points`;
    case "digPer":
      return `${value.toFixed(info.digits)}, English reference ${ENGLISH_PAIR_REFERENCE.toFixed(4)}`;
    default:
      return value.toFixed(info.digits);
  }
}

// The plain value in a card sentence: the number, with the key length for the peak.
export function cardValue(
  info: MeasureInfo,
  value: number,
  peakPeriod: number | null,
): string {
  if (info.stat === "peak" && peakPeriod !== null) {
    return `${value.toFixed(info.digits)} at key length ${peakPeriod}`;
  }
  return value.toFixed(info.digits);
}

// The family names as the page writes them (UI-SPEC, Identification guess options and cards).
export const FAMILY_LABEL: Record<FamilyName, string> = {
  English: "English",
  Monoalphabetic: "Monoalphabetic",
  Transposition: "Transposition",
  Vigenere: "Vigenère",
  Autokey: "Autokey",
  Enigma: "Enigma",
  Playfair: "Playfair",
  Hill2: "Hill, 2 by 2",
  Hill3: "Hill, 3 by 3",
};
