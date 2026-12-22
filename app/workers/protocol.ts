// Typed messages between the page and the attack worker. Every message carries a jobId so the
// page can ignore messages from a cancelled or replaced run.

/** Asks the worker to run one registered attack. */
export interface StartMessage {
  type: "start";
  jobId: number;
  attack: string;
  params: unknown;
}

/**
 * Cancel is terminate, not a message: a busy loop cannot read one. So the page only sends start.
 */
export type ToWorker = StartMessage;

/** Progress from a running job. Plain data only. */
export interface ProgressMessage {
  type: "progress";
  jobId: number;
  done: number;
  total: number;
  label: string;
  snapshot: unknown;
}

/** The final result of a job. Posted once, and nothing follows it. */
export interface DoneMessage {
  type: "done";
  jobId: number;
  result: unknown;
}

/** A failed job. Posted once, and nothing follows it. */
export interface ErrorMessage {
  type: "error";
  jobId: number;
  message: string;
}

/** Everything the worker can post to the page. */
export type FromWorker = ProgressMessage | DoneMessage | ErrorMessage;
