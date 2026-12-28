// The staged ciphertext-only Enigma search as an attack job. Stage 1 ranks every rotor order and window start
// with the rings at AAA and no plugboard. Stage 2 climbs the plugboard of the 20 best stage 1 candidates, in
// rank order, with 20 restarts each and at most 4 pairs. The job yields progress per stage 1 order, per stage 2
// candidate and per climb restart. The restart events are the source of the page's restart markers.
//
// The stage 2 score is the quadgram score of the decrypt. The job takes the table bytes and their meta record
// as parameters, the same way the substitution search does, because a worker cannot fetch them synchronously.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import { enigmaLetters, type EnigmaOrder } from "../../../engine/enigma";
import {
  ENIGMA_PLUG_CAP,
  ENIGMA_RESTARTS,
  ENIGMA_SEARCH_LETTER_LIMIT,
  ENIGMA_STAGE_ONE_KEEP,
  ENIGMA_STARTS,
  ORDERS,
  climbRestart,
  decryptWithPlug,
  enigmaOrderTable,
  lettersToCodes,
  plugFromPairs,
  scoreStarts,
  stageOneTop,
  type ClimbResult,
  type PlugPair,
  type StageOneCandidate,
  type WindowCodes,
} from "../../../engine/enigma-search";
import { seededRandom } from "../../../engine/rng";
import { loadQuadgrams } from "../../substitution/quadgrams";

export interface EnigmaStagedSearchParams {
  readonly ciphertext: string;
  // Seeds the climb's random boards. The same seed gives the same run.
  readonly seed: number;
  // The committed quadgram table and its meta record, passed in by the caller.
  readonly binary: Uint8Array;
  readonly meta: unknown;
  // The most plugboard pairs stage 2 may climb to, from 0 to ENIGMA_PLUG_CAP. Default ENIGMA_PLUG_CAP.
  readonly cap?: number;
}

// One accepted board of the best restart, in the order the climb reached it. The first is the start board.
export interface EnigmaReplayStep {
  pairs: string;
  score: number;
}

// The best score of one climb restart, after that restart, for the score curve. Restart counts from 1.
export interface EnigmaRestartScore {
  candidate: number;
  restart: number;
  score: number;
}

export interface EnigmaSearchRefusal {
  status: "refused";
  reason: "empty" | "too-long";
  message: string;
}

export interface EnigmaSearchCandidate {
  // Rank in stage 1, from 1.
  rank: number;
  order: string;
  window: string;
  stageOneScore: number;
  // The plugboard pairs stage 2 found, canonical, for example "AB CD". Empty when none were found.
  pairs: string;
  stageTwoScore: number;
}

export interface EnigmaSearchResult {
  status: "done";
  letters: number;
  // The 20 stage 2 candidates in rank order.
  candidates: EnigmaSearchCandidate[];
  best: {
    rank: number;
    order: string;
    window: string;
    rings: "AAA";
    pairs: string;
    score: number;
  };
  // The whole ciphertext decrypted with the best settings.
  plaintext: string;
  // The plugboard cap the search used.
  cap: number;
  // The boards of the best restart, from its start board to its final board.
  replay: EnigmaReplayStep[];
  // Every restart of every candidate, in the order they ran.
  restarts: EnigmaRestartScore[];
}

const STAGE_ONE_CHUNK = 2048;
// Progress counts stage 1 orders and stage 2 candidates. Restarts are reported but not counted.
const PROGRESS_TOTAL = ORDERS.length + ENIGMA_STAGE_ONE_KEEP;

function progress(
  done: number,
  label: string,
  snapshot: unknown,
): AttackProgress {
  return { done, total: PROGRESS_TOTAL, label, snapshot };
}

function letterOf(code: number): string {
  return String.fromCharCode(65 + code);
}

function orderLabel(order: EnigmaOrder): string {
  return order.join(" ");
}

function windowLabel(window: WindowCodes): string {
  return window.map(letterOf).join("");
}

// Pairs as canonical text: each pair low letter first, and the pairs sorted, for example "AB CD".
function pairsLabel(pairs: readonly PlugPair[]): string {
  const canonical: PlugPair[] = pairs.map(([a, b]): PlugPair =>
    a < b ? [a, b] : [b, a],
  );
  canonical.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return canonical.map(([a, b]) => `${letterOf(a)}${letterOf(b)}`).join(" ");
}

function refusal(
  reason: EnigmaSearchRefusal["reason"],
  message: string,
): EnigmaSearchRefusal {
  return { status: "refused", reason, message };
}

// The staged search. The ciphertext is read as letters only. Empty input and input over the letter limit are
// refused before any work starts, so the job yields nothing for them.
export function* enigmaStagedSearchJob(
  params: EnigmaStagedSearchParams,
): AttackRun<EnigmaSearchResult | EnigmaSearchRefusal> {
  const letters = enigmaLetters(params.ciphertext);
  if (letters.length === 0) {
    return refusal("empty", "Enter ciphertext first. Nothing to search.");
  }
  if (letters.length > ENIGMA_SEARCH_LETTER_LIMIT) {
    return refusal(
      "too-long",
      `The search takes up to ${ENIGMA_SEARCH_LETTER_LIMIT} letters. Shorten the text.`,
    );
  }
  const cipher = lettersToCodes(letters);
  // A table that cannot be used throws here, and the harness reports it as an error.
  const score = loadQuadgrams(params.binary, params.meta);

  // Stage 1: every order, then every window start in chunks, so the run yields often.
  const scores = new Float64Array(ORDERS.length * ENIGMA_STARTS);
  for (let orderIndex = 0; orderIndex < ORDERS.length; orderIndex++) {
    const order = ORDERS[orderIndex];
    if (order === undefined) continue;
    const table = enigmaOrderTable(order);
    const base = orderIndex * ENIGMA_STARTS;
    for (let from = 0; from < ENIGMA_STARTS; from += STAGE_ONE_CHUNK) {
      const to = Math.min(from + STAGE_ONE_CHUNK, ENIGMA_STARTS);
      scoreStarts(table, order, cipher, from, to, scores, base);
      yield progress(
        orderIndex,
        `Stage 1: order ${orderIndex + 1} of ${ORDERS.length}.`,
        { stage: 1, order: orderLabel(order), orderIndex },
      );
    }
  }

  const top = stageOneTop(scores, ENIGMA_STAGE_ONE_KEEP);

  // Stage 2: the plugboard climb of each candidate, in rank order.
  const candidates: EnigmaSearchCandidate[] = [];
  let best: {
    rank: number;
    entry: StageOneCandidate;
    climb: ClimbResult;
    replay: EnigmaReplayStep[];
  } | null = null;
  const cap = clampCap(params.cap);
  const restartLog: EnigmaRestartScore[] = [];

  for (let rank = 1; rank <= top.length; rank++) {
    const entry = top[rank - 1];
    if (entry === undefined) continue;
    // One generator per candidate, so the same seed and rank always give the same boards. Two seeds can share a
    // stream at different ranks (seed 2026 at rank 2 and seed 2027 at rank 1). The job uses one fixed seed, so this
    // does not arise here, and the seed is kept: changing it would change the measured results.
    const rng = seededRandom(params.seed + rank);
    let candidateClimb: ClimbResult = { pairs: [], score: -Infinity };
    let candidateReplay: EnigmaReplayStep[] = [];
    for (let restart = 0; restart < ENIGMA_RESTARTS; restart++) {
      const boards: EnigmaReplayStep[] = [];
      const result = climbRestart(
        cipher,
        entry.order,
        entry.window,
        cap,
        score,
        rng,
        restart,
        (pairs, boardScore) =>
          boards.push({ pairs: pairsLabel(pairs), score: boardScore }),
      );
      if (result.score > candidateClimb.score) {
        candidateClimb = result;
        candidateReplay = boards;
      }
      restartLog.push({
        candidate: rank,
        restart: restart + 1,
        score: candidateClimb.score,
      });
      yield progress(
        ORDERS.length + rank - 1,
        `Stage 2: candidate ${rank} of ${top.length}, restart ${restart + 1} of ${ENIGMA_RESTARTS}.`,
        {
          stage: 2,
          candidate: rank,
          restart: restart + 1,
          bestScore: candidateClimb.score,
        },
      );
    }
    candidates.push({
      rank,
      order: orderLabel(entry.order),
      window: windowLabel(entry.window),
      stageOneScore: entry.score,
      pairs: pairsLabel(candidateClimb.pairs),
      stageTwoScore: candidateClimb.score,
    });
    if (best === null || candidateClimb.score > best.climb.score) {
      best = {
        rank,
        entry,
        climb: candidateClimb,
        replay: candidateReplay,
      };
    }
    yield progress(
      ORDERS.length + rank,
      `Stage 2: ${rank} of ${top.length} candidates tried.`,
      { stage: 2, candidate: rank, candidatesTried: rank },
    );
  }

  if (best === null) {
    throw new RangeError("stage 1 produced no candidates to climb");
  }
  const { entry: winner, climb: winningClimb, replay } = best;
  const plaintext = decryptWithPlug(
    cipher,
    winner.order,
    winner.window,
    plugFromPairs(winningClimb.pairs),
  );
  return {
    status: "done",
    letters: letters.length,
    candidates,
    best: {
      rank: best.rank,
      order: orderLabel(winner.order),
      window: windowLabel(winner.window),
      rings: "AAA",
      pairs: pairsLabel(winningClimb.pairs),
      score: winningClimb.score,
    },
    plaintext: Array.from(plaintext, letterOf).join(""),
    cap,
    replay,
    restarts: restartLog,
  };
}

// The cap as a whole number from 0 to ENIGMA_PLUG_CAP. A missing cap is the engine's cap.
export function clampCap(cap: number | undefined): number {
  if (cap === undefined || !Number.isFinite(cap)) return ENIGMA_PLUG_CAP;
  return Math.min(ENIGMA_PLUG_CAP, Math.max(0, Math.floor(cap)));
}
