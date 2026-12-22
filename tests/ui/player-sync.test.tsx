import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { useMemo } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { vigenereLines } from "../../app/algorithms/vigenere/listing";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import { PseudocodePanel } from "../../app/ui/player/PseudocodePanel";
import { PlayerProvider, usePlayer } from "../../app/ui/player/PlayerProvider";
import { Transport } from "../../app/ui/player/Transport";
import { WorkedStep } from "../../app/ui/player/WorkedStep";
import { TapeView } from "../../app/ui/views/TapeView";
import type { Trace } from "../../app/trace/types";

const DOT = "\u00B7";

// The out tape is the ciphertext for encrypt, so the group is named Ciphertext.
function outTape(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    '[role="group"][aria-label="Ciphertext"]',
  );
  if (element === null) {
    throw new Error("output tape is not rendered");
  }
  return element;
}

function cellText(index: number): string | null {
  return (
    outTape().querySelector(`[data-cell-index="${index}"]`)?.textContent ?? null
  );
}

function lineClasses(id: string): string[] {
  const line = document.querySelector<HTMLElement>(`[data-line-id="${id}"]`);
  if (line === null) {
    throw new Error(`listing line ${id} is not rendered`);
  }
  return Array.from(line.classList);
}

function counterText(): string {
  return (
    document.querySelector<HTMLElement>(".transport__counter")?.textContent ??
    ""
  );
}

function workedStepText(): string | null {
  return (
    document.querySelector<HTMLElement>(".worked-step")?.textContent ?? null
  );
}

// The output tape is the tab stop, so keys sent to it reach the player root.
function focusTape(): void {
  outTape().focus();
}

function Player({
  trace,
  mode,
}: {
  trace: Trace;
  mode: "encrypt" | "decrypt";
}) {
  const index = usePlayer((state) => state.index);
  const step = trace.at(index);
  const out = step.panes.find((pane) => pane.id === "out");
  if (out === undefined || out.kind !== "tape") {
    throw new Error("the step has no output tape");
  }
  const write = step.marks.find(
    (mark) => mark.mark === "write" && mark.ref.pane === "out",
  );
  const currentCell =
    write !== undefined && typeof write.ref.cell === "number"
      ? write.ref.cell
      : null;
  return (
    <>
      <TapeView pane={out} currentCell={currentCell} />
      <PseudocodePanel
        listing={vigenereLines(mode)}
        mainId={step.line.id}
        ranIds={step.ran}
      />
      <WorkedStep formula={step.formula} />
    </>
  );
}

function Harness({
  text,
  mode = "encrypt",
}: {
  text: string;
  mode?: "encrypt" | "decrypt";
}) {
  const trace = useMemo(
    () => buildVigenereTrace({ mode, text, key: "LEMON" }),
    [mode, text],
  );
  return (
    <PlayerProvider lastIndex={trace.length - 1} lineSize={16}>
      <Transport />
      <Player trace={trace} mode={mode} />
    </PlayerProvider>
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("step player on the Vigenere trace", () => {
  test("starts paused at step 0 of 12", async () => {
    await render(<Harness text="ATTACKATDAWN" />);
    await expect.element(page.getByText("Step 0 of 12")).toBeVisible();
    expect(cellText(0)).toBe(DOT);
    expect(workedStepText()).toBeNull();
  });

  test("Step forward updates the counter, the output cell, the marks and the formula together", async () => {
    await render(<Harness text="ATTACKATDAWN" />);
    await page.getByRole("button", { name: "Step forward" }).click();

    await expect.element(page.getByText("Step 1 of 12")).toBeVisible();
    expect(cellText(0)).toBe("L");
    expect(lineClasses("shift")).toContain("pseudocode__line--main");
    for (const id of ["loop", "test", "key", "emit", "advance"]) {
      expect(lineClasses(id)).toContain("pseudocode__line--ran");
    }
    expect(workedStepText()).toContain("11");
  });

  test("Space starts playback, the counter advances, and Space pauses it", async () => {
    await render(<Harness text="ATTACKATDAWN" />);

    // Playback never starts on load.
    await sleep(900);
    expect(counterText()).toBe("Step 0 of 12");

    focusTape();
    await userEvent.keyboard(" ");
    await expect
      .poll(() => counterText(), { timeout: 1500 })
      .not.toBe("Step 0 of 12");

    await userEvent.keyboard(" ");
    const paused = counterText();
    await sleep(1000);
    expect(counterText()).toBe(paused);
  });

  test("End goes to the last step", async () => {
    await render(<Harness text="ATTACKATDAWN" />);
    focusTape();
    await userEvent.keyboard("{End}");
    await expect.element(page.getByText("Step 12 of 12")).toBeVisible();
    expect(cellText(11)).toBe("R");
  });

  test("Escape pauses playback while it runs", async () => {
    await render(<Harness text="ATTACKATDAWN" />);
    focusTape();
    await userEvent.keyboard(" ");
    await expect
      .poll(() => counterText(), { timeout: 1500 })
      .not.toBe("Step 0 of 12");

    await userEvent.keyboard("{Escape}");
    const paused = counterText();
    await sleep(1000);
    expect(counterText()).toBe(paused);
  });

  test("a passed-through space highlights pass-output and has no worked formula", async () => {
    await render(<Harness text="ATTACK AT" />);
    for (let click = 0; click < 7; click++) {
      await page.getByRole("button", { name: "Step forward" }).click();
    }

    await expect.element(page.getByText("Step 7 of 9")).toBeVisible();
    expect(lineClasses("pass-output")).toContain("pseudocode__line--main");
    for (const id of ["loop", "test", "pass-continue"]) {
      expect(lineClasses(id)).toContain("pseudocode__line--ran");
    }
    expect(lineClasses("shift")).not.toContain("pseudocode__line--ran");
    expect(workedStepText()).toBeNull();
  });
});
