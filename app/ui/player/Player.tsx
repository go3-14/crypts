import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import type { Pane, Step, TapePane, Trace } from "../../trace/types";
import { segmentStartsOf } from "../../trace/segments";
import { PlayerProvider, usePlayer } from "./PlayerProvider";
import { PseudocodePanel, type ListingLine } from "./PseudocodePanel";
import { Transport } from "./Transport";
import { WorkedStep } from "./WorkedStep";
import { TapeWindow } from "../views/TapeWindow";
import "./Player.css";

// The keyboard map rows, from the UI contract. Every action is also a button or control.
const KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward one letter"],
  ["Left arrow", "Step back one letter"],
  ["Shift + Right arrow", "Next line (16 characters on desktop)"],
  ["Shift + Left arrow", "Previous line"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  [
    "Escape",
    "Pause playback; cancel a running attack when focus is in the runner",
  ],
  ["?", "Show or hide the keyboard map"],
];

function isTape(pane: Pane): pane is TapePane {
  return pane.kind === "tape";
}

// For each step, the latest letter step at or before it. A letter step carries a formula, so the
// views can show the last letter's values in a passed-through step rather than an empty view.
export function letterStepsOf(trace: Trace): (Step | null)[] {
  const steps: (Step | null)[] = [];
  let latest: Step | null = null;
  for (let i = 0; i < trace.length; i++) {
    const step = trace.at(i);
    if (step.formula !== undefined) {
      latest = step;
    }
    steps.push(latest);
  }
  return steps;
}

// Maps each cell of the output tape to the step that writes it. Built once per trace, so a tape
// click finds its step without a search. The output tape is named by its pane id.
export function stepForCellOf(
  trace: Trace,
  outputPaneId: string,
): Map<number, number> {
  const map = new Map<number, number>();
  for (let i = 0; i < trace.length; i++) {
    for (const link of trace.at(i).links) {
      if (link.to.pane === outputPaneId && typeof link.to.cell === "number") {
        map.set(link.to.cell, i);
      }
    }
  }
  return map;
}

// The explanation under the pseudocode. `purpose` and `extra` appear only when purpose is not null,
// so an extra with no purpose is not shown.
export interface StepExplanation {
  happens: string;
  purpose: string | null;
  extra?: ReactNode;
}

export interface PlayerProps {
  trace: Trace;
  // An empty listing hides the pseudocode panel, so no empty focusable group is left behind.
  listing: readonly ListingLine[];
  // The mode label in the default header. Free text, so each algorithm names its own modes.
  modeLabel: string;
  // Key length for the key dividers, or null when there is no key.
  keyLength: number | null;
  // The tapes to show, by pane id, in row order. The output tape is the one a click jumps through.
  // With no tapes, the tape window is not rendered.
  tapePaneIds: readonly string[];
  outputPaneId: string;
  lineSize?: number;
  // Shift+arrow moves to the next or previous segment of the trace (the AES rounds and round keys). Without
  // it, Shift+arrow moves by lineSize characters (the Vigenere line).
  shiftBySegment?: boolean;
  // The formula the worked step shows for a step. The page uses it to colour the numbers by role.
  workedFormula?: (step: Step) => Step["formula"];
  // The worked step, drawn by the caller. Absent, the worked step reads workedFormula or the step's formula.
  renderWorked?: (step: Step, index: number) => ReactNode;
  // Whether the What happens section shows. A caller whose picture already says what happens turns it off.
  showHappens?: boolean;
  // The view column: receives the current step, the latest letter step and the step index.
  renderViews: (
    step: Step,
    index: number,
    letterStep: Step | null,
  ) => ReactNode;
  // The header: the first text, and the second text, which null hides. The default reads
  // "{modeLabel}, step {index} of {lastIndex}" and "Line {n} of {count}".
  header?: (
    step: Step,
    index: number,
    lastIndex: number,
  ) => readonly [string, string | null];
  // The rows of the keyboard map dialog. The default is the Phase 1 map.
  keyRows?: readonly (readonly [string, string])[];
  // The explanation for a step. The default shows the step's note and no purpose.
  explain?: (step: Step) => StepExplanation;
  // The operation name beside each listing line, keyed by line id. Absent, the pseudocode shows no names.
  names?: Readonly<Record<string, string>>;
}

interface PlayerBodyProps extends PlayerProps {
  letterSteps: readonly (Step | null)[];
  stepForCell: ReadonlyMap<number, number>;
  onOpenKeys: () => void;
}

// Reads the store. It sits inside the provider, so every control shares one player.
function PlayerBody({
  trace,
  listing,
  modeLabel,
  keyLength,
  renderViews,
  workedFormula = (step: Step) => step.formula,
  renderWorked,
  showHappens = true,
  header,
  explain,
  names,
  letterSteps,
  stepForCell,
  onOpenKeys,
  tapePaneIds,
}: PlayerBodyProps) {
  const storedIndex = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  const lineSize = usePlayer((state) => state.lineSize);
  const dispatch = usePlayer((state) => state.dispatch);

  // The store is clamped to a new trace only after this render. Clamp here too, so a stale index
  // can never reach trace.at, which throws for an index outside the trace.
  const lastIndex = Math.max(trace.length - 1, 0);
  const index = Math.min(storedIndex, lastIndex);
  const step = trace.at(index);
  const letterStep = letterSteps[index] ?? null;
  const lineNumber = listing.findIndex((line) => line.id === step.line.id) + 1;
  const tapes = useMemo(
    () =>
      step.panes.filter(
        (pane): pane is TapePane =>
          isTape(pane) && tapePaneIds.includes(pane.id),
      ),
    [step, tapePaneIds],
  );
  // The output cell this step writes, so the tape can follow the step. Start has none.
  const writeMark = step.marks.find((mark) => mark.mark === "write");
  const currentCell =
    typeof writeMark?.ref.cell === "number" ? writeMark.ref.cell : null;

  const onCellClick = useCallback(
    (cell: number) => {
      const target = stepForCell.get(cell);
      if (target !== undefined) {
        dispatch({ type: "jump", index: target });
      }
    },
    [dispatch, stepForCell],
  );

  const [headerText, lineText] =
    header !== undefined
      ? header(step, index, lastIndex)
      : [
          `${modeLabel}, step ${index} of ${lastIndex}`,
          `Line ${lineNumber} of ${listing.length}`,
        ];
  const explanation: StepExplanation =
    explain !== undefined
      ? explain(step)
      : { happens: step.note, purpose: null };

  return (
    <div className="player-layout">
      <div className="player-visual">
        <p className="player-header label-muted">
          <span>{headerText}</span>
          {lineText !== null ? <span>{lineText}</span> : null}
        </p>
        {tapes.length > 0 ? (
          <TapeWindow
            panes={tapes}
            currentCell={currentCell}
            groupEvery={keyLength}
            lineSize={lineSize}
            onCellClick={onCellClick}
          />
        ) : null}
        {renderViews(step, index, letterStep)}
        <Transport onOpenKeys={onOpenKeys} />
      </div>
      <div className="player-panel">
        {listing.length > 0 ? (
          <PseudocodePanel
            listing={listing}
            mainId={step.line.id}
            ranIds={step.ran}
            names={names}
          />
        ) : null}
        {renderWorked !== undefined ? (
          renderWorked(step, index)
        ) : (
          <WorkedStep formula={workedFormula(step)} />
        )}
        {showHappens ? (
          <section
            className="what-happens"
            aria-labelledby="what-happens-title"
          >
            <h3 id="what-happens-title" className="heading">
              What happens
            </h3>
            {/* Polite while paused, so a manual step is announced. Off during playback. */}
            <div
              className="what-happens__live"
              aria-live={playing ? "off" : "polite"}
              aria-atomic="true"
            >
              <p className="what-happens__body">{explanation.happens}</p>
            </div>
          </section>
        ) : null}
        {explanation.purpose !== null ? (
          <section className="what-happens" aria-labelledby="what-is-for-title">
            <h3 id="what-is-for-title" className="heading">
              What it is for
            </h3>
            <p className="what-happens__body">{explanation.purpose}</p>
            {explanation.extra}
          </section>
        ) : null}
      </div>
    </div>
  );
}

// The step player: the visual column (header, tape, views, transport) and the panel column
// (pseudocode, worked step, explanation), with the keyboard map dialog.
export function Player(props: PlayerProps) {
  const {
    trace,
    lineSize = 16,
    outputPaneId,
    keyRows = KEY_ROWS,
    shiftBySegment = false,
  } = props;
  const [keysOpen, setKeysOpen] = useState(false);
  const openKeys = useCallback(() => setKeysOpen(true), []);
  const letterSteps = useMemo(() => letterStepsOf(trace), [trace]);
  const segmentStarts = useMemo(() => {
    if (!shiftBySegment) return null;
    const starts = segmentStartsOf(trace.segments);
    return starts.length > 0 ? starts : null;
  }, [trace, shiftBySegment]);
  const stepForCell = useMemo(
    () => stepForCellOf(trace, outputPaneId),
    [trace, outputPaneId],
  );

  return (
    <>
      <PlayerProvider
        lastIndex={trace.length - 1}
        lineSize={lineSize}
        segmentStarts={segmentStarts}
        onHelp={openKeys}
      >
        <PlayerBody
          {...props}
          letterSteps={letterSteps}
          stepForCell={stepForCell}
          onOpenKeys={openKeys}
        />
      </PlayerProvider>
      <Dialog.Root open={keysOpen} onOpenChange={setKeysOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="dialog-backdrop" />
          <Dialog.Popup className="dialog-popup keyboard-map">
            <Dialog.Title className="heading">Keyboard keys</Dialog.Title>
            <Dialog.Description className="dialog-body">
              These shortcuts apply when focus is inside the step player.
            </Dialog.Description>
            <table className="keyboard-map__table">
              <thead>
                <tr>
                  <th scope="col">Key</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {keyRows.map(([key, action]) => (
                  <tr key={key}>
                    <th scope="row">
                      <kbd>{key}</kbd>
                    </th>
                    <td>{action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="dialog-actions">
              <Dialog.Close className="control-button">Close</Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
