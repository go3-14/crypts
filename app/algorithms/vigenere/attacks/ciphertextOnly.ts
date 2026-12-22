// Ciphertext-only attack on a Vigenere ciphertext. Scores key lengths, picks each column's shift by
// chi-squared, reduces each key to its shortest repeating unit, and ranks the candidates by bigram
// log-probability. Attacks are generators: they yield progress and return plain data.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import {
  flagFor,
  keepTopLengths,
  meanIocByLength,
  suggestedLength,
  topLength,
  type LengthFlag,
} from "../../../analysis/candidates";
import {
  bestShift,
  columnsOf,
  keyToString,
  reduceKey,
} from "../../../analysis/columns";
import { bigramScore, toValues } from "../../../analysis/bigram";
import { decrypt, lettersOf } from "../../../engine/vigenere";
import { reliabilityFor, type Reliability } from "./reliability";

const MAX_KEY_LENGTH = 20;
const PREVIEW_LETTERS = 32;

export type CiphertextOnlyParams = { ciphertext: string; seed: number };

export type LengthEntry = {
  length: number;
  meanIoc: number | null;
  flag: LengthFlag;
};

export type CandidateEntry = {
  rank: number;
  key: string;
  score: number;
  preview: string;
  fromLength: number;
};

export type CiphertextOnlyResult = {
  seed: number;
  letterCount: number;
  lengths: LengthEntry[];
  topLength: number | null;
  suggestedLength: number | null;
  candidates: CandidateEntry[];
  reliability: Reliability;
  complete: true;
};

type Found = { key: string; fromLength: number };

export function* ciphertextOnly(
  params: CiphertextOnlyParams,
): AttackRun<CiphertextOnlyResult> {
  const letters = lettersOf(params.ciphertext);
  const scores = meanIocByLength(letters, MAX_KEY_LENGTH);
  const top = topLength(scores);
  const suggested = suggestedLength(scores);
  const kept = keepTopLengths(scores);
  const lengths: LengthEntry[] = scores.map((s) => ({
    length: s.length,
    meanIoc: s.meanIoc,
    flag: flagFor(s.length, scores),
  }));

  // One progress total for the whole run: a step for each length scored, then a step for each key
  // column ranked. The bar only moves forward, so the second phase starts after the first ends.
  const columnTotal = kept.reduce((sum, length) => sum + length, 0);
  const total = MAX_KEY_LENGTH + columnTotal;

  for (const score of scores) {
    yield progress(
      score.length,
      total,
      `Scoring key lengths: ${score.length} of ${MAX_KEY_LENGTH}`,
    );
  }

  // One shift per column, for each kept length. Duplicate reduced keys keep their first length.
  let done = 0;
  const found: Found[] = [];
  const seenKeys = new Set<string>();
  for (const length of kept) {
    const columns = columnsOf(letters, length);
    const shifts: number[] = [];
    for (let j = 0; j < columns.length; j++) {
      shifts.push(bestShift(columns[j] ?? "").shift);
      done += 1;
      yield progress(
        MAX_KEY_LENGTH + done,
        total,
        `Ranking key letters for length ${length}: column ${j + 1} of ${length}`,
      );
    }
    const key = keyToString(reduceKey(shifts));
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      found.push({ key, fromLength: length });
    }
  }

  const scored: Array<Omit<CandidateEntry, "rank">> = [];
  for (const { key, fromLength } of found) {
    const decrypted = decrypt(letters, key);
    const score = bigramScore(toValues(decrypted));
    if (score === null) {
      continue;
    }
    scored.push({
      key,
      score,
      preview: decrypted.slice(0, PREVIEW_LETTERS),
      fromLength,
    });
  }
  scored.sort(byScoreThenKey);
  const candidates: CandidateEntry[] = scored.map((c, index) => ({
    rank: index + 1,
    ...c,
  }));

  return {
    seed: params.seed,
    letterCount: letters.length,
    lengths,
    topLength: top,
    suggestedLength: suggested,
    candidates,
    reliability: reliabilityFor(letters.length, suggested ?? 1),
    complete: true,
  };
}

// Higher score first. A tie goes to the key in ascending order.
function byScoreThenKey(
  a: Omit<CandidateEntry, "rank">,
  b: Omit<CandidateEntry, "rank">,
): number {
  if (a.score !== b.score) {
    return b.score - a.score;
  }
  if (a.key === b.key) {
    return 0;
  }
  return a.key < b.key ? -1 : 1;
}

function progress(done: number, total: number, label: string): AttackProgress {
  return { done, total, label, snapshot: null };
}
