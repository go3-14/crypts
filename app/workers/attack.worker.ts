// Module worker entry. It runs one registered attack per start message. The registry is built
// from every algorithm's attacks module, so a new algorithm adds its attacks without edits here.
// This file must not import React or anything from app/ui.
import type { AttackRegistry, AttackRun } from "../attacks/types";
import {
  DEFAULT_HARNESS_OPTIONS,
  runAttackJob,
  type HarnessHooks,
} from "./harness";
import type { FromWorker, StartMessage } from "./protocol";

const modules = import.meta.glob<{ attacks: AttackRegistry }>(
  "../algorithms/*/attacks/index.ts",
  {
    eager: true,
  },
);

const registry: AttackRegistry = {};
for (const mod of Object.values(modules)) {
  Object.assign(registry, mod.attacks);
}

// The slice of the worker global this file uses. Typed by hand so the DOM Window type is not relied on.
interface WorkerScope {
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<StartMessage>) => void) | null;
}

const scope = self as unknown as WorkerScope;

// One channel gives a macrotask yield: the worker can pass control between slices. Each yield
// queues a resolver, and each message on port1 resolves the oldest one.
const channel = new MessageChannel();
const pendingYields: Array<() => void> = [];
channel.port1.onmessage = () => {
  const resolve = pendingYields.shift();
  resolve?.();
};

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    pendingYields.push(resolve);
    channel.port2.postMessage(null);
  });
}

const hooks: HarnessHooks = {
  now: () => performance.now(),
  yieldToEventLoop,
  post: (message) => scope.postMessage(message),
  // Cancel is terminate() on the page side, so the worker never sees a cancel message.
  isCancelled: () => false,
};

scope.onmessage = (event) => {
  const message = event.data;
  if (message.type !== "start") return;

  // Object.hasOwn keeps inherited names such as "toString" out of the lookup. Every own name maps to a
  // factory, so one check covers an unknown name.
  const factory = Object.hasOwn(registry, message.attack)
    ? registry[message.attack]
    : undefined;
  if (factory === undefined) {
    scope.postMessage({
      type: "error",
      jobId: message.jobId,
      message: `unknown attack: ${message.attack}`,
    });
    return;
  }

  let run: AttackRun<unknown>;
  try {
    run = factory(message.params);
  } catch (error) {
    const text = error instanceof Error ? error.message : "unknown error";
    scope.postMessage({ type: "error", jobId: message.jobId, message: text });
    return;
  }
  void runAttackJob(message.jobId, run, hooks, DEFAULT_HARNESS_OPTIONS);
};
