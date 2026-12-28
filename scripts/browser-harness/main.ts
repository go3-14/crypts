// Page script of the timing harness. It starts one worker, posts one job at a time to it, and reports
// performance.now() around each job. The identification analysis runs on this page's own thread, because
// that is where the page runs it (timing.json decides whether it moves to a worker).
import { analyseText } from "../../app/lab/identify/analyse";

interface JobReply {
  totalMs: number;
  reply: unknown;
}

declare global {
  interface Window {
    __ready: boolean;
    setTables(binaryBase64: string, metaJson: string): Promise<void>;
    runJob(job: Record<string, unknown>): Promise<JobReply>;
    runIdentify(text: string): { ms: number; letters: number };
  }
}

const worker = new Worker(new URL("./worker.ts", import.meta.url), {
  type: "module",
});

interface Pending {
  resolve: (value: JobReply) => void;
  reject: (error: Error) => void;
  start: number;
}

const pending = new Map<number, Pending>();
let nextId = 1;

worker.onmessage = (event: MessageEvent) => {
  const data = event.data as {
    id: number;
    ok: boolean;
    value?: unknown;
    error?: string;
  };
  const entry = pending.get(data.id);
  if (entry === undefined) return;
  pending.delete(data.id);
  const totalMs = performance.now() - entry.start;
  if (data.ok) {
    entry.resolve({ totalMs, reply: data.value });
  } else {
    entry.reject(new Error(data.error ?? "worker job failed"));
  }
};

worker.onerror = (event: ErrorEvent) => {
  const message = event.message || "worker error";
  for (const id of Array.from(pending.keys())) {
    pending.get(id)?.reject(new Error(message));
    pending.delete(id);
  }
};

function post(
  kind: string,
  fields: Record<string, unknown>,
): Promise<JobReply> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject, start: performance.now() });
    worker.postMessage({ id, kind, ...fields });
  });
}

// The quadgram table is sent once, as base64 text from the driver, and kept in the worker.
function decodeBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

window.setTables = async (binaryBase64: string, metaJson: string) => {
  await post("tables", {
    binary: decodeBase64(binaryBase64),
    meta: JSON.parse(metaJson) as unknown,
  });
};

window.runJob = (job: Record<string, unknown>) => {
  const { kind, ...fields } = job;
  return post(String(kind), fields);
};

window.runIdentify = (text: string) => {
  const t0 = performance.now();
  const analysis = analyseText(text);
  const ms = performance.now() - t0;
  return { ms, letters: analysis.letterCount };
};

post("ping", {}).then(
  () => {
    window.__ready = true;
  },
  (error: Error) => {
    window.__ready = false;
    throw error;
  },
);
