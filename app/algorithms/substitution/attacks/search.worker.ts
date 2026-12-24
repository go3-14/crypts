// Module worker for the substitution search (plan 03-24). It fetches and decodes the quadgram table from
// the same origin, once, on the first start message, then runs one search job per start message. The page
// creates this worker on mount, so Run never waits for the worker itself. Cancel is terminate() on the
// page side, so the worker never reads a cancel message. This file must not import React or app/ui.
import quadgramMeta from "../../../analysis/data/english-quadgrams.meta.json";
import type { ScoreFn } from "../../../engine/substitution-search";
import { loadQuadgrams } from "../quadgrams";
import {
  runSearchJob,
  type SearchJobMessage,
  type SearchStartMessage,
} from "./searchJob";

// The slice of the worker global this file uses. Typed by hand, as attack.worker.ts does.
interface WorkerScope {
  postMessage(message: SearchJobMessage): void;
  onmessage: ((event: { data: unknown }) => void) | null;
}

const scope = globalThis as unknown as WorkerScope;

// The same-origin address of the committed table. Vite emits it as an asset and rewrites this to the
// built path under the base, so the worker fetches it from the site it is served from.
const quadgramUrl = new URL(
  "../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

// The table is shared by every run in this worker. A failed load is forgotten, so the next Run tries again.
let table: Promise<ScoreFn> | null = null;

function loadTable(): Promise<ScoreFn> {
  if (table === null) {
    table = fetch(quadgramUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => loadQuadgrams(new Uint8Array(buffer), quadgramMeta))
      .catch((error: unknown) => {
        table = null;
        throw error;
      });
  }
  return table;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : "unknown error";
}

scope.onmessage = (event) => {
  const message = event.data as SearchStartMessage;
  if (message.type !== "start") return;
  const { jobId, text, locks, restarts, seed, compareKey } = message;
  loadTable().then(
    (scoreFn) => {
      runSearchJob(
        jobId,
        { text, locks, restarts, seed, compareKey },
        scoreFn,
        {
          now: () => performance.now(),
          post: (out) => scope.postMessage(out),
          isCancelled: () => false,
        },
      );
    },
    (error: unknown) => {
      scope.postMessage({
        type: "error",
        jobId,
        kind: "load",
        message: describe(error),
      });
    },
  );
};
