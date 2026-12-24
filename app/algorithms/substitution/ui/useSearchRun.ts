// React hook that owns the substitution search worker and the run state (plan 03-24). The worker is created
// in an effect on mount, so Run never waits for it, and never during render. Stop and a new run terminate
// the worker, because a busy loop cannot read a message; the next run then makes a new one. A message from
// any job other than the current one is dropped, so two runs cannot mix their results.
import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchLock } from "../../../engine/substitution-search";
import type {
  SearchJobMessage,
  SearchStartMessage,
} from "../attacks/searchJob";
import {
  applySearchMessage,
  idleRun,
  startingRun,
  STOP_REASON,
  WORKER_STOPPED_REASON,
  type SearchRun,
} from "../searchRun";

export interface SearchStartInput {
  readonly text: string;
  readonly locks: readonly SearchLock[];
  readonly restarts: number;
  readonly seed: number;
  // Optional. The key the learner used, to be scored for the comparison. Omitted for other runs.
  readonly compareKey?: string;
}

export interface SearchController {
  readonly run: SearchRun;
  readonly start: (input: SearchStartInput) => void;
  // Ends a running search and keeps what it had finished. The learner's input is not touched.
  readonly stop: () => void;
  // Ends a running search and forgets the run. Used when the break text or its source changes.
  readonly clear: () => void;
}

// Creates the module worker, or null when this browser cannot make one. The URL is resolved by the bundler,
// so the worker and the table it reads are built with the page.
function createWorker(): Worker | null {
  try {
    return new Worker(new URL("../attacks/search.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    return null;
  }
}

export function useSearchRun(): SearchController {
  // Starts idle. The unavailable state is set in the mount effect, so the first render is the same on the
  // server and in the browser.
  const [run, setRun] = useState<SearchRun>(() => idleRun());
  const workerRef = useRef<Worker | null>(null);
  const jobRef = useRef(0);
  const nextJobRef = useRef(0);
  const busyRef = useRef(false);
  const unavailableRef = useRef(false);

  const dispose = useCallback(() => {
    const worker = workerRef.current;
    workerRef.current = null;
    worker?.terminate();
  }, []);

  const ensureWorker = useCallback((): Worker | null => {
    if (workerRef.current !== null) return workerRef.current;
    const worker = createWorker();
    if (worker === null) {
      unavailableRef.current = true;
      return null;
    }
    worker.onmessage = (event: MessageEvent<SearchJobMessage>) => {
      const message = event.data;
      if (message.jobId !== jobRef.current) return;
      if (
        message.type === "done" ||
        message.type === "stopped" ||
        message.type === "error"
      ) {
        busyRef.current = false;
        jobRef.current = 0;
      }
      setRun((prev) => applySearchMessage(prev, message));
    };
    worker.onerror = () => {
      // A worker that fails while a run is live ends that run. A failure while idle only drops the worker,
      // so the next Run makes a new one.
      const wasBusy = busyRef.current;
      busyRef.current = false;
      jobRef.current = 0;
      dispose();
      if (wasBusy) {
        setRun((prev) => ({
          ...prev,
          status: "error",
          reason: WORKER_STOPPED_REASON,
        }));
      }
    };
    workerRef.current = worker;
    return worker;
  }, [dispose]);

  useEffect(() => {
    // Availability is known only once the worker has been tried, so this effect records it on mount.
    if (ensureWorker() === null) {
      // oxlint-disable-next-line react/set-state-in-effect -- see the comment above
      setRun(idleRun("unavailable"));
    }
    return () => {
      busyRef.current = false;
      jobRef.current = 0;
      dispose();
    };
  }, [dispose, ensureWorker]);

  const start = useCallback(
    (input: SearchStartInput) => {
      // A busy worker is replaced, so nothing it still holds can reach the new run.
      if (busyRef.current) dispose();
      const worker = ensureWorker();
      if (worker === null) {
        setRun(idleRun("unavailable", input.text));
        return;
      }
      nextJobRef.current += 1;
      const jobId = nextJobRef.current;
      jobRef.current = jobId;
      busyRef.current = true;
      setRun(startingRun(jobId, input.text, input.locks, input.restarts));
      const message: SearchStartMessage = {
        type: "start",
        jobId,
        text: input.text,
        locks: [...input.locks],
        restarts: input.restarts,
        seed: input.seed,
        ...(input.compareKey === undefined
          ? {}
          : { compareKey: input.compareKey }),
      };
      worker.postMessage(message);
    },
    [dispose, ensureWorker],
  );

  const stop = useCallback(() => {
    if (!busyRef.current) return;
    busyRef.current = false;
    jobRef.current = 0;
    dispose();
    setRun((prev) => ({ ...prev, status: "stopped", reason: STOP_REASON }));
  }, [dispose]);

  const clear = useCallback(() => {
    if (busyRef.current) {
      busyRef.current = false;
      jobRef.current = 0;
      dispose();
    }
    setRun(idleRun(unavailableRef.current ? "unavailable" : "idle"));
  }, [dispose]);

  return { run, start, stop, clear };
}
