import "./aes.css";
import "./dependency.css";
import { useMemo } from "react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { clampToTrace, segmentAt } from "../../../trace/segments";
import type { Trace } from "../../../trace/types";
import {
  ROLE_MARKER,
  StateGrid,
  type StateGridCell,
} from "../../../ui/views/StateGrid";
import { usePlayer } from "../../../ui/player/PlayerProvider";
import {
  TRACE_BACK_LABELS,
  TRACE_BACK_OPTIONS,
  couldAffectLine,
  paneCells,
  reachIndex,
  sourceSentence,
} from "../dependencies";
import { AFTER_PANE } from "../links";
import { highlightOf, useByteSelection } from "./byteSelection";

// The round of a step, from its segment. The start step belongs to round 0 in encrypt and to round Nr
// in decrypt, as the trace's segments say.
function roundOf(trace: Trace, index: number): number {
  const segment = segmentAt(trace.segments, index);
  const match = /^r(\d+)$/.exec(segment?.id ?? "");
  return match?.[1] === undefined ? 0 : Number(match[1]);
}

// The 16 bytes of one pane, with no pending or changed marks. A source grid is a state that is not on
// screen, so it only shows values.
function plainCells(values: readonly (number | null)[]): StateGridCell[] {
  return values.map((value) => ({ value, changed: false, filler: false }));
}

// The dependency card (UI spec, Dependency highlighting; PLAY-04; D-11). It is text only: the quiet
// line, the sentence, the count, what the count means, and the trace back choice while a byte is
// pinned. The grids are on the picture, where the after grid holds the selection and the before grid
// shows the bytes it came from. The card draws one more grid only for Start of round and Input, because
// those states are not on screen. It sits below the transport, so it never moves the picture under the
// pointer. The sources come from sourcesOf, through highlightOf, never from a table.
export function DependencyCard({
  trace,
  index,
}: {
  trace: Trace;
  index: number;
}) {
  const selection = useByteSelection();
  const playing = usePlayer((state) => state.playing);
  const current = clampToTrace(index, trace.length);
  const isStart = current === 0;
  const round = roundOf(trace, current);
  const { active, pinned, option } = selection;

  const highlight = useMemo(
    () => highlightOf(trace, current, active, pinned, option),
    [trace, current, active, pinned, option],
  );
  const reach = highlight.reach;
  const sources = highlight.sources;
  const count = sources.length;

  // Only Start of round and Input add a grid, and only while a byte is pinned with that option.
  const sourceGrid = useMemo(() => {
    if (active === null || isStart || reach === "one-step") {
      return null;
    }
    if (reach === "start-of-round") {
      const from = trace.at(reachIndex(trace, current, reach));
      return {
        caption: `${ROLE_MARKER.state} Start of round ${round}`,
        label: `State at the start of round ${round}, 4 by 4. Column 0 is the first four bytes.`,
        cells: plainCells(paneCells(from, AFTER_PANE)),
      };
    }
    return {
      caption: `${ROLE_MARKER.state} Input`,
      label: "Input block, 4 by 4. Column 0 is the first four bytes.",
      cells: plainCells(paneCells(trace.at(0), AFTER_PANE)),
    };
  }, [active, isStart, reach, trace, current, round]);

  return (
    <section
      className="dependency__card"
      aria-label="Where this byte came from"
      aria-live={playing ? "off" : "polite"}
      aria-atomic="true"
    >
      {active === null ? (
        <p className="dependency__quiet">
          Hover, focus or tap a byte to see where it came from.
        </p>
      ) : (
        <>
          {pinned === null ? null : (
            <p className="dependency__pin">
              <span className="dependency__badge">Pinned</span>{" "}
              <span>Select the byte again, or press Escape, to clear it.</span>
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
          {pinned === null ? null : (
            <ToggleGroup
              aria-label="Trace back to"
              className="dependency__control"
              value={[option]}
              onValueChange={(values) => {
                const chosen = TRACE_BACK_OPTIONS.find(
                  (candidate) => candidate === values[0],
                );
                if (chosen !== undefined) {
                  selection.setOption(chosen);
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
          {sourceGrid === null ? null : (
            <div className="dependency__source">
              <p className="dependency__caption">{sourceGrid.caption}</p>
              <StateGrid
                label={sourceGrid.label}
                cells={sourceGrid.cells}
                size={48}
                couldAffect={sources}
                interactive={false}
              />
            </div>
          )}
          <p className="dependency__note">
            This shows which bytes the operation reads. It does not measure how
            strongly any of them matters to this byte. The avalanche view
            measures that.
          </p>
        </>
      )}
    </section>
  );
}
