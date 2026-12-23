import "./aes.css";
import "./dependency.css";
import {
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { clampToTrace, segmentAt } from "../../../trace/segments";
import type { Step, Trace } from "../../../trace/types";
import {
  ROLE_MARKER,
  StateGrid,
  type StateGridCell,
} from "../../../ui/views/StateGrid";
import {
  TRACE_BACK_LABELS,
  TRACE_BACK_OPTIONS,
  couldAffectLine,
  operationName,
  paneCells,
  pendingCells,
  reachIndex,
  sourceSentence,
  sourcesOf,
  type TraceBackOption,
} from "../dependencies";
import { AFTER_PANE, BEFORE_PANE } from "../links";

export interface DependencyCardProps {
  trace: Trace;
  // The current step. It is clamped to the trace, so a bad index never reaches a grid.
  index: number;
  // The pinned byte of the after grid, or null when nothing is pinned.
  pinnedCell: number | null;
  // The trace back option. It applies only while a byte is pinned. Hover and focus always use One step.
  option: TraceBackOption;
  onPinChange: (cell: number | null) => void;
  onOptionChange: (option: TraceBackOption) => void;
  // Called on Escape when nothing is pinned, so the page can fall through to its own key (pause).
  // Return true when the page consumed the key.
  onEscape?: () => boolean;
  // During playback the card follows the step, but its polite region does not announce changes.
  playing?: boolean;
}

// The byte index under a pointer or focus event, read from the cell's data-index. Null for any other
// element, so a pointer over a caption or the card text clears the hover.
function cellIndexOf(target: EventTarget | null): number | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const cell = target.closest("[data-index]");
  if (cell === null) {
    return null;
  }
  const value = Number(cell.getAttribute("data-index"));
  return Number.isInteger(value) ? value : null;
}

// The round of a step, from its segment. The start step belongs to round 0 in encrypt and to round Nr
// in decrypt, as the trace's segments say.
function roundOf(trace: Trace, index: number): number {
  const segment = segmentAt(trace.segments, index);
  const match = /^r(\d+)$/.exec(segment?.id ?? "");
  return match?.[1] === undefined ? 0 : Number(match[1]);
}

function writtenCells(step: Step): Set<number> {
  const written = new Set<number>();
  for (const mark of step.marks) {
    if (mark.mark === "write" && typeof mark.ref.cell === "number") {
      written.add(mark.ref.cell);
    }
  }
  return written;
}

// The 16 cells of one pane. Bytes this operation has not written yet are pending (null), and bytes this
// step wrote are marked as changed. Source grids pass no pending or written bytes.
function gridCells(
  step: Step,
  pane: string,
  pending: ReadonlySet<number>,
  written: ReadonlySet<number>,
): StateGridCell[] {
  return paneCells(step, pane).map((value, index) => ({
    value: pending.has(index) ? null : value,
    changed: written.has(index),
    filler: false,
  }));
}

// One dependency card (UI spec, Dependency highlighting; PLAY-04; D-11). The after grid of the current
// step sits in one column, and the card sits beside it. The card holds the sentence, the count, the trace
// back choice and, while a byte is hovered, focused or pinned, the grid it came from. Keeping the grid
// that the pointer is on in its own column means it never moves under the pointer. The counts come from
// the trace links through sourcesOf, never from a table.
export function DependencyCard({
  trace,
  index,
  pinnedCell,
  option,
  onPinChange,
  onOptionChange,
  onEscape,
  playing = false,
}: DependencyCardProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  // The roving cell of the after grid. It follows focus, so Enter and Space pin the byte that has focus.
  const [roving, setRoving] = useState(0);

  const current = clampToTrace(index, trace.length);
  const step = trace.at(current);
  const pending = pendingCells(trace, current);
  const written = writtenCells(step);
  const afterCells = gridCells(step, AFTER_PANE, pending, written);
  const isStart = current === 0;
  const operation = isStart ? "the input" : operationName(step);
  const round = roundOf(trace, current);

  // The byte the card describes: a pin wins, then a hover, then focus.
  const active = pinnedCell ?? hovered ?? focused;
  // Only a pinned byte can use another option (the control appears only while a pin is set).
  const reach: TraceBackOption = isStart
    ? "input"
    : pinnedCell === null
      ? "one-step"
      : option;
  const sources =
    active === null ? [] : sourcesOf(trace, current, active, reach);
  // The count is the number of sources the walk reached, so it is not walked a second time.
  const count = sources.length;

  let source: {
    caption: string;
    label: string;
    cells: StateGridCell[];
  } | null = null;
  if (active !== null) {
    if (reach === "one-step") {
      source = {
        caption: `${ROLE_MARKER.state} Before ${operation}`,
        label: `State before ${operation}, round ${round}, 4 by 4. Column 0 is the first four bytes.`,
        cells: gridCells(step, BEFORE_PANE, new Set(), new Set()),
      };
    } else if (reach === "start-of-round") {
      const from = trace.at(reachIndex(trace, current, reach));
      source = {
        caption: `${ROLE_MARKER.state} Start of round ${round}`,
        label: `State at the start of round ${round}, 4 by 4. Column 0 is the first four bytes.`,
        cells: gridCells(from, AFTER_PANE, new Set(), new Set()),
      };
    } else {
      source = {
        caption: `${ROLE_MARKER.state} Input`,
        label: "Input block, 4 by 4. Column 0 is the first four bytes.",
        cells: gridCells(trace.at(0), AFTER_PANE, new Set(), new Set()),
      };
    }
  }

  function togglePin(cell: number): void {
    onPinChange(pinnedCell === cell ? null : cell);
  }

  function handleEscape(): boolean {
    if (pinnedCell !== null) {
      onPinChange(null);
      return true;
    }
    return onEscape?.() ?? false;
  }

  return (
    <div className="dependency">
      <div
        className="dependency__after"
        onPointerOver={(event: PointerEvent<HTMLDivElement>) =>
          setHovered(cellIndexOf(event.target))
        }
        onPointerLeave={() => setHovered(null)}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          const cell = cellIndexOf(event.target);
          if (cell !== null) {
            setRoving(cell);
            setFocused(cell);
          }
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setFocused(null);
          }
        }}
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          const cell = cellIndexOf(event.target);
          if (cell !== null) {
            togglePin(cell);
          }
        }}
      >
        <p className="dependency__caption">
          {isStart
            ? `${ROLE_MARKER.state} Input`
            : `${ROLE_MARKER.state} After ${operation}`}
        </p>
        <StateGrid
          label={
            isStart
              ? "State at the input, 4 by 4. Column 0 is the first four bytes."
              : `State after ${operation}, round ${round}, 4 by 4. Column 0 is the first four bytes.`
          }
          cells={afterCells}
          size={48}
          pinned={pinnedCell}
          current={roving}
          onCurrentChange={setRoving}
          onActivate={togglePin}
          onEscape={handleEscape}
        />
      </div>

      <section
        className="dependency__card"
        aria-label="Where this byte came from"
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        {active === null || source === null ? (
          <p className="dependency__quiet">
            Hover, focus or tap a byte to see where it came from.
          </p>
        ) : (
          <>
            {pinnedCell === null ? null : (
              <p className="dependency__pin">
                <span className="dependency__badge">Pinned</span>{" "}
                <span>Escape clears it.</span>
              </p>
            )}
            <p className="dependency__sentence">
              {sourceSentence(trace, current, active)}
            </p>
            <p className="dependency__count">
              {couldAffectLine(count, reach, current)}
            </p>
            <p className="dependency__meaning">
              {`"Could affect" means these bytes feed into this one. It does not say how much they matter.`}
            </p>
            {pinnedCell === null ? null : (
              <ToggleGroup
                aria-label="Trace back to"
                className="dependency__control"
                value={[option]}
                onValueChange={(values) => {
                  const chosen = TRACE_BACK_OPTIONS.find(
                    (candidate) => candidate === values[0],
                  );
                  if (chosen !== undefined) {
                    onOptionChange(chosen);
                  }
                }}
              >
                {TRACE_BACK_OPTIONS.map((candidate) => (
                  <Toggle
                    key={candidate}
                    value={candidate}
                    className="dependency__choice"
                  >
                    {TRACE_BACK_LABELS[candidate]}
                  </Toggle>
                ))}
              </ToggleGroup>
            )}
            <div className="dependency__source">
              <p className="dependency__caption">{source.caption}</p>
              <StateGrid
                label={source.label}
                cells={source.cells}
                size={48}
                couldAffect={sources}
                interactive={false}
              />
            </div>
            <p className="dependency__note">
              This shows which bytes the operation reads. It does not measure
              how strongly any of them matters to this byte. The avalanche view
              measures that.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
