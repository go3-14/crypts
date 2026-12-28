// Primer hill climb on Autokey. For each primer length, the climb starts from random primers and
// changes one primer letter at a time, keeping a change only when it raises the quadgram score of the
// decryption. It yields one progress event per restart, so the page can draw restart markers and the
// score curve. Every candidate decrypts the same ciphertext, so the scores compare across lengths.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import type { ScoreFn } from "../../../engine/substitution-search";
import { seededRandom } from "../../../engine/rng";
import {
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
  autokeyDecrypt,
} from "../../../engine/autokey";
import { lettersOf } from "../../../engine/vigenere";
import { loadQuadgrams } from "../../substitution/quadgrams";

// The search budget, fixed here so the measured rates apply to the product (research M3: 20 of 20 exact
// at 100 letters for primer lengths 3 to 12). A restart is one random start climbed to a local best.
export const PRIMER_RESTARTS = 20;
// The move budget of one restart: at most this many sweeps over the primer letters. A sweep tries
// every letter of the primer at each of its 26 values, and stops early when no letter moves.
export const PRIMER_SWEEPS = 20;
// The candidate length the page ranks in the default run.
export const PRIMER_LENGTHS: readonly number[] = Array.from(
  { length: AUTOKEY_PRIMER_MAX - AUTOKEY_PRIMER_MIN + 1 },
  (_, i) => AUTOKEY_PRIMER_MIN + i,
);
// Letters kept in the preview of each ranked primer.
export const PRIMER_PREVIEW_LETTERS = 32;
// The replay log keeps at most this many accepted changes of the best restart.
export const PRIMER_REPLAY_STEPS = 200;

// The seed rule. Each primer length gets its own generator, so the run for one length does not depend on
// the lengths that come before it. The same seed and text always give the same run.
export function seedForLength(seed: number, length: number): number {
  return (seed + length * 7919) >>> 0;
}

export interface PrimerHillClimbParams {
  // The ciphertext. Its letters are used, and the caller caps its length at ANALYSIS_CHAR_LIMIT.
  ciphertext: string;
  seed: number;
  // Primer lengths to climb. The default is every length from 1 to 12.
  lengths?: readonly number[];
  // The quadgram table binary and its meta record. The worker passes them in, as the substitution
  // language-score search does, so this module needs no fetch.
  binary: Uint8Array;
  meta: unknown;
}

export interface RankedPrimer {
  rank: number;
  length: number;
  primer: string;
  score: number;
  // The first letters of the decryption under this primer.
  preview: string;
}

// One accepted change of a primer letter. Every change in the replay raised the score.
export interface PrimerReplayStep {
  // The primer position that changed, from 0.
  position: number;
  // The new letter at that position.
  letter: string;
  // The score after the change.
  score: number;
}

// The replay of the best restart: its start, then its accepted changes, capped at PRIMER_REPLAY_STEPS.
export interface PrimerReplay {
  // The primer length of the best restart.
  length: number;
  // The random start the best restart began from, and its score.
  startPrimer: string;
  startScore: number;
  steps: PrimerReplayStep[];
  // Every accepted change of the restart, including those the log does not keep.
  total: number;
  truncated: boolean;
}

export interface PrimerHillClimbResult {
  bestPrimer: string;
  bestLength: number;
  bestScore: number;
  // The best climb for each length, best first. A tie goes to the shorter primer.
  ranked: RankedPrimer[];
  restartsPerLength: number;
  // The replay of the restart that gave the best score in the whole run.
  replay: PrimerReplay;
  complete: true;
}

interface ClimbOutcome {
  primer: number[];
  score: number;
  startPrimer: number[];
  startScore: number;
  changes: PrimerReplayStep[];
}

// One climb from a random start. The primer is changed in place and returned with its score, and with
// every accepted change, so the replay can step through it.
function climb(
  cipher: Uint8Array,
  length: number,
  random: () => number,
  scoreFn: ScoreFn,
): ClimbOutcome {
  const buffer = new Uint8Array(cipher.length);
  const primer = Array.from({ length }, () => Math.floor(random() * 26));
  const startPrimer = primer.slice();
  const changes: PrimerReplayStep[] = [];

  const scoreOf = (): number => {
    for (let i = 0; i < cipher.length; i++) {
      const key = i < length ? (primer[i] ?? 0) : (buffer[i - length] ?? 0);
      buffer[i] = ((((cipher[i] ?? 0) - key) % 26) + 26) % 26;
    }
    return scoreFn(buffer);
  };

  let current = scoreOf();
  const startScore = current;
  for (let sweep = 0; sweep < PRIMER_SWEEPS; sweep++) {
    let moved = false;
    for (let j = 0; j < length; j++) {
      const keep = primer[j] ?? 0;
      let bestValue = keep;
      let bestScore = current;
      for (let v = 0; v < 26; v++) {
        if (v === keep) continue;
        primer[j] = v;
        const score = scoreOf();
        // Only a clear rise is taken, so a tie never moves the primer.
        if (score > bestScore + 1e-9) {
          bestScore = score;
          bestValue = v;
        }
      }
      primer[j] = bestValue;
      if (bestValue !== keep) {
        current = bestScore;
        moved = true;
        changes.push({
          position: j,
          letter: letterString([bestValue]),
          score: current,
        });
      }
    }
    if (!moved) break;
  }
  return {
    primer: primer.slice(),
    score: current,
    startPrimer,
    startScore,
    changes,
  };
}

function letterString(values: readonly number[]): string {
  return values.map((v) => String.fromCharCode(65 + v)).join("");
}

// The replay of the best restart, or an empty one when no restart ran.
function replayOf(
  best: { length: number; outcome: ClimbOutcome } | null,
): PrimerReplay {
  if (best === null) {
    return {
      length: 0,
      startPrimer: "",
      startScore: 0,
      steps: [],
      total: 0,
      truncated: false,
    };
  }
  const { outcome, length } = best;
  return {
    length,
    startPrimer: letterString(outcome.startPrimer),
    startScore: outcome.startScore,
    steps: outcome.changes.slice(0, PRIMER_REPLAY_STEPS),
    total: outcome.changes.length,
    truncated: outcome.changes.length > PRIMER_REPLAY_STEPS,
  };
}

// The primer hill climb as a generator. It yields after every restart and returns the ranked result.
export function* primerHillClimb(
  params: PrimerHillClimbParams,
): AttackRun<PrimerHillClimbResult> {
  const letters = lettersOf(params.ciphertext);
  if (letters.length === 0) {
    throw new RangeError("the ciphertext has no letters to climb on");
  }
  const lengths = params.lengths ?? PRIMER_LENGTHS;
  for (const length of lengths) {
    if (
      !Number.isInteger(length) ||
      length < AUTOKEY_PRIMER_MIN ||
      length > AUTOKEY_PRIMER_MAX
    ) {
      throw new RangeError(
        `primer length must be from ${AUTOKEY_PRIMER_MIN} to ${AUTOKEY_PRIMER_MAX}`,
      );
    }
  }

  const scoreFn = loadQuadgrams(params.binary, params.meta);
  const cipher = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++) {
    cipher[i] = letters.charCodeAt(i) - 65;
  }

  const total = lengths.length * PRIMER_RESTARTS;
  let restart = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  let bestPrimer = "";
  let bestLength = 0;
  const perLength: Array<{ length: number; primer: string; score: number }> =
    [];
  let bestClimb: { length: number; outcome: ClimbOutcome } | null = null;

  for (const length of lengths) {
    const random = seededRandom(seedForLength(params.seed, length));
    let lengthBest: { primer: number[]; score: number } | null = null;
    for (let r = 0; r < PRIMER_RESTARTS; r++) {
      const result = climb(cipher, length, random, scoreFn);
      restart += 1;
      if (lengthBest === null || result.score > lengthBest.score) {
        lengthBest = result;
      }
      if (result.score > bestScore) {
        bestScore = result.score;
        bestPrimer = letterString(result.primer);
        bestLength = length;
        bestClimb = { length, outcome: result };
      }
      const progress: AttackProgress = {
        done: restart,
        total,
        label: `Restart ${restart} of ${total}, primer length ${length}`,
        snapshot: {
          restart,
          restarts: total,
          length,
          bestScore,
          bestLength,
          bestPrimer,
        },
      };
      yield progress;
    }
    if (lengthBest !== null) {
      perLength.push({
        length,
        primer: letterString(lengthBest.primer),
        score: lengthBest.score,
      });
    }
  }

  perLength.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    return a.length - b.length;
  });
  const ranked: RankedPrimer[] = perLength.map((entry, index) => ({
    rank: index + 1,
    length: entry.length,
    primer: entry.primer,
    score: entry.score,
    preview: autokeyDecrypt(letters, entry.primer).slice(
      0,
      PRIMER_PREVIEW_LETTERS,
    ),
  }));

  const replay: PrimerReplay = replayOf(bestClimb);

  return {
    bestPrimer,
    bestLength,
    bestScore,
    ranked,
    restartsPerLength: PRIMER_RESTARTS,
    replay,
    complete: true,
  };
}
