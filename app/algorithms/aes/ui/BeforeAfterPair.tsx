import { Icon } from "../../../ui/Icon";
import {
  ROLE_MARKER,
  StateGrid,
  type CellNote,
  type StateGridCell,
  type StateGridRole,
} from "../../../ui/views/StateGrid";
import "./aes.css";

export type PairSide = "before" | "after";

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
  // What the operation does to the bytes, in one sentence. It sits between the two grids in reading order.
  happens?: string;
  // The current byte in byte mode, drawn with the accent outline.
  byteOutline?: number | null;
  // Dependency highlight on the before grid: the cells that could affect the shown byte, and the pin.
  couldAffect?: readonly number[];
  pinned?: number | null;
  // Adds the picture's own cell marks, tags and wraps for each side and index.
  annotate?: (side: PairSide, index: number) => CellNote;
  // Pictures are read-only by default and take no tab stop. A grid that handles keys passes true.
  interactive?: boolean;
}

// "Changed" belongs to the After grid only: it names what the step changed. The Before grid never
// shows it, so its cells carry no bold weight, no bottom bar and no "changed in this step" name.
function cellsOf(
  side: PairSide,
  values: readonly (number | null | undefined)[],
  other: readonly (number | null | undefined)[],
  annotate: BeforeAfterPairProps["annotate"],
): StateGridCell[] {
  return Array.from({ length: 16 }, (_, index) => {
    const value = values[index] ?? null;
    const note: CellNote = annotate?.(side, index) ?? {};
    return {
      value,
      changed:
        side === "after" && value !== null && value !== (other[index] ?? null),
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
  byteOutline = null,
  couldAffect = [],
  pinned = null,
  annotate,
  interactive = false,
}: BeforeAfterPairProps) {
  // With no values there is nothing to picture, so no grid and no error.
  if (before.length === 0 || after.length === 0) {
    return null;
  }
  const beforeCells = cellsOf("before", before, after, annotate);
  const afterCells = cellsOf("after", after, before, annotate);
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
            interactive={interactive}
            byteOutline={byteOutline}
            couldAffect={couldAffect}
            pinned={pinned}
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
        {happens !== undefined ? (
          <p className="op-stage__happens ba-pair__happens">{happens}</p>
        ) : null}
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
          <StateGrid
            label={`State after ${opName}${roundText}, 4 by 4. Column 0 is the first four bytes.`}
            cells={afterCells}
            role={role}
            size={48}
            showIndex
            axisLabels
            interactive={interactive}
            byteOutline={byteOutline}
          />
        </section>
      </div>
    </div>
  );
}
