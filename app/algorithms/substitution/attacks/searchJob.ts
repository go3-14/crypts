// The language-score search job for the substitution page (plan 03-24). It runs the engine's restarts with
// a score function and turns what happens into plain messages. The search worker calls it after it has
// loaded the quadgram table, and the tests call it with a fake clock. Pure: no DOM types, no React and no
// worker globals, so the throttle, the stop and the error paths are checked in Node.
import {
  prepareText,
  runRestarts,
  scoreKey,
  SearchError,
  type RestartResult,
  type ScoreFn,
  type SearchLock,
  type SearchProgress,
} from "../../../engine/substitution-search";
import { validateKey } from "../../../engine/substitution";

// Progress is posted at most once per window, so the page gets about 13 messages a second at most
// (research: 10 to 20 a second). The engine's own snapshots come every 500 evaluations.
export const PROGRESS_INTERVAL_MS = 75;

// What the page sends to start a run. The text is the ciphertext the break uses, never a key.
export interface SearchStartMessage {
  readonly type: "start";
  readonly jobId: number;
  readonly text: string;
  readonly locks: readonly SearchLock[];
  readonly restarts: number;
  readonly seed: number;
  // Optional. A key the learner used, scored by the worker for the same letters the search scored, so the
  // page can compare the search's best key with it. Absent for a run that makes no comparison.
  readonly compareKey?: string;
}

export interface SearchJobParams {
  readonly text: string;
  readonly locks: readonly SearchLock[];
  readonly restarts: number;
  readonly seed: number;
  readonly compareKey?: string;
}

export type SearchErrorKind = "load" | "input" | "internal";

// Everything the worker posts. Every message carries the jobId, so the page can drop a message from a run
// it has already stopped or replaced. A stopped or finished run posts exactly one closing message.
export type SearchJobMessage =
  | {
      readonly type: "progress";
      readonly jobId: number;
      readonly restart: number;
      readonly restarts: number;
      // Swaps tried across the whole run so far, for the x axis of the score curve.
      readonly swapsDone: number;
      // The running restart's best score. It falls when a new restart begins.
      readonly currentScore: number;
      readonly bestKey: string;
      readonly bestScore: number;
    }
  | {
      readonly type: "restart";
      readonly jobId: number;
      readonly result: RestartResult;
    }
  | {
      readonly type: "done";
      readonly jobId: number;
      readonly bestCandidate: { key: string; score: number; restart: number };
      readonly restarts: number;
      readonly totalLetters: number;
      readonly scoredLetters: number;
      readonly truncated: boolean;
      // The compare key as the job accepted it, and its score over the scored letters. Both are null when no
      // valid compare key was sent.
      readonly compareKey: string | null;
      readonly compareScore: number | null;
    }
  | {
      readonly type: "stopped";
      readonly jobId: number;
      readonly reason: "stop-pressed";
      readonly restartsDone: number;
    }
  | {
      readonly type: "error";
      readonly jobId: number;
      readonly kind: SearchErrorKind;
      readonly message: string;
    };

export interface SearchJobHooks {
  // A clock in milliseconds. The worker passes performance.now(); tests pass a fake.
  now(): number;
  post(message: SearchJobMessage): void;
  // Checked at each engine snapshot. The worker never sees a cancel message, so it always returns false
  // there, and the page stops a run with terminate(). Tests use it to check the stop path.
  isCancelled(): boolean;
}

// Thrown from inside the engine's progress callback to unwind a stopped run. Only this job catches it.
class StopSignal extends Error {}

// Runs one search and posts its messages. It never throws: a failure is posted as an error message, so the
// worker's message handler stays simple. Restarts already finished are reported before a stop, so the page
// keeps them.
export function runSearchJob(
  jobId: number,
  params: SearchJobParams,
  scoreFn: ScoreFn,
  hooks: SearchJobHooks,
): void {
  let lastPost = Number.NEGATIVE_INFINITY;
  let swapsBeforeRestart = 0;
  let restartsDone = 0;
  try {
    const result = runRestarts(params.text, scoreFn, {
      seed: params.seed,
      restarts: params.restarts,
      locks: params.locks,
      onProgress: (progress: SearchProgress) => {
        if (hooks.isCancelled()) throw new StopSignal();
        const now = hooks.now();
        if (now - lastPost < PROGRESS_INTERVAL_MS) return;
        lastPost = now;
        hooks.post({
          type: "progress",
          jobId,
          restart: progress.restart,
          restarts: progress.restarts,
          swapsDone: swapsBeforeRestart + progress.swapsTried,
          currentScore: progress.currentScore,
          bestKey: progress.bestKey,
          bestScore: progress.bestScore,
        });
      },
      onRestart: (restart: RestartResult) => {
        swapsBeforeRestart += restart.swapsTried;
        restartsDone += 1;
        hooks.post({ type: "restart", jobId, result: restart });
      },
    });
    // The key the learner used is scored over the same letters as the search: the first 400 letters.
    const compareCheck =
      params.compareKey === undefined ? null : validateKey(params.compareKey);
    const compareKey =
      compareCheck !== null && compareCheck.valid ? compareCheck.key : null;
    const compareScore =
      compareKey === null
        ? null
        : scoreKey(prepareText(params.text).letters, compareKey, scoreFn);
    hooks.post({
      type: "done",
      jobId,
      bestCandidate: result.bestCandidate,
      restarts: result.restarts.length,
      totalLetters: result.totalLetters,
      scoredLetters: result.scoredLetters,
      truncated: result.truncated,
      compareKey,
      compareScore,
    });
  } catch (error) {
    if (error instanceof StopSignal) {
      hooks.post({
        type: "stopped",
        jobId,
        reason: "stop-pressed",
        restartsDone,
      });
      return;
    }
    if (error instanceof SearchError) {
      hooks.post({
        type: "error",
        jobId,
        kind: "input",
        message: error.message,
      });
      return;
    }
    const message = error instanceof Error ? error.message : "unknown error";
    hooks.post({ type: "error", jobId, kind: "internal", message });
  }
}
