// Worker of the timing harness. It runs the product's own search functions, one job at a time, and reports
// the time each part took with performance.now(). It imports product modules only, and makes no request.
import { seededRandom } from "../../app/engine/rng";
import { playfairSearchJob } from "../../app/algorithms/playfair/attacks/searchJob";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  ENIGMA_PLUG_CAP,
  ENIGMA_RESTARTS,
  ENIGMA_STAGE_ONE_KEEP,
  ENIGMA_STARTS,
  ORDERS,
  climbRestart,
  enigmaOrderTable,
  lettersToCodes,
  scoreStarts,
  stageOneTop,
} from "../../app/engine/enigma-search";

interface Tables {
  binary: Uint8Array;
  meta: unknown;
}

let tables: Tables | null = null;

function needTables(): Tables {
  if (tables === null) throw new Error("the quadgram table was not sent");
  return tables;
}

// One Playfair search, run to its end the way the page runs it. The table load is timed on its own first,
// because the page's job loads the table inside the run.
function runPlayfair(job: {
  ciphertext: string;
  scorer: "quadgram" | "digram";
  seed: number;
  budget?: number;
}) {
  let loadMs: number | null = null;
  const sent = job.scorer === "quadgram" ? needTables() : null;
  if (sent !== null) {
    const t0 = performance.now();
    loadQuadgrams(sent.binary, sent.meta);
    loadMs = performance.now() - t0;
  }
  const t1 = performance.now();
  const run = playfairSearchJob({
    ciphertext: job.ciphertext,
    scorer: job.scorer,
    seed: job.seed,
    binary: sent?.binary,
    meta: sent?.meta,
    budget: job.budget,
  });
  let step = run.next();
  while (!step.done) step = run.next();
  const ms = performance.now() - t1;
  return {
    ms,
    loadMs,
    iterations: step.value.iterations,
    score: step.value.score,
  };
}

// Stage 1 at one ciphertext: the sixty output tables (build) and the scoring of the 17,576 starts of each
// order (search), timed apart, then the top candidates selected.
function runStageOne(ciphertext: string) {
  const cipher = lettersToCodes(ciphertext);
  const scores = new Float64Array(ORDERS.length * ENIGMA_STARTS);
  let buildMs = 0;
  let searchMs = 0;
  ORDERS.forEach((order, orderIndex) => {
    const t0 = performance.now();
    const table = enigmaOrderTable(order);
    const t1 = performance.now();
    scoreStarts(
      table,
      order,
      cipher,
      0,
      ENIGMA_STARTS,
      scores,
      orderIndex * ENIGMA_STARTS,
    );
    const t2 = performance.now();
    buildMs += t1 - t0;
    searchMs += t2 - t1;
  });
  const t3 = performance.now();
  const top = stageOneTop(scores, ENIGMA_STAGE_ONE_KEEP);
  return {
    buildMs,
    searchMs,
    topMs: performance.now() - t3,
    candidates: top.length,
  };
}

// Stage 2: the plugboard climb of the top candidates, each with its restarts, in rank order. Stage 1 runs
// first, untimed, to find those candidates. The table load is also untimed.
function runStageTwo(job: {
  ciphertext: string;
  seed: number;
  cap?: number;
  restarts?: number;
  keep?: number;
}) {
  const cap = job.cap ?? ENIGMA_PLUG_CAP;
  const restarts = job.restarts ?? ENIGMA_RESTARTS;
  const keep = job.keep ?? ENIGMA_STAGE_ONE_KEEP;
  const cipher = lettersToCodes(job.ciphertext);
  const scores = new Float64Array(ORDERS.length * ENIGMA_STARTS);
  ORDERS.forEach((order, orderIndex) => {
    scoreStarts(
      enigmaOrderTable(order),
      order,
      cipher,
      0,
      ENIGMA_STARTS,
      scores,
      orderIndex * ENIGMA_STARTS,
    );
  });
  const top = stageOneTop(scores, keep);
  const sent = needTables();
  const score = loadQuadgrams(sent.binary, sent.meta);
  const t0 = performance.now();
  top.forEach((entry, index) => {
    // The same restarts, in the same order, as the page's own job in stageSearch.ts.
    const rng = seededRandom(job.seed + index + 1);
    for (let restart = 0; restart < restarts; restart++) {
      climbRestart(cipher, entry.order, entry.window, cap, score, rng, restart);
    }
  });
  return {
    ms: performance.now() - t0,
    candidates: top.length,
    restarts,
    cap,
  };
}

interface WorkerJob {
  id: number;
  kind: string;
  [key: string]: unknown;
}

self.onmessage = (event: MessageEvent<WorkerJob>) => {
  const message = event.data;
  try {
    let value: unknown;
    if (message.kind === "ping") {
      value = { ready: true };
    } else if (message.kind === "tables") {
      tables = {
        binary: message.binary as Uint8Array,
        meta: message.meta,
      };
      value = { received: true };
    } else if (message.kind === "playfair") {
      value = runPlayfair(message as never);
    } else if (message.kind === "enigma-stage1") {
      value = runStageOne(message.ciphertext as string);
    } else if (message.kind === "enigma-stage2") {
      value = runStageTwo(message as never);
    } else {
      throw new Error(`unknown job kind: ${message.kind}`);
    }
    self.postMessage({ id: message.id, ok: true, value });
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    self.postMessage({ id: message.id, ok: false, error: text });
  }
};
