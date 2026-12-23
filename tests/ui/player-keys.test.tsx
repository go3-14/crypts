import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { useEffect, useMemo, useState } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { RoundStrip } from "../../app/algorithms/aes/ui/RoundStrip";
import { buildAesEncryptTrace } from "../../app/algorithms/aes/trace";
import { buildAesKeyTrace } from "../../app/algorithms/aes/keyTrace";
import { vigenereLines } from "../../app/algorithms/vigenere/listing";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import { StateGrid, type StateGridCell } from "../../app/ui/views/StateGrid";
import { Player } from "../../app/ui/player/Player";
import {
  PlayerProvider,
  usePlayer,
  usePlayerSelector,
} from "../../app/ui/player/PlayerProvider";
import type { Trace } from "../../app/trace/types";
import { segmentStartsOf } from "../../app/trace/segments";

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

// The round strip beside the step player, as the AES page mounts it: the chips jump the player and
// the current index comes from the store.
function StripHarness({ trace }: { trace: Trace }) {
  const index = usePlayer((state) => state.index);
  const dispatch = usePlayer((state) => state.dispatch);
  return (
    <>
      <RoundStrip
        trace={trace}
        currentIndex={index}
        rounds={10}
        direction="encrypt"
        segmentIdOf={(round) => `r${round}`}
        currentOperation="SubBytes"
        onJump={(target) => dispatch({ type: "jump", index: target })}
        label="Round"
      />
      <div data-testid="outside" tabIndex={-1}>
        outside the strip
      </div>
    </>
  );
}

function chipAt(position: number): HTMLElement {
  const chip =
    document.querySelectorAll<HTMLElement>(".round-strip-chip")[position];
  if (chip === undefined) {
    throw new Error(`no round chip at position ${position}`);
  }
  return chip;
}

describe("step keys inside the round strip", () => {
  test("the step keys do not move the index while focus is on a chip", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    await render(
      <PlayerProvider lastIndex={trace.length - 1}>
        <PlayerState />
        <StripHarness trace={trace} />
      </PlayerProvider>,
    );
    chipAt(0).focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await userEvent.keyboard("{ArrowRight}");
    await userEvent.keyboard("{End}");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(readout()).toBe("index 0 playing false");

    // Control: the same arrow key outside the strip steps the player.
    document.querySelector<HTMLElement>('[data-testid="outside"]')?.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(readout).toBe("index 1 playing false");
  });
});

function VigenereHarness({ text }: { text: string }) {
  const trace = useMemo(
    () => buildVigenereTrace({ mode: "encrypt", text, key: "LEMON" }),
    [text],
  );
  return (
    <Player
      trace={trace}
      listing={vigenereLines("encrypt")}
      modeLabel="Encrypt"
      keyLength={5}
      tapePaneIds={["in", "key", "out"]}
      outputPaneId="out"
      lineSize={16}
      renderViews={() => null}
    />
  );
}

describe("step keys on the Vigenere page", () => {
  test("Shift with the Right arrow moves the player forward one line", async () => {
    await render(<VigenereHarness text="ATTACKATDAWNATTACKATDAWN" />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;
    expect(header()).toBe("Encrypt, step 0 of 24");

    // The tape window is the player's one tab stop, so keys sent to it reach the player.
    document.querySelector<HTMLElement>(".tape-window")?.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect.poll(header).toBe("Encrypt, step 16 of 24");
  });
});

// A player that moves by segment (W-2). The view holds one focusable element that keeps no keys of its
// own, so the keys reach the player the way they do from the picture of a step.
function SegmentHarness({ trace }: { trace: Trace }) {
  return (
    <Player
      trace={trace}
      listing={[]}
      modeLabel="Encrypt"
      keyLength={null}
      tapePaneIds={[]}
      outputPaneId="out"
      shiftBySegment
      renderViews={() => (
        <div className="view-probe" tabIndex={-1}>
          view
        </div>
      )}
    />
  );
}

function focusView() {
  document.querySelector<HTMLElement>(".view-probe")?.focus();
}

describe("Shift with the arrows on a segmented trace (W-2)", () => {
  test("Shift with the Right arrow jumps to the start of the next round, and back", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    const starts = segmentStartsOf(trace.segments);
    const last = trace.length - 1;
    await render(<SegmentHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;
    expect(header()).toBe(`Encrypt, step 0 of ${last}`);

    focusView();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect.poll(header).toBe(`Encrypt, step ${starts[1]} of ${last}`);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect.poll(header).toBe(`Encrypt, step ${starts[2]} of ${last}`);
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expect.poll(header).toBe(`Encrypt, step ${starts[1]} of ${last}`);
  });

  test("Shift with the arrows stays put at the last round and at the first", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });

    const last = trace.length - 1;
    await render(<SegmentHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;

    focusView();
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(header()).toBe(`Encrypt, step 0 of ${last}`);

    await userEvent.keyboard("{End}");
    await expect.poll(header).toBe(`Encrypt, step ${last} of ${last}`);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(header()).toBe(`Encrypt, step ${last} of ${last}`);
  });

  test("the key schedule jumps to the next round key, and skips a round key with no words", async () => {
    // AES-256 round key 1 has no words of its own (a zero-length segment at step 0), so the next
    // round key after round key 0 starts at the first word of round key 2.
    const trace = buildAesKeyTrace(
      Uint8Array.from({ length: 32 }, (_, i) => i),
    );
    const starts = segmentStartsOf(trace.segments);
    expect(starts[1]).toBe(1);
    await render(<SegmentHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;
    focusView();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect.poll(header).toBe(`Encrypt, step 1 of ${trace.length - 1}`);
  });
});

// W-3: the player keys work when focus is on a transport button. Space and Enter stay the button's own.
function TransportHarness({
  trace,
  shiftBySegment = false,
}: {
  trace: Trace;
  shiftBySegment?: boolean;
}) {
  return (
    <Player
      trace={trace}
      listing={[]}
      modeLabel="Encrypt"
      keyLength={null}
      tapePaneIds={[]}
      outputPaneId="out"
      shiftBySegment={shiftBySegment}
      renderViews={() => null}
    />
  );
}

function transportButton(label: string): HTMLElement {
  const button = document.querySelector<HTMLElement>(
    `[data-transport-button][aria-label="${label}"]`,
  );
  if (button === null) throw new Error(`no transport button ${label}`);
  return button;
}

describe("player keys on the transport buttons (W-3)", () => {
  test("Left, Right, Home and End move the player from a focused transport button", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    const last = trace.length - 1;
    await render(<TransportHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;

    transportButton("Step forward").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(header).toBe(`Encrypt, step 1 of ${last}`);
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(header).toBe(`Encrypt, step 2 of ${last}`);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(header).toBe(`Encrypt, step 1 of ${last}`);
    await userEvent.keyboard("{End}");
    await expect.poll(header).toBe(`Encrypt, step ${last} of ${last}`);
    await userEvent.keyboard("{Home}");
    await expect.poll(header).toBe(`Encrypt, step 0 of ${last}`);
  });

  test("Shift with the arrows from a transport button jumps a segment on a segmented trace", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    const starts = segmentStartsOf(trace.segments);
    const last = trace.length - 1;
    await render(<TransportHarness trace={trace} shiftBySegment />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;

    transportButton("Step forward").focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect.poll(header).toBe(`Encrypt, step ${starts[1]} of ${last}`);
  });

  test("Space on a transport button is the button's own click, so it plays once", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    await render(<TransportHarness trace={trace} />);
    transportButton("Play").focus();
    await userEvent.keyboard(" ");
    await expect
      .poll(() => transportButton("Pause").getAttribute("aria-label"))
      .toBe("Pause");
    await userEvent.keyboard(" ");
    await expect
      .poll(() => transportButton("Play").getAttribute("aria-label"))
      .toBe("Play");
  });

  test("the speed select and the step slider keep their own keys", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    await render(<TransportHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;
    document.querySelector<HTMLElement>(".slider-thumb input")?.focus();
    await userEvent.keyboard("{ArrowRight}");
    // One step from the slider, not two: the slider moves the step, and the player does not step again.
    await expect.poll(header).toBe(`Encrypt, step 1 of ${trace.length - 1}`);
  });
});

describe("focus after a picture change (W-3)", () => {
  // A view whose focusable element is replaced by each step, as the S-box table is replaced when the
  // step leaves SubBytes. Its key is the step index, so the element is removed on every step.
  function VanishingFocusHarness({ trace }: { trace: Trace }) {
    return (
      <Player
        trace={trace}
        listing={[]}
        modeLabel="Encrypt"
        keyLength={null}
        tapePaneIds={[]}
        outputPaneId="out"
        renderViews={(_step, index) => (
          // A test view: its focusable element is the one a picture would take focus with.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          <div key={index} className="view-probe" tabIndex={0}>
            picture {index}
          </div>
        )}
      />
    );
  }

  test("a step that removes the focused element moves focus to the player root, and the keys still work", async () => {
    const trace = buildAesEncryptTrace({
      key: Uint8Array.from({ length: 16 }, (_, i) => i),
      block: Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i),
    });
    await render(<VanishingFocusHarness trace={trace} />);
    const header = () =>
      document.querySelector(".player-header > span")?.textContent;
    document.querySelector<HTMLElement>(".view-probe")?.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(header).toBe(`Encrypt, step 1 of ${trace.length - 1}`);
    await expect
      .poll(() => document.activeElement?.classList.contains("player") ?? false)
      .toBe(true);
    expect(document.activeElement).not.toBe(document.body);

    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(header).toBe(`Encrypt, step 2 of ${trace.length - 1}`);
  });
});
