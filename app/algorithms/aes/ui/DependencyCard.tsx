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
  type TraceBackOption,
  couldAffectLine,
  paneCells,
  reachIndex,
  sourceSentence,
} from "../dependencies";
import { BLOCK_BYTES } from "../../../engine/format";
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

// The dependency status under the grids (UI spec, Dependency highlighting; PLAY-04; D-11). One line always
// sits directly under the picture's grids, with room for two lines, so it never moves the grids: the quiet
// line when nothing is selected, and otherwise the sentence for the selected byte. The line says that
// selecting the byte traces it further back. While a byte is pinned, the detail follows the line: the
// count, what the count means, the trace back choice, and a source grid only for Start of round and
// Input (those states are not on screen). The sources come from sourcesOf, through highlightOf.
export function DependencyStatus({
  trace,
  index,
  filler = 0,
}: {
  trace: Trace;
  index: number;
  // The filler bytes at the end of the input block. The Input source grid is that block, so it marks them.
  filler?: number;
}) {
  const selection = useByteSelection();
  const playing = usePlayer((state) => state.playing);
  const current = clampToTrace(index, trace.length);
  const { active, pinned, option, source } = selection;

  const highlight = useMemo(
    () => highlightOf(trace, current, active, pinned, option),
    [trace, current, active, pinned, option],
  );

  let line: string;
  if (active === null) {
    line = "Hover, focus or tap a byte to see where it came from.";
  } else if (pinned === null) {
    line = `${sourceSentence(trace, current, active)} Select the byte to trace it further back.`;
  } else {
    line = `${sourceSentence(trace, current, active)} Select the byte again, or press Escape, to clear it.`;
  }

  return (
    <div className="dependency">
      <p
        className="dependency__line"
        // A pin or a keyboard focus is announced. A hover is not, and nor is the quiet line that follows
        // a hover (review I-6). Playback is never announced.
        aria-live={
          playing || (source !== "pin" && source !== "focus") ? "off" : "polite"
        }
        aria-atomic="true"
      >
        {line}
      </p>
      {active === null || pinned === null ? null : (
        <DependencyDetail
          trace={trace}
          index={current}
          reach={highlight.reach}
          sources={highlight.sources}
          filler={filler}
        />
      )}
    </div>
  );
}

// The detail for a pinned byte: the badge, the count, what the count means, the trace back choice and the
// source grid when one is needed.
function DependencyDetail({
  trace,
  index,
  reach,
  sources,
  filler,
}: {
  trace: Trace;
  index: number;
  reach: TraceBackOption | "one-step";
  sources: number[];
  filler: number;
}) {
  const selection = useByteSelection();
  const { option, pinned } = selection;
  const isStart = index === 0;
  const round = roundOf(trace, index);
  const count = sources.length;

  // Only Start of round and Input add a grid.
  const sourceGrid = useMemo(() => {
    if (isStart || reach === "one-step") {
      return null;
    }
    if (reach === "start-of-round") {
      const from = trace.at(reachIndex(trace, index, reach));
      return {
        caption: `${ROLE_MARKER.state} Start of round ${round}`,
        label: `State at the start of round ${round}, 4 by 4. Column 0 is the first four bytes.`,
        cells: plainCells(paneCells(from, AFTER_PANE)),
      };
    }
    return {
      caption: `${ROLE_MARKER.state} Input`,
      label: "Input block, 4 by 4. Column 0 is the first four bytes.",
      cells: plainCells(paneCells(trace.at(0), AFTER_PANE)).map(
        (cell, byte) => ({
          ...cell,
          filler: byte >= BLOCK_BYTES - filler,
        }),
      ),
    };
  }, [isStart, reach, trace, index, round, filler]);

  return (
    <div className="dependency__detail">
      <p className="dependency__pin">
        <span className="dependency__badge">Pinned</span>
      </p>
      <p className="dependency__count">
        {couldAffectLine(count, reach, index)}
      </p>
      <p className="dependency__meaning">
        {`"Could affect" means these bytes feed into this one. It does not say how much they matter.`}
      </p>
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
      {sourceGrid === null || pinned === null ? null : (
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
        strongly any of them matters to this byte. The avalanche view measures
        that.
      </p>
    </div>
  );
}
