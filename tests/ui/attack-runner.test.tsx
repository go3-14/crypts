import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import type { AttackState } from "../../app/workers/useAttack";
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
