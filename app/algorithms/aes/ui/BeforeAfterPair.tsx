import type { ReactNode } from "react";
import { Icon } from "../../../ui/Icon";
import {
  ROLE_MARKER,
  StateGrid,
  type CellNote,
  type StateGridCell,
  type StateGridRole,
} from "../../../ui/views/StateGrid";
import type { AfterGridControl } from "./byteSelection";
import "./aes.css";

export type PairSide = "before" | "after";

// What the learner's byte selection does to one picture (PLAY-04). The picture draws it and never reads
// the trace: the dependency view computes the cells and passes them in.
export interface PictureSelection {
  // The Before cells the learner's byte came from, one step back. Drawn with the could-affect outline.
  couldAffect: readonly number[];
  // The pinned After cell, or null.
  pinned: number | null;
  // The cells this step writes. The After grid marks them as changed.
  changed: readonly number[];
  // The After grid's control. Absent, the After grid is read-only.
  afterControl: AfterGridControl | undefined;
}

export const NO_SELECTION: PictureSelection = {
  couldAffect: [],
  pinned: null,
  changed: [],
  afterControl: undefined,
};

export interface BeforeAfterPairProps {
  // The 16 bytes before the operation and after it, in state order. A null or a missing byte is not
  // produced yet, and shows a middle dot.
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  // The operation name, for example SubBytes. The labels read Before SubBytes and After SubBytes.
  opName: string;
  // The round of the step, for the grid's accessible name. Omitted when the picture has no round.
  round?: number;
  // The data role of both grids. Defaults to the intermediate role.
  role?: StateGridRole;
  // What the operation does to the bytes, in one sentence. It sits after the grids and the status line below
  // them, so the learner reads the grids, then where the byte came from, then what the operation does.
  happens?: string;
  // The status line under the grids (where the example byte came from). It sits directly under the grids.
  statusBelow?: ReactNode;
  // The current byte in byte mode, drawn with the accent outline on both grids.
  byteOutline?: number | null;
  // Dependency highlight on the Before grid: the cells the learner's byte came from, one step back.
  couldAffect?: readonly number[];
  // The pinned byte of the After grid, drawn with the dashed outline and the word pinned.
  pinned?: number | null;
  // The bytes this step writes. Only the After grid marks them as changed (UI spec, Cues).
  changed?: readonly number[];
  // Adds the picture's own cell marks, tags and wraps for each side and index.
  annotate?: (side: PairSide, index: number) => CellNote;
  // The After grid's pointer, focus and key control. Absent, the After grid is read-only, so a picture
  // without a selection (or in a test) takes no tab stop.
  afterControl?: AfterGridControl;
}

// The cells of one side. Only the After grid marks changed cells, so the Before grid carries no bold
// weight, no bottom bar and no "changed in this step" name.
function cellsOf(
  side: PairSide,
  values: readonly (number | null | undefined)[],
  changed: ReadonlySet<number>,
  annotate: BeforeAfterPairProps["annotate"],
): StateGridCell[] {
  return Array.from({ length: 16 }, (_, index) => {
    const value = values[index] ?? null;
    const note: CellNote = annotate?.(side, index) ?? {};
    return {
      value,
      changed: side === "after" && value !== null && changed.has(index),
      filler: false,
      tags: note.tags ?? [],
      marked: note.marked === true,
      wraps: note.wraps === true,
    };
  });
}

// The before and after grids of one operation. At a wide enough width they sit side by side with a
// right arrow between them. Narrower, they stack with a down arrow between them. The happens sentence
// follows the Before grid and the arrow, so the reading order is Before, what happens, After (D-42).
// The grids have row and column labels, and each cell shows its byte index.
export function BeforeAfterPair({
  before,
  after,
  opName,
  round,
  role = "state",
  happens,
  statusBelow,
  byteOutline = null,
  couldAffect = [],
  pinned = null,
  changed = [],
  annotate,
  afterControl,
}: BeforeAfterPairProps) {
  // With no values there is nothing to picture, so no grid and no error.
  if (before.length === 0 || after.length === 0) {
    return null;
  }
  const changedSet = new Set(changed);
  const beforeCells = cellsOf("before", before, changedSet, annotate);
  const afterCells = cellsOf("after", after, changedSet, annotate);
  const marker = ROLE_MARKER[role];
  const roundText = round === undefined ? "" : `, round ${round}`;
  return (
    <div className="ba-pair-wrap">
      <div className="ba-pair">
        <section
          className="ba-pair__side ba-pair__side--before"
          data-part="before"
        >
          <div className="ba-pair__head">
            <span className="ba-pair__marker" aria-hidden="true">
              {marker}
            </span>
            <p className="op-stage__name">{`Before ${opName}`}</p>
          </div>
          <StateGrid
            label={`State before ${opName}${roundText}, 4 by 4. Column 0 is the first four bytes.`}
            cells={beforeCells}
            role={role}
            size={48}
            showIndex
            axisLabels
            interactive={false}
            byteOutline={byteOutline}
            couldAffect={couldAffect}
          />
        </section>
        <span className="ba-pair__arrow" aria-hidden="true">
          <span className="ba-pair__arrow-right">
            <Icon name="arrow_forward" />
          </span>
          <span className="ba-pair__arrow-down">
            <Icon name="arrow_downward" />
          </span>
        </span>
        <section
          className="ba-pair__side ba-pair__side--after"
          data-part="after"
        >
          <div className="ba-pair__head">
            <span className="ba-pair__marker" aria-hidden="true">
              {marker}
            </span>
            <p className="op-stage__name">{`After ${opName}`}</p>
          </div>
          <AfterGrid
            label={`State after ${opName}${roundText}, 4 by 4. Column 0 is the first four bytes.`}
            cells={afterCells}
            role={role}
            byteOutline={byteOutline}
            pinned={pinned}
            control={afterControl}
          />
        </section>
      </div>
      {statusBelow !== undefined && statusBelow !== null ? (
        <div className="ba-pair__status">{statusBelow}</div>
      ) : null}
      {happens !== undefined ? (
        <p className="op-stage__happens ba-pair__happens">{happens}</p>
      ) : null}
    </div>
  );
}

// The After grid. With a control it is the interactive grid of the selection: one tab stop, arrow
// keys, click, Enter and Space to pin, and pointer and focus reports. Without one it is read-only.
export function AfterGrid({
  label,
  cells,
  role,
  byteOutline,
  pinned,
  control,
  axisLabels = true,
}: {
  label: string;
  cells: readonly StateGridCell[];
  role: StateGridRole;
  byteOutline: number | null;
  pinned: number | null;
  control: AfterGridControl | undefined;
  // Row and column labels. A picture with its own labels passes false.
  axisLabels?: boolean;
}) {
  if (control === undefined) {
    return (
      <StateGrid
        label={label}
        cells={cells}
        role={role}
        size={48}
        showIndex
        axisLabels={axisLabels}
        interactive={false}
        byteOutline={byteOutline}
      />
    );
  }
  return (
    <StateGrid
      label={label}
      cells={cells}
      role={role}
      size={48}
      showIndex
      axisLabels={axisLabels}
      interactive
      byteOutline={byteOutline}
      pinned={pinned}
      current={control.current}
      onCurrentChange={control.onCurrentChange}
      onActivate={control.onPick}
      onEscape={control.onEscape}
      pointer={{
        onHover: control.onHover,
        onFocusCell: control.onFocusCell,
        onPick: control.onPick,
      }}
    />
  );
}
