import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import type { ReactNode } from "react";
import { curveValue, wordValue } from "../../app/trace/adapters";
import type {
  CurvePane,
  GridPane,
  Pane,
  Step,
  TapePane,
  Value,
  WordsPane,
} from "../../app/trace/types";
import { Player } from "../../app/ui/player/Player";
import { TapeView } from "../../app/ui/views/TapeView";
import { WordsView } from "../../app/ui/views/WordsView";
import type { TrialFixture } from "../trials/traces/playerFixtures";

// The real Player, mounted with a trial trace, and the views that draw its panes. The views are the
// shared ones where a shared view takes the pane: TapeView for tapes, and for a grid (drawn as a tape,
// 16 cells a line in row order, because StateGrid is 4 by 4 only), and WordsView for hex words. A words
// pane in another format, and the curve pane, have no shared view that takes them, so they are plain text.

const DOT = "\u00B7";

function PlainPane({ pane, text }: { pane: Pane; text: string }) {
  return (
    <div className="trial-plain" data-trial-pane={pane.id}>
      <span>{pane.label}</span> <span data-trial-value>{text}</span>
    </div>
  );
}

function gridAsTape(pane: GridPane): TapePane {
  const cells: Value[] = [];
  for (const cell of pane.cells) {
    if (cell === null) {
      throw new RangeError(
        `grid ${pane.id} has an empty cell, not a trial shape`,
      );
    }
    cells.push(cell);
  }
  return {
    kind: "tape",
    id: pane.id,
    label: pane.label,
    role: pane.role,
    format: pane.format,
    cells,
  };
}

function PaneView({
  pane,
  playerTapes,
}: {
  pane: Pane;
  playerTapes: readonly string[];
}): ReactNode {
  switch (pane.kind) {
    case "tape":
      // The tapes the player aligns are drawn by the player itself (see tapePaneIds).
      if (playerTapes.includes(pane.id)) {
        return null;
      }
      return <TapeView pane={pane} currentCell={null} focusable={false} />;
    case "grid":
      return (
        <TapeView
          pane={gridAsTape(pane)}
          currentCell={null}
          focusable={false}
        />
      );
    case "words":
      if (pane.format === "hex") {
        return <WordsView pane={pane} label={pane.label} />;
      }
      return (
        <PlainPane
          pane={pane}
          text={wordsText(pane, (index) => wordValue(pane, index))}
        />
      );
    case "curve":
      return <PlainPane pane={pane} text={curveText(pane)} />;
    case "bits":
      throw new RangeError("no trial trace has a bits pane");
  }
}

// The plain text of a words pane, one value a word, "·" for a word with no value yet.
export function wordsText(
  pane: WordsPane,
  valueAt: (index: number) => number | null | undefined,
): string {
  return pane.cells
    .map((_, index) => {
      const value = valueAt(index);
      return value === null || value === undefined ? DOT : String(value);
    })
    .join(" ");
}

// The plain text of a curve pane, one point label a point, "·" for a point not computed yet.
export function curveText(pane: CurvePane): string {
  return pane.points
    .map((_, index) => curveValue(pane, index) ?? DOT)
    .join(" ");
}

function TrialViews({
  panes,
  playerTapes,
}: {
  panes: readonly Pane[];
  playerTapes: readonly string[];
}) {
  return (
    <>
      {panes.map((pane) => (
        <PaneView key={pane.id} pane={pane} playerTapes={playerTapes} />
      ))}
    </>
  );
}

// The real Player with a trial trace. The trace may be a wrapper (for example one that counts reads),
// so the caller can pass one in; by default it is the fixture's own trace.
export function TrialPlayer({
  fixture,
  trace = fixture.trace,
}: {
  fixture: TrialFixture;
  trace?: TrialFixture["trace"];
}) {
  return (
    <Player
      trace={trace}
      listing={fixture.listing}
      modeLabel={fixture.modeLabel}
      keyLength={null}
      tapePaneIds={fixture.tapePaneIds}
      outputPaneId={fixture.outputPaneId}
      shiftBySegment
      renderViews={(step: Step) => (
        <TrialViews panes={step.panes} playerTapes={fixture.tapePaneIds} />
      )}
    />
  );
}
