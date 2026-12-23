// React hook that owns one module worker per run. The worker is created inside start, or earlier by
// preload from an effect, never during render. Cancel terminates the worker, because a busy loop
// cannot read a message.
import { useCallback, useEffect, useRef, useState } from "react";
import type { FromWorker, StartMessage } from "./protocol";

export type AttackStatus =
  "idle" | "running" | "done" | "cancelled" | "error" | "unsupported";

export interface AttackProgressState {
  done: number;
  total: number;
  label: string;
  snapshot: unknown;
}

export interface AttackState {
  status: AttackStatus;
  progress: AttackProgressState | null;
  result: unknown;
  message: string | null;
}

const INITIAL_STATE: AttackState = {
  status: "idle",
  progress: null,
  result: null,
  message: null,
};
const UNSUPPORTED_COPY =
  "This browser cannot run the attack in the background. The visuals still work.";
const STOPPED_COPY = "The attack stopped.";

export function useAttack(): {
  state: AttackState;
  preload: () => void;
  start: (attack: string, params: unknown) => void;
  cancel: () => void;
  reset: () => void;
} {
  const [state, setState] = useState<AttackState>(INITIAL_STATE);
  const workerRef = useRef<Worker | null>(null);
  // True while the stored worker was made by preload and has not yet run a job.
  const preloadedRef = useRef(false);
  // Counts every run and every cancel, so messages from an earlier job are recognised and ignored.
  const jobIdRef = useRef(0);

  const terminate = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    preloadedRef.current = false;
  }, []);

  // Both handlers are attached here, when the worker is made, so a failure that comes before any run
  // is seen too. A preloaded worker can fail to load while the learner has not pressed Run. That
  // failure is not shown: the worker is dropped, and the next start makes a new one. A failure after
  // a run has started stops the run with STOPPED_COPY. Messages from an older job are ignored.
  const createWorker = useCallback((): Worker => {
    const worker = new Worker(new URL("./attack.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      const message = event.data;
      if (message.jobId !== jobIdRef.current) return;
      switch (message.type) {
        case "progress":
          setState((prev) => ({
            ...prev,
            status: "running",
            progress: {
              done: message.done,
              total: message.total,
              label: message.label,
              snapshot: message.snapshot,
            },
          }));
          return;
        case "done":
          terminate();
          setState((prev) => ({
            ...prev,
            status: "done",
            result: message.result,
            message: null,
          }));
          return;
        case "error":
          terminate();
          setState((prev) => ({
            ...prev,
            status: "error",
            message: message.message,
          }));
          return;
      }
    };
    worker.onerror = () => {
      if (workerRef.current !== worker) return;
      if (preloadedRef.current) {
        worker.terminate();
        workerRef.current = null;
        preloadedRef.current = false;
        return;
      }
      terminate();
      setState((prev) => ({
        ...prev,
        status: "error",
        message: STOPPED_COPY,
      }));
    };
    return worker;
  }, [terminate]);

  // Creates the worker before the first run, so Run does not wait for the module to load. It posts
  // nothing and starts nothing. A page calls it from an effect, never during render.
  const preload = useCallback(() => {
    if (typeof Worker === "undefined" || workerRef.current !== null) return;
    try {
      workerRef.current = createWorker();
      preloadedRef.current = true;
    } catch {
      // start reports the unsupported state when it runs.
    }
  }, [createWorker]);

  const start = useCallback(
    (attack: string, params: unknown) => {
      if (typeof Worker === "undefined") {
        setState({
          status: "unsupported",
          progress: null,
          result: null,
          message: UNSUPPORTED_COPY,
        });
        return;
      }

      let worker: Worker;
      if (workerRef.current !== null && preloadedRef.current) {
        // The preloaded worker has run nothing yet, so this run reuses it.
        worker = workerRef.current;
        preloadedRef.current = false;
      } else {
        terminate();
        try {
          worker = createWorker();
        } catch {
          setState({
            status: "unsupported",
            progress: null,
            result: null,
            message: UNSUPPORTED_COPY,
          });
          return;
        }
      }
      workerRef.current = worker;
      jobIdRef.current += 1;
      const jobId = jobIdRef.current;

      setState({
        status: "running",
        progress: null,
        result: null,
        message: null,
      });
      const startMessage: StartMessage = {
        type: "start",
        jobId,
        attack,
        params,
      };
      worker.postMessage(startMessage);
    },
    [terminate, createWorker],
  );

  const cancel = useCallback(() => {
    // A preloaded worker has no run to cancel, so it is left in place for the next start.
    if (workerRef.current === null || preloadedRef.current) return;
    terminate();
    // Bumping the id makes any message still in flight from the cancelled job get ignored.
    jobIdRef.current += 1;
    // The last progress snapshot is kept, so the partial result can still be shown.
    setState((prev) => ({ ...prev, status: "cancelled", message: null }));
  }, [terminate]);

  // Returns to idle: stops any run and drops its state, so a result for an old input is never shown.
  const reset = useCallback(() => {
    terminate();
    jobIdRef.current += 1;
    setState(INITIAL_STATE);
  }, [terminate]);

  // Unmounting terminates the running worker, so a closed page cannot keep an attack alive.
  useEffect(() => {
    return () => terminate();
  }, [terminate]);

  return { state, preload, start, cancel, reset };
}
