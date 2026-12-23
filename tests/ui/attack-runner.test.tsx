import { act, useEffect } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { renderToStaticMarkup } from "react-dom/server";
import { HydrationGate } from "../../app/ui/HydrationGate";
import { useAttack, type AttackState } from "../../app/workers/useAttack";
import {
  AttackRunner,
  type AttackMode,
} from "../../app/ui/attacks/AttackRunner";

const MODES: AttackMode[] = [
  {
    id: "ciphertext-only",
    label: "Ciphertext only",
    controls: <p>Searches key lengths 1 to 20.</p>,
  },
  { id: "known-plaintext", label: "Known plaintext", controls: null },
  { id: "brute-force", label: "Brute force", controls: null },
];

function stateWith(partial: Partial<AttackState>): AttackState {
  return {
    status: "idle",
    progress: null,
    result: null,
    message: null,
    ...partial,
  };
}

function hasButton(name: string): boolean {
  return Array.from(document.querySelectorAll("button")).some(
    (button) => button.textContent?.trim() === name,
  );
}

type Overrides = {
  state?: AttackState;
  runnable?: boolean;
  disabledReason?: string | null;
  selectedMode?: string;
  progressUnit?: string;
  onRun?: (mode: string) => void;
  onCancel?: () => void;
};

function Runner({
  state = stateWith({}),
  runnable = true,
  disabledReason = null,
  selectedMode = "ciphertext-only",
  progressUnit,
  onRun = () => {},
  onCancel = () => {},
}: Overrides) {
  return (
    <AttackRunner
      modes={MODES}
      selectedMode={selectedMode}
      onModeChange={() => {}}
      runnable={runnable}
      disabledReason={disabledReason}
      state={state}
      progressUnit={progressUnit}
      onRun={onRun}
      onCancel={onCancel}
    />
  );
}

test("a disabled run shows the reason and disables Run attack", async () => {
  await render(
    <Runner runnable={false} disabledReason="Fix the key to run the attack." />,
  );
  await expect
    .element(page.getByText("Fix the key to run the attack."))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Run attack" }))
    .toBeDisabled();
});

test("a running attack shows progress and Cancel attack, and idle does not", async () => {
  await render(
    <Runner
      state={stateWith({
        status: "running",
        progress: {
          done: 0,
          total: 20,
          label: "Scoring key lengths: 0 of 20",
          snapshot: null,
        },
      })}
    />,
  );
  await expect
    .element(page.getByText("Scoring key lengths: 0 of 20"))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Cancel attack" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Running" }))
    .toBeDisabled();
});

test("Cancel attack is absent while idle", async () => {
  await render(<Runner />);
  expect(hasButton("Cancel attack")).toBe(false);
});

test("a cancelled run keeps its partial count", async () => {
  await render(
    <Runner
      progressUnit="keys tried"
      state={stateWith({
        status: "cancelled",
        progress: {
          done: 1240,
          total: 4000,
          label: "Trying keys",
          snapshot: null,
        },
      })}
    />,
  );
  await expect
    .element(
      page.getByText("Partial. Cancelled after 1,240 of 4,000 keys tried."),
    )
    .toBeVisible();
});

test("an error shows the reason and says the input is unchanged", async () => {
  await render(
    <Runner
      state={stateWith({ status: "error", message: "worker crashed" })}
    />,
  );
  await expect
    .element(
      page.getByText(
        "The attack stopped: worker crashed. Your input is unchanged. Run it again.",
      ),
    )
    .toBeVisible();
});

test("an idle runner shows the empty heading", async () => {
  await render(<Runner />);
  await expect.element(page.getByText("No attack run yet")).toBeVisible();
});

test("Escape inside the runner cancels a running attack once", async () => {
  const onCancel = vi.fn();
  await render(
    <Runner
      state={stateWith({
        status: "running",
        progress: {
          done: 3,
          total: 20,
          label: "Scoring key lengths: 3 of 20",
          snapshot: null,
        },
      })}
      onCancel={onCancel}
    />,
  );
  const cancel = Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === "Cancel attack",
  );
  cancel?.focus();
  await userEvent.keyboard("{Escape}");
  expect(onCancel).toHaveBeenCalledTimes(1);
});

test("Run attack calls onRun with the selected mode id", async () => {
  const onRun = vi.fn();
  await render(<Runner selectedMode="brute-force" onRun={onRun} />);
  await page.getByRole("button", { name: "Run attack" }).click();
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onRun).toHaveBeenCalledWith("brute-force");
});

// Stands in for Worker so the tests can see what the hook creates and posts. Nothing runs in it.
class RecordingWorker {
  static created: RecordingWorker[] = [];
  posted: unknown[] = [];
  terminated = false;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  constructor() {
    RecordingWorker.created.push(this);
  }

  postMessage(message: unknown) {
    this.posted.push(message);
  }

  terminate() {
    this.terminated = true;
  }
}

function firstWorker(): RecordingWorker {
  const worker = RecordingWorker.created[0];
  if (!worker) throw new Error("no worker was created");
  return worker;
}

type AttackApi = ReturnType<typeof useAttack>;

function HookHarness({ onReady }: { onReady: (api: AttackApi) => void }) {
  const api = useAttack();
  useEffect(() => {
    onReady(api);
  }, [api, onReady]);
  return null;
}

async function mountHook(): Promise<{ api: () => AttackApi }> {
  const latest: { current: AttackApi | null } = { current: null };
  await render(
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
  };
}

test("preload creates one worker and posts nothing, and the first start reuses it", async () => {
  RecordingWorker.created = [];
  vi.stubGlobal("Worker", RecordingWorker);
  try {
    const hook = await mountHook();
    expect(RecordingWorker.created).toHaveLength(0);

    act(() => hook.api().preload());
    expect(RecordingWorker.created).toHaveLength(1);
    expect(firstWorker().posted).toHaveLength(0);

    act(() => hook.api().start("ciphertext-only", {}));
    expect(RecordingWorker.created).toHaveLength(1);
    expect(firstWorker().posted).toHaveLength(1);

    act(() => hook.api().reset());
  } finally {
    vi.unstubAllGlobals();
  }
});

test("cancel terminates the running worker, and the next start creates a new one", async () => {
  RecordingWorker.created = [];
  vi.stubGlobal("Worker", RecordingWorker);
  try {
    const hook = await mountHook();
    act(() => hook.api().start("ciphertext-only", {}));
    act(() => hook.api().cancel());
    expect(firstWorker().terminated).toBe(true);

    act(() => hook.api().start("ciphertext-only", {}));
    expect(RecordingWorker.created).toHaveLength(2);

    act(() => hook.api().reset());
  } finally {
    vi.unstubAllGlobals();
  }
});

test("the run button is inside the hydration gate: disabled in the server markup and enabled once mounted", async () => {
  // The page's gate disables the button until hydration, so no early click is lost. The button has no
  // disabled attribute of its own, so it keeps its normal look while the gate is closed.
  const html = renderToStaticMarkup(
    <HydrationGate>
      <Runner />
    </HydrationGate>,
  );
  const runButton = /<button[^>]*>Run attack<\/button>/.exec(html)?.[0] ?? "";
  expect(runButton, "the run button in the server markup").not.toContain(
    "disabled",
  );
  expect(html).toMatch(/<fieldset[^>]*disabled=""/);
  await render(
    <HydrationGate>
      <Runner />
    </HydrationGate>,
  );
  await expect
    .element(page.getByRole("button", { name: "Run attack", exact: true }))
    .toBeEnabled();
});

test("a run button that is disabled for its own reason keeps its disabled look inside a closed gate", () => {
  const html = renderToStaticMarkup(
    <HydrationGate>
      <Runner runnable={false} disabledReason="Enter a valid input first." />
    </HydrationGate>,
  );
  const holder = document.createElement("div");
  holder.innerHTML = html;
  document.body.appendChild(holder);
  try {
    const button = Array.from(holder.querySelectorAll("button")).find(
      (node) => node.textContent === "Run attack",
    );
    expect(button?.hasAttribute("disabled")).toBe(true);
    expect(getComputedStyle(button!).cursor).toBe("not-allowed");
  } finally {
    holder.remove();
  }
});
