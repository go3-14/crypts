// The pure part of the staged search panel: the copy that takes numbers, the check against the practice
// settings, the score curve and the preview. No DOM and no React, so the tests read the same strings the page
// shows. Every number comes from the engine, the job result or the committed reliability and timing files.
import type { EnigmaOrder, EnigmaSettings } from "../../../../engine/enigma";
import {
  ENIGMA_RESTARTS,
  ENIGMA_STARTS,
  ORDERS,
  decryptWithPlug,
  lettersToCodes,
  plugFromPairs,
  type PlugPair,
  type WindowCodes,
} from "../../../../engine/enigma-search";
import type {
  EnigmaRestartScore,
  EnigmaSearchCandidate,
  EnigmaSearchResult,
} from "../../attacks/stageSearch";
import {
  ENIGMA_MEASURED_RESTARTS,
  ENIGMA_TIMING,
  longestPairRow,
  shortestFourPairsLength,
  stagedFourPairsReading,
  type EnigmaReliabilityRow,
} from "../../reliability";
import type { ReliabilityBand } from "../../../../attacks/reliabilityLookup";
import type { CurveMarker, CurvePoint } from "../../../../ui/analysis/curve";

export const STAGE_TWO_CANDIDATES = 20;
// The rotor orders stage 1 tries. The stage 1 bar and its text count these.
export const STAGE_ONE_ORDERS = ORDERS.length;
export const PREVIEW_LETTERS = 32;
export const PLUG_CAP_MAX = 4;
export const PLUG_CAP_DEFAULT = 4;
export const SEARCH_SEED = 2026;

// The rings the search assumes. The page shows this and never changes it.
export const RINGS_ASSUMED = "AAA";

export const INTRO =
  "The search assumes the rings are AAA. It finds the rotors and start positions first. Then it looks for up to 4 plugboard pairs. Each stage shows its own result. Rings that are not AAA make the search less reliable: stage 1 scores every rotor order and start position with the rings at AAA, so when the real rings differ, the middle and left rotors step at other points, part of the message decrypts wrongly, and the score ranks the wrong settings.";
export const PLUG_FIELD_LABEL = "Plugboard pairs to try";
export const RINGS_NOTE =
  "Rings assumed: AAA. This search does not change them.";
export const CAP_INVALID = "Enter a whole number from 0 to 4.";
export const RUN_LABEL = "Run the staged search";
export const STAGE_ONE_HEADING = "Stage 1: rotors and start positions";
export const STAGE_TWO_HEADING = "Stage 2: plugboard pairs";
export const STAGE_TWO_INTRO =
  "Takes the 20 best stage 1 candidates in rank order. For each one it climbs the plugboard by swapping letters, with 20 restarts, and keeps the best result. The unit is a candidate: one of the 20 stage 1 settings. Restarts are not counted in progress.";
export const STAGE_TWO_NOT_STARTED = "Not started";
export const REPLAY_INTRO = "Each accepted swap raised the score.";
export const CHECK_LABEL = "Check the top settings";
export const CHECK_MATCH = "Matches the practice settings.";
export const CHECK_MISS =
  "These settings are not the practice settings. The settings stay hidden.";
export const PREVIEW_PREFIX = "The decrypted text starts with:";
export const NO_RUN =
  "No search run yet. Press Run to start the staged search.";
export const STAGE_ONE_RUNNING =
  "Stage 1 is running. Stage 2 starts when stage 1 finishes.";
export const LIMITS_HEADING = "Limits";

// The shape the job puts in progress snapshots.
export interface StageSnapshot {
  stage: 1 | 2;
  orderIndex?: number;
  candidate?: number;
  restart?: number;
  bestScore?: number;
  candidatesTried?: number;
}

export function grouped(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// The counts of the stage 1 intro, computed from the engine.
export function stageOneIntro(): string {
  const candidates = ORDERS.length * ENIGMA_STARTS;
  return `Tries all ${ORDERS.length} rotor orders and all ${grouped(ENIGMA_STARTS)} start positions. That is ${grouped(candidates)} candidates. Each is ranked by letter statistics.`;
}

// "II IV V" -> ["II","IV","V"] as an engine order. The job gives canonical text, so no check is needed here.
export function orderOf(text: string): EnigmaOrder {
  const [a, b, c] = text.split(" ");
  return [a, b, c] as unknown as EnigmaOrder;
}

export function windowCodesOf(text: string): WindowCodes {
  const codes = Array.from(text, (ch) => ch.charCodeAt(0) - 65);
  return [codes[0] ?? 0, codes[1] ?? 0, codes[2] ?? 0];
}

// The first letters of the decrypt with a candidate's settings, with the pairs it found (none for stage 1).
export function previewOf(
  cipherLetters: string,
  order: string,
  window: string,
  pairs: readonly PlugPair[],
): string {
  const cipher = lettersToCodes(cipherLetters.slice(0, PREVIEW_LETTERS));
  const out = decryptWithPlug(
    cipher,
    orderOf(order),
    windowCodesOf(window),
    plugFromPairs(pairs),
  );
  return Array.from(out, (code) => String.fromCharCode(65 + code)).join("");
}

// The plugboard pairs of a pair text such as "BD EZ KP LM". Empty text gives no pairs.
export function pairsOf(text: string): PlugPair[] {
  return text
    .split(" ")
    .filter((pair) => pair !== "")
    .map((pair) => [pair.charCodeAt(0) - 65, pair.charCodeAt(1) - 65] as const);
}

// The preview of a search result: the decrypt with the rotors, window and the pairs the search found. A stage 1
// result has no pairs yet, so it is the decrypt with an empty board (the stage 1 column says so).
export function previewOfBest(
  cipherLetters: string,
  best: Pick<EnigmaSearchResult["best"], "order" | "window" | "pairs">,
): string {
  return previewOf(cipherLetters, best.order, best.window, pairsOf(best.pairs));
}

// Canonical pair text from a list of pairs: each pair low letter first, sorted. "BD EZ KP LM".
export function canonicalPairs(pairs: readonly string[]): string {
  return pairs
    .map((pair) => {
      const [a = "", b = ""] = Array.from(pair);
      return a < b ? `${a}${b}` : `${b}${a}`;
    })
    .sort()
    .join(" ");
}

// The check: the top result's rotors, window and pairs against the practice settings. Rings are AAA in both.
export function matchesPractice(
  best: EnigmaSearchResult["best"],
  practice: EnigmaSettings,
): boolean {
  return (
    best.order === practice.order.join(" ") &&
    best.window === practice.window &&
    best.pairs === canonicalPairs(practice.plugPairs) &&
    practice.rings === RINGS_ASSUMED
  );
}

export function pairsSentence(count: number): string {
  return count === 1 ? "1 pair" : `${count} pairs`;
}

const BAND_WORD: Record<ReliabilityBand, string> = {
  "usually-works": "Usually works.",
  marginal: "Marginal.",
  "often-fails": "Often fails.",
  "not-measured": "Not measured.",
};

// The reliability note above Run, from the four-pair rows. The reading is the largest measured length that is
// not longer than the text, so a text between two lengths gets the lower measured rate.
export function reliabilityNote(letters: number): {
  lead: string;
  body: string;
} {
  const reading = stagedFourPairsReading(letters);
  if (
    reading.status === "not-measured" ||
    reading.belowRange ||
    reading.measuredLength === null ||
    reading.successes === null ||
    reading.texts === null
  ) {
    const shortest = shortestFourPairsLength();
    return {
      lead: "Reliability",
      body: `Not measured for ${grouped(letters)} letters with ${ENIGMA_MEASURED_RESTARTS} restarts. The shortest measured length is ${shortest} letters. The search runs anyway.`,
    };
  }
  return {
    lead: "Reliability",
    body: `At ${grouped(reading.measuredLength)} letters, with 4 plugboard pairs, rings AAA, the top 20 stage 1 candidates and ${ENIGMA_MEASURED_RESTARTS} restarts, the whole message was recovered in ${reading.successes} of ${reading.texts} runs. ${BAND_WORD[reading.band]}`,
  };
}

// The sentence for a measured row above the cap, from the file. A row the file lacks gives the not-measured line.
export function pairRowSentence(
  row: EnigmaReliabilityRow | null,
  pairs: number,
): string {
  if (row === null) return `Not measured at ${pairs} pairs.`;
  return `This search tries up to 4 pairs. In testing, a message with ${pairs} pairs at ${grouped(row.letters)} letters was recovered in ${row.successes} of ${row.texts} runs with ${ENIGMA_MEASURED_RESTARTS} restarts.`;
}

export function tenPairSentence(row: EnigmaReliabilityRow | null): string {
  if (row === null) return "Not measured at 10 pairs.";
  return `At 10 plugboard pairs and ${grouped(row.letters)} letters, the search recovered the whole message in ${row.successes} of ${row.texts} runs. The search finds up to 4 pairs, so this row shows the limit and is not a result to rely on.`;
}

export function randomRingsSentence(row: EnigmaReliabilityRow | null): string {
  if (row === null) return "Not measured with rings other than AAA.";
  return `With rings other than AAA, the search found the message in ${row.successes} of ${row.texts} runs at ${grouped(row.letters)} letters with 4 pairs and ${ENIGMA_MEASURED_RESTARTS} restarts. The rings are assumed, so this search does not set them.`;
}

export function timingSentence(): string {
  const { stage1, letters } = ENIGMA_TIMING;
  const build = (stage1.buildMs / 1000).toFixed(1);
  const search = (stage1.searchMs / 1000).toFixed(1);
  return `In testing, stage 1 took ${build} seconds to build its table and ${search} seconds to search ${grouped(letters)} letters, in one browser worker on the machine it was measured on.`;
}

export function stageTwoTimingSentence(): string {
  const seconds = (ENIGMA_TIMING.stage2.medianMs / 1000).toFixed(1);
  return `In testing, stage 2 took ${seconds} seconds for 20 candidates with 20 restarts each at ${grouped(ENIGMA_TIMING.letters)} letters, in one browser worker on the machine it was measured on.`;
}

export function capInputLine(pairs: number): string {
  return `This search tries up to 4 pairs. Your message uses ${pairs} pairs. The search will not find a message with more than 4 pairs.`;
}

// The sentence for the pair counts above the cap. When the longest rows of 6, 8 and 10 pairs share a length and a
// result, one sentence covers them all. When they differ, each count gets its own sentence from the file.
export function highPairSentences(
  rows: readonly { pairs: number; row: EnigmaReliabilityRow | null }[],
): string[] {
  const measured = rows.map((entry) => entry.row);
  const first = measured[0] ?? null;
  const agree =
    first !== null &&
    measured.every(
      (row) =>
        row !== null &&
        row.letters === first.letters &&
        row.successes === first.successes &&
        row.texts === first.texts,
    );
  if (agree && first !== null) {
    const counts = rows.map((entry) => entry.pairs);
    const last = counts[counts.length - 1];
    const list = `${counts.slice(0, -1).join(", ")} or ${last}`;
    return [
      `The search tries at most 4 pairs. With ${list} pairs it recovered ${first.successes} of ${first.texts} messages each at ${grouped(first.letters)} letters.`,
    ];
  }
  return rows.map((entry) =>
    entry.pairs === 10
      ? tenPairSentence(entry.row)
      : pairRowSentence(entry.row, entry.pairs),
  );
}

// The limits, as the panel shows them. Each pair count reads the longest row of the file (500 letters).
export function limitSentences(): string[] {
  const randomRings = longestPairRow("random-rings", 4);
  return [
    ...highPairSentences(
      [6, 8, 10].map((pairs) => ({
        pairs,
        row: longestPairRow("more-pairs", pairs),
      })),
    ),
    randomRingsSentence(randomRings),
    timingSentence(),
    stageTwoTimingSentence(),
  ];
}

// The stage 2 curve: one point per restart, the best score so far of its candidate, with a marker where each
// candidate starts. The live curve and the finished curve use this same function.
export function curveOf(restarts: readonly EnigmaRestartScore[]): {
  points: CurvePoint[];
  markers: CurveMarker[];
  bestScore: number | null;
} {
  const points: CurvePoint[] = [];
  const markers: CurveMarker[] = [];
  let bestScore: number | null = null;
  restarts.forEach((entry, x) => {
    points.push({
      x,
      y: entry.score,
      corner: entry.restart === 1 || entry.restart === 20 ? true : undefined,
    });
    if (entry.restart === 1) {
      markers.push({ x, restart: entry.candidate });
    }
    if (bestScore === null || entry.score > bestScore) bestScore = entry.score;
  });
  return { points, markers, bestScore };
}

// The stage 1 result sentence from the first two stage 2 candidates, which are the top two of stage 1.
export function stageOneResult(
  candidates: readonly EnigmaSearchCandidate[],
): string | null {
  const first = candidates[0];
  const second = candidates[1];
  if (first === undefined || second === undefined) return null;
  return `Stage 1 ranks ${first.order} at ${first.window} first. The next best scores ${second.stageOneScore.toFixed(3)} and is ${second.order} at ${second.window}.`;
}

// The stage 2 result sentence for the best candidate: the pairs it found, or none.
export function stageTwoResult(result: EnigmaSearchResult): string {
  const best = result.best;
  if (best.pairs === "") {
    return "Stage 2 found no pairs from the 20 candidates. The start setting stays.";
  }
  return `Stage 2 found ${pairsSentence(best.pairs.split(" ").length)} from candidate ${best.rank}: ${best.pairs}.`;
}

// The text of stage 2 progress: the candidates tried so far. The bar counts the same candidates.
export function stageTwoProgress(tried: number): string {
  return `Stage 2: ${tried} of ${STAGE_TWO_CANDIDATES} candidates tried.`;
}

// The text of stage 1 progress: the rotor orders tried so far, out of all of them.
export function stageOneProgress(orders: number): string {
  return `Stage 1: ${orders} of ${STAGE_ONE_ORDERS} rotor orders tried.`;
}

// The candidates of stage 2 that have finished, read from the latest snapshot. A candidate finishes when its last
// restart reports, and the job then reports the count of candidates tried, so both readings agree.
export function stageTwoTried(snapshot: StageSnapshot | null): number {
  if (snapshot === null || snapshot.stage !== 2) return 0;
  if (typeof snapshot.candidatesTried === "number") {
    return snapshot.candidatesTried;
  }
  const candidate = snapshot.candidate ?? 1;
  return (snapshot.restart ?? 0) >= ENIGMA_RESTARTS
    ? candidate
    : Math.max(0, candidate - 1);
}

// The bar of the running stage: the count of its unit, from the same snapshot as the stage text. Null before a
// snapshot, when the page shows the stage 1 wording with no count.
export function stageBarOf(
  snapshot: StageSnapshot | null,
): { done: number; total: number } | null {
  if (snapshot === null) return null;
  if (snapshot.stage === 1) {
    return { done: snapshot.orderIndex ?? 0, total: STAGE_ONE_ORDERS };
  }
  return { done: stageTwoTried(snapshot), total: STAGE_TWO_CANDIDATES };
}

// One board of the replay. The first board is the start of the restart. Restarts after the first start from a random
// plugboard, so the start can already have pairs, and the text says which it is.
export function replayBoardText(
  index: number,
  board: { pairs: string; score: number },
): string {
  const score = board.score.toFixed(3);
  if (index !== 0) {
    return `Pairs: ${board.pairs === "" ? "none" : board.pairs}. Score ${score}.`;
  }
  if (board.pairs === "") {
    return `Start of this restart: no pairs yet. Score ${score}.`;
  }
  return `Start of this restart: pairs ${board.pairs}. Score ${score}.`;
}

// The cancelled line. The progress counts stage 1 orders and then stage 2 candidates.
export function cancelledText(stage: 1 | 2, done: number): string {
  if (stage === 1) {
    return `Partial. Cancelled in stage 1 after ${grouped(done)} of ${ORDERS.length} orders.`;
  }
  const tried = Math.max(0, done - ORDERS.length);
  return `Partial. Cancelled in stage 2 after ${tried} of ${STAGE_TWO_CANDIDATES} candidates.`;
}

export function stoppedText(message: string | null): string {
  const reason =
    message === null || message === "The attack stopped."
      ? "the worker stopped unexpectedly"
      : message.replace(/\.\s*$/, "");
  return `The search stopped: ${reason}. Your input is unchanged.`;
}
