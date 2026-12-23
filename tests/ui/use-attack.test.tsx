import { act, useEffect } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useAttack } from "../../app/workers/useAttack";
import type { StartMessage } from "../../app/workers/protocol";

// Stands in for Worker. A test decides when the worker fails, by calling fail(), and what it
// answers, by calling answer(). Nothing runs in it, so the hook's own handling is what is tested.
class FakeWorker {
  static created: FakeWorker[] = [];
  posted: unknown[] = [];
  terminated = 0;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  constructor() {
    FakeWorker.created.push(this);
  }

  postMessage(message: unknown) {
    this.posted.push(message);
  }

  terminate() {
    this.terminated++;
  }

  // The browser reports a worker that failed to load or crashed through its error event.
  fail() {
    this.onerror?.(new Event("error") as ErrorEvent);
  }

  // Sends a message from the worker to the page.
  answer(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

function workerAt(index: number): FakeWorker {
  const worker = FakeWorker.created[index];
  if (worker === undefined) throw new Error(`no worker number ${index}`);
  return worker;
}

// The job id of the start message that a worker received.
function jobIdOf(worker: FakeWorker): number {
  const message = worker.posted[0] as StartMessage | undefined;
  if (message === undefined) throw new Error("the worker received no start");
  return message.jobId;
}

type AttackApi = ReturnType<typeof useAttack>;

function HookHarness({ onReady }: { onReady: (api: AttackApi) => void }) {
  const api = useAttack();
  useEffect(() => {
    onReady(api);
  }, [api, onReady]);
  return null;
}

async function mountHook(): Promise<{
  api: () => AttackApi;
  unmount: () => Promise<void>;
}> {
  const latest: { current: AttackApi | null } = { current: null };
  const screen = await render(
    <HookHarness
      onReady={(api) => {
        latest.current = api;
      }}
    />,
  );
  return {
    api: () => {
      if (latest.current === null) throw new Error("hook not mounted");
      return latest.current;
    },
    unmount: async () => {
      await screen.unmount();
    },
  };
}

const STOPPED_COPY = "The attack stopped.";

beforeEach(() => {
  FakeWorker.created = [];
  vi.stubGlobal("Worker", FakeWorker);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a preloaded worker that fails before Run is dropped, and the next Run uses a new worker that works", async () => {
  const hook = await mountHook();
  act(() => hook.api().preload());
  expect(FakeWorker.created).toHaveLength(1);

  // The preloaded worker fails to load before the learner has pressed Run.
  act(() => workerAt(0).fail());
  expect(workerAt(0).terminated).toBe(1);
  expect(hook.api().state.status).toBe("idle");
  expect(hook.api().state.message).toBeNull();

  act(() => hook.api().start("ciphertext-only", {}));
  expect(FakeWorker.created).toHaveLength(2);
  expect(workerAt(1).posted).toHaveLength(1);
  expect(hook.api().state.status).toBe("running");

  act(() =>
    workerAt(1).answer({
      type: "done",
      jobId: jobIdOf(workerAt(1)),
      result: { cipherKey: "00" },
    }),
  );
  expect(hook.api().state.status).toBe("done");
  expect(hook.api().state.result).toEqual({ cipherKey: "00" });
  await hook.unmount();
});

test("a preloaded worker that fails before Run, and the new worker that fails too, stop the run with the stopped message", async () => {
  const hook = await mountHook();
  act(() => hook.api().preload());
  act(() => workerAt(0).fail());
  expect(hook.api().state.status).toBe("idle");

  act(() => hook.api().start("ciphertext-only", {}));
  expect(FakeWorker.created).toHaveLength(2);
  act(() => workerAt(1).fail());

  expect(hook.api().state.status).toBe("error");
  expect(hook.api().state.message).toBe(STOPPED_COPY);
  expect(workerAt(1).terminated).toBe(1);
  await hook.unmount();
});

test("a worker that fails after Run has started stops the run with the stopped message", async () => {
  const hook = await mountHook();
  act(() => hook.api().start("ciphertext-only", {}));
  expect(FakeWorker.created).toHaveLength(1);

  act(() => workerAt(0).fail());

  expect(hook.api().state.status).toBe("error");
  expect(hook.api().state.message).toBe(STOPPED_COPY);
  expect(workerAt(0).terminated).toBe(1);
  await hook.unmount();
});

test("unmounting after a dropped preloaded worker ends with no second terminate, and a late error from it is ignored", async () => {
  const hook = await mountHook();
  act(() => hook.api().preload());
  act(() => workerAt(0).fail());
  expect(workerAt(0).terminated).toBe(1);

  await hook.unmount();
  expect(() => act(() => workerAt(0).fail())).not.toThrow();
  expect(workerAt(0).terminated).toBe(1);
  expect(FakeWorker.created).toHaveLength(1);
});
