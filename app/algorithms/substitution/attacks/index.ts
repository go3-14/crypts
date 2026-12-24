// Registry entry for the substitution attacks. The attack worker reads this export through
// import.meta.glob, and the id must be unique across folders (plan 03-24, research M-worker merge note).
//
// The page runs the search in search.worker.ts, which streams progress. This entry runs the same job in
// one step, for a caller that passes the table bytes in. It does not stream: the generic harness gets the
// restarts after the run has finished, one progress message each.
import type { AttackRegistry, AttackRun } from "../../../attacks/types";
import { loadQuadgrams } from "../quadgrams";
import { runSearchJob, type SearchJobMessage } from "./searchJob";
import type { SearchLock } from "../../../engine/substitution-search";

export interface LanguageScoreSearchParams {
  readonly text: string;
  readonly locks: readonly SearchLock[];
  readonly restarts: number;
  readonly seed: number;
  readonly binary: Uint8Array;
  readonly meta: unknown;
}

export function* languageScoreSearch(
  params: LanguageScoreSearchParams,
): AttackRun<SearchJobMessage> {
  // A table that cannot be used throws here, and the generic worker reports it as an error.
  const scoreFn = loadQuadgrams(params.binary, params.meta);
  const messages: SearchJobMessage[] = [];
  runSearchJob(
    0,
    {
      text: params.text,
      locks: params.locks,
      restarts: params.restarts,
      seed: params.seed,
    },
    scoreFn,
    {
      now: () => 0,
      post: (message) => messages.push(message),
      isCancelled: () => false,
    },
  );
  let restartsSeen = 0;
  for (const message of messages) {
    if (message.type !== "restart") continue;
    restartsSeen += 1;
    yield {
      done: restartsSeen,
      total: params.restarts,
      label: `Restart ${restartsSeen} of ${params.restarts}`,
      snapshot: {
        bestKey: message.result.bestKey,
        bestScore: message.result.bestScore,
      },
    };
  }
  const last = messages[messages.length - 1];
  if (last === undefined || last.type === "error") {
    throw new Error(last?.type === "error" ? last.message : "no result");
  }
  return last;
}

export const attacks: AttackRegistry = {
  "language-score-search": (params) =>
    languageScoreSearch(params as LanguageScoreSearchParams),
};
