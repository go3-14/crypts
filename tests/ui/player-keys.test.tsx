import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { useEffect, useState } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { StateGrid, type StateGridCell } from "../../app/ui/views/StateGrid";
import {
  PlayerProvider,
  usePlayer,
  usePlayerSelector,
} from "../../app/ui/player/PlayerProvider";

const CELLS: readonly StateGridCell[] = Array.from({ length: 16 }, (_, i) => ({
  value: i * 17,
  changed: false,
  filler: false,
}));

// The player's step index and play state, read from its store.
function PlayerState() {
  const index = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  return (
    <p data-testid="player-state">{`index ${index} playing ${playing}`}</p>
  );
}

function readout(): string | null | undefined {
  return document.querySelector('[data-testid="player-state"]')?.textContent;
}

// Buttons outside the grid, so the test drives the store the way a control does.
function Controls() {
  const dispatch = usePlayer((state) => state.dispatch);
  return (
    <div>
      <button type="button" onClick={() => dispatch({ type: "toggle" })}>
        Play
      </button>
      <button type="button" onClick={() => dispatch({ type: "faster" })}>
        Faster
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: "step", delta: 1 })}
      >
        Step
      </button>
    </div>
  );
}

// The state grid with its current cell held in state, as a page does.
function GridHarness({ onEscape }: { onEscape?: () => boolean }) {
  const [current, setCurrent] = useState(0);
  return (
    <StateGrid
      label="Test grid"
      cells={CELLS}
      current={current}
      onCurrentChange={setCurrent}
      onEscape={onEscape}
    />
  );
}

function cellAt(row: number, col: number): HTMLElement {
  const cell =
    document.querySelectorAll<HTMLElement>('[role="gridcell"]')[row * 4 + col];
  if (cell === undefined) {
    throw new Error(`no grid cell at row ${row}, column ${col}`);
  }
  return cell;
}

describe("Escape from a grid", () => {
  test("pauses playback when the grid does not consume it", async () => {
    await render(
      <PlayerProvider lastIndex={5}>
        <Controls />
        <PlayerState />
        <GridHarness onEscape={() => false} />
      </PlayerProvider>,
    );
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(readout).toBe("index 0 playing true");

    cellAt(0, 0).focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(readout).toBe("index 0 playing false");
  });

  test("leaves playback running when the grid consumes it to clear a pin", async () => {
    await render(
      <PlayerProvider lastIndex={5}>
        <Controls />
        <PlayerState />
        <GridHarness onEscape={() => true} />
      </PlayerProvider>,
    );
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(readout).toBe("index 0 playing true");

    cellAt(0, 0).focus();
    await userEvent.keyboard("{Escape}");
    // Give the player a turn to react. It must still be playing.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(readout()).toBe("index 0 playing true");
  });

  test("the other step keys still do not fire inside a grid", async () => {
    await render(
      <PlayerProvider lastIndex={5}>
        <Controls />
        <PlayerState />
        <GridHarness />
        <div data-testid="outside" tabIndex={-1}>
          outside the grid
        </div>
      </PlayerProvider>,
    );
    cellAt(0, 0).focus();
    await userEvent.keyboard("{End}");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(readout()).toBe("index 0 playing false");

    // Control: End outside the grid moves the player to the last step.
    document.querySelector<HTMLElement>('[data-testid="outside"]')?.focus();
    await userEvent.keyboard("{End}");
    await expect.poll(readout).toBe("index 5 playing false");
  });
});

// Counts the renders of each probe, so the test can tell whether a slice change re-rendered it.
const renders = { index: 0, shallow: 0 };

// An effect with no dependencies runs after every commit of the probe, so it counts renders
// without writing to outer state during render.
function IndexProbe() {
  const index = usePlayerSelector((state) => state.index);
  useEffect(() => {
    renders.index += 1;
  });
  return <p data-testid="index-probe">{`index ${index}`}</p>;
}

function ShallowProbe() {
  const slice = usePlayerSelector((state) => ({ playing: state.playing }));
  useEffect(() => {
    renders.shallow += 1;
  });
  return <p data-testid="shallow-probe">{`playing ${slice.playing}`}</p>;
}

describe("usePlayerSelector", () => {
  test("re-renders only when the slice it reads changes", async () => {
    renders.index = 0;
    renders.shallow = 0;
    await render(
      <PlayerProvider lastIndex={5}>
        <Controls />
        <IndexProbe />
        <ShallowProbe />
      </PlayerProvider>,
    );
    const initialIndex = renders.index;
    const initialShallow = renders.shallow;

    // Speed changes neither the index nor the play state, so neither probe re-renders.
    await page.getByRole("button", { name: "Faster" }).click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(renders.index).toBe(initialIndex);
    expect(renders.shallow).toBe(initialShallow);

    // A step changes the index only. The index probe re-renders, the play state probe does not.
    await page.getByRole("button", { name: "Step" }).click();
    await expect
      .element(page.getByTestId("index-probe"))
      .toHaveTextContent("index 1");
    expect(renders.index).toBeGreaterThan(initialIndex);
    expect(renders.shallow).toBe(initialShallow);
  });
});
