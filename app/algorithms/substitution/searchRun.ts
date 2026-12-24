// The state of one substitution search run, and how the worker's messages change it (plan 03-24). Pure: no
// React, no DOM and no worker globals, so the reducer is tested in Node. The page keeps this state, so the
// results panel (plan 03-25) reads the restarts and the live points from the page, not from the worker.
import type {
  RestartResult,
  SearchLock,
} from "../../engine/substitution-search";
import type { SearchJobMessage } from "./attacks/searchJob";

export type SearchStatus =
  | "idle"
  | "loading"
  | "running"
  | "finished"
  | "stopped"
  | "error"
  | "unavailable";

// One live point of the score curve: the swaps tried across the run so far, and the running restart's score.
// The curve (plan 03-25) is drawn from these, never from the best score, which never falls.
export interface SearchPoint {
  readonly swaps: number;
  readonly score: number;
  readonly restart: number;
}

export interface SearchProgressState {
  readonly restart: number;
  readonly restarts: number;
  readonly swapsDone: number;
  readonly currentScore: number;
  readonly bestKey: string;
  readonly bestScore: number;
}

export interface SearchFinished {
  readonly bestCandidate: { key: string; score: number; restart: number };
  readonly restarts: number;
  readonly totalLetters: number;
  readonly scoredLetters: number;
  readonly truncated: boolean;
  // The key the learner used and its score over the scored letters. Null when the run made no comparison.
  readonly compareKey: string | null;
  readonly compareScore: number | null;
}

export interface SearchRun {
  readonly status: SearchStatus;
  // The job this state belongs to. Zero when no run has started.
  readonly jobId: number;
  // The ciphertext and locks the run used, so a result is always read with the text it came from.
  readonly text: string;
  readonly locks: readonly SearchLock[];
  readonly requestedRestarts: number;
  readonly progress: SearchProgressState | null;
  // Finished restarts, in order. Each keeps its seed, start key, start score, accepted swaps and final score.
  readonly restarts: readonly RestartResult[];
  readonly points: readonly SearchPoint[];
  readonly finished: SearchFinished | null;
  // Why the run stopped or failed, in words that fit "The search stopped: {reason}." Null otherwise.
  readonly reason: string | null;
}

export const UNAVAILABLE_REASON =
  "This browser cannot run the attack in the background. The visuals still work.";
export const STOP_REASON = "Stop was pressed";
export const LOAD_REASON = "the quadgram table could not be loaded";
export const WORKER_STOPPED_REASON =
  "the background worker stopped unexpectedly";

export function idleRun(status: SearchStatus = "idle", text = ""): SearchRun {
  return {
    status,
    jobId: 0,
    text,
    locks: [],
    requestedRestarts: 0,
    progress: null,
    restarts: [],
    points: [],
    finished: null,
    reason: status === "unavailable" ? UNAVAILABLE_REASON : null,
  };
}

// The run state for a job that has just been sent to the worker.
export function startingRun(
  jobId: number,
  text: string,
  locks: readonly SearchLock[],
  requestedRestarts: number,
): SearchRun {
  return { ...idleRun("loading", text), jobId, locks, requestedRestarts };
}

// The reason a worker error gives, in the words the stopped copy takes.
function errorReason(
  kind: "load" | "input" | "internal",
  message: string,
): string {
  if (kind === "load") return LOAD_REASON;
  return message;
}

// Applies one message from the worker. A message for another job than run.jobId is ignored, so a run that
// was stopped or replaced cannot change the state of the run that replaced it.
export function applySearchMessage(
  run: SearchRun,
  message: SearchJobMessage,
): SearchRun {
  if (message.jobId !== run.jobId) return run;
  switch (message.type) {
    case "progress":
      return {
        ...run,
        status: "running",
        progress: {
          restart: message.restart,
          restarts: message.restarts,
          swapsDone: message.swapsDone,
          currentScore: message.currentScore,
          bestKey: message.bestKey,
          bestScore: message.bestScore,
        },
        points: [
          ...run.points,
          {
            swaps: message.swapsDone,
            score: message.currentScore,
            restart: message.restart,
          },
        ],
      };
    case "restart":
      return { ...run, restarts: [...run.restarts, message.result] };
    case "done":
      return {
        ...run,
        status: "finished",
        finished: {
          bestCandidate: message.bestCandidate,
          restarts: message.restarts,
          totalLetters: message.totalLetters,
          scoredLetters: message.scoredLetters,
          truncated: message.truncated,
          compareKey: message.compareKey,
          compareScore: message.compareScore,
        },
        reason: null,
      };
    case "stopped":
      return { ...run, status: "stopped", reason: STOP_REASON };
    case "error":
      return {
        ...run,
        status: "error",
        reason: errorReason(message.kind, message.message),
      };
  }
}

// Total swaps tried over the finished restarts. The finished label reads it.
export function totalSwaps(restarts: readonly RestartResult[]): number {
  return restarts.reduce((sum, restart) => sum + restart.swapsTried, 0);
}

// Whether a run is using the worker now, so Run is disabled and Stop is offered.
export function isBusy(status: SearchStatus): boolean {
  return status === "loading" || status === "running";
}
