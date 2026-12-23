import { useMemo, useState } from "react";
import { Player } from "../../ui/player/Player";
import { StateGrid, type StateGridCell } from "../../ui/views/StateGrid";
import type { Step } from "../../trace/types";
import "./ui/aes.css";
import { AES_DEFAULT_EXAMPLE, type AesExample } from "./examples";
import { AES_ENCRYPT_LISTING } from "./listing";
import { buildAesEncryptTrace } from "./trace";

// Names for the grid labels, keyed by the listing id of each operation.
const OPERATION_NAMES: Readonly<Record<string, string>> = {
  load: "Start",
  ark0: "AddRoundKey",
  sub: "SubBytes",
  shift: "ShiftRows",
  mix: "MixColumns",
  ark: "AddRoundKey",
  "sub-last": "SubBytes",
  "shift-last": "ShiftRows",
  "ark-last": "AddRoundKey",
};

// The AES tracer has no tape panes, so the player shows no tape window.
const NO_TAPES: readonly string[] = [];

// Converts an even-length hex string to bytes. Anything else is rejected, never guessed at.
function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-fA-F]{2})*$/.test(hex)) {
    throw new RangeError(`not an even-length hex string: ${hex}`);
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

// The bytes of one grid pane of a step, read as numbers.
function gridBytes(step: Step, paneId: "before" | "after"): number[] {
  const pane = step.panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    throw new Error(`step ${step.id} has no grid pane ${paneId}`);
  }
  return pane.cells.map((cell) => {
    if (typeof cell !== "number") {
      throw new Error(`grid pane ${paneId} has a non-numeric cell`);
    }
    return cell;
  });
}

// The cells of one grid pane. A byte is changed when this step moved it, which the page works out
// from the before and after values of the step. The AES state has no filler bytes.
function gridCells(step: Step, paneId: "before" | "after"): StateGridCell[] {
  const before = gridBytes(step, "before");
  const after = gridBytes(step, "after");
  const shown = paneId === "before" ? before : after;
  return shown.map((value, index) => ({
    value,
    changed: before[index] !== after[index],
    filler: false,
  }));
}

// The round of a step, read from its id: enc/r1/sub is round 1, and the start step is round 0.
function roundOf(step: Step): number {
  const match = /\/r(\d+)\//.exec(step.id);
  return match?.[1] === undefined ? 0 : Number(match[1]);
}

// The grid name for one side of the step, as the UI spec gives it: State after SubBytes, round 1, 4 by 4.
function gridLabel(
  side: "before" | "after",
  name: string,
  round: number,
): string {
  return `State ${side} ${name}, round ${round}, 4 by 4. Column 0 is the first four bytes.`;
}

// The before and after states of the current operation, each a 4 by 4 grid.
function renderStates(step: Step) {
  const name = OPERATION_NAMES[step.line.id] ?? step.line.id;
  const round = roundOf(step);
  return (
    <>
      <StateGrid
        label={gridLabel("before", name, round)}
        cells={gridCells(step, "before")}
      />
      <StateGrid
        label={gridLabel("after", name, round)}
        cells={gridCells(step, "after")}
      />
    </>
  );
}

// The AES encrypt tracer for the Appendix B example. The trace is derived from the example,
// so the page never stores a trace that could go stale.
export default function AesPage() {
  const [example] = useState<AesExample>(AES_DEFAULT_EXAMPLE);
  const trace = useMemo(
    () =>
      buildAesEncryptTrace({
        key: hexToBytes(example.keyHex),
        block: hexToBytes(example.plaintextHex),
      }),
    [example],
  );

  return (
    <section className="aes-page" aria-labelledby="aes-title">
      <h1 id="aes-title" className="heading">
        AES
      </h1>
      <p className="label-muted">{example.source.note}</p>
      <Player
        trace={trace}
        listing={AES_ENCRYPT_LISTING}
        modeLabel="Encrypt"
        keyLength={null}
        tapePaneIds={NO_TAPES}
        outputPaneId="after"
        renderViews={renderStates}
      />
    </section>
  );
}
