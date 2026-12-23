// The visual column of the AES cipher player (UI spec, Cipher player). In reading order: the round strip,
// the Show each byte control and its notice, the operations of the round, the picture of the step, and
// (through the page's below-transport slot) the dependency card. Every value on screen comes from the
// step's panes, the trace and the selection; nothing is recomputed here beyond the mapping of steps.
import { useLayoutEffect, useRef, useState } from "react";
import type { Step, Trace } from "../../../trace/types";
import { usePlayer } from "../../../ui/player/PlayerProvider";
import type { AesGranularity } from "../trace";
import { baseOperationId, operationNameFor, type AesDirection } from "../copy";
import { AFTER_PANE, BEFORE_PANE, KEY_PANE } from "../links";
import {
  byteToOperation,
  operationToByte,
  pendingCells,
} from "../dependencies";
import { roundOfId } from "../playerText";
import { AddRoundKeyGrids } from "./AddRoundKeyGrids";
import { ByteToggle } from "./ByteToggle";
import { OperationPicture } from "./OperationPicture";
import { RoundOperationList } from "./RoundOperationList";
import { RoundStrip } from "./RoundStrip";
import { highlightOf, useByteSelection } from "./byteSelection";
import { exampleByteOf, unitOf } from "./example";
import { DependencyStatus } from "./DependencyCard";
import { WorkedStep } from "../../../ui/player/WorkedStep";
import "./cipherVisuals.css";
import type { PictureSelection } from "./BeforeAfterPair";

// The round strip names its rounds by segment, which the AES trace names r0 to rNr.
const segmentIdOf = (round: number): string => `r${round}`;

// Where the learner is after a switch of granularity: the step with the same operation in the new trace
// (operation to its first byte step, byte to the operation that holds it). The start stays at 0.
export function indexForResume(
  trace: Trace,
  fromStepId: string,
  granularity: AesGranularity,
): number {
  const operation = byteToOperation(fromStepId);
  const target =
    granularity === "byte"
      ? operationToByte(trace, operation)
      : trace.find(operation);
  return target >= 0 ? target : 0;
}

// The round a step belongs to. The start belongs to round 0 in encrypt and to round Nr in decrypt.
function roundOfStep(step: Step, direction: AesDirection, nr: number): number {
  if (step.id.endsWith("/start")) {
    return direction === "encrypt" ? 0 : nr;
  }
  return roundOfId(step.id) ?? 0;
}

// The numbers of one grid pane of a step. A pane that is missing or not a grid gives no values, so a
// short trace shows its text and no grid (UI spec edge case). Pending cells stay null.
function paneValues(step: Step, paneId: string): (number | null)[] {
  const pane = step.panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    return [];
  }
  return pane.cells.map((cell) => (typeof cell === "number" ? cell : null));
}

// The bytes a step writes, from its write marks. Only the After grid marks them as changed.
function writtenCells(step: Step): number[] {
  const written: number[] = [];
  for (const mark of step.marks) {
    if (mark.mark === "write" && typeof mark.ref.cell === "number") {
      written.push(mark.ref.cell);
    }
  }
  return written;
}

// The sentence the polite region says after a switch of granularity (UI spec, Show each byte). Null
// for the start, which has no byte.
function switchNotice(
  step: Step,
  granularity: AesGranularity,
  direction: AesDirection,
  round: number,
): string | null {
  const unit = unitOf(step.id);
  const base = baseOperationId(step.line.id);
  const name = operationNameFor(direction, base);
  const isColumn = base === "mix" || base === "inv-mix";
  if (granularity === "byte") {
    if (unit === null) {
      return null;
    }
    return isColumn
      ? `Showing each column of ${name}, round ${round}. Column ${unit}, ${unit + 1} of 4.`
      : `Showing each byte of ${name}, round ${round}. Byte ${unit}, ${unit + 1} of 16.`;
  }
  if (step.id.endsWith("/start")) {
    return null;
  }
  return isColumn
    ? `Showing ${name}, round ${round} for all 4 columns.`
    : `Showing ${name}, round ${round} for all 16 bytes.`;
}

export interface GranularityResume {
  // The step the learner was on before the switch. The new trace resumes at its counterpart.
  stepId: string;
}

export interface CipherVisualsProps {
  // The trace in the current granularity.
  trace: Trace;
  step: Step;
  index: number;
  direction: AesDirection;
  // The number of rounds for the key size.
  nr: number;
  granularity: AesGranularity;
  // The step counts of both granularities, for the helper text of the toggle.
  operationSteps: number;
  byteSteps: number;
  // Called when the learner presses Show each byte, with the step the learner is on.
  onGranularityChange: (next: AesGranularity, fromStepId: string) => void;
  // Set right after a switch of granularity. The player is remounted for the new trace, and this
  // component moves to the counterpart step and returns the focus to the toggle, then clears it.
  resume: GranularityResume | null;
  onResumed: () => void;
  // Called with the round when the learner opens its key schedule words (the AddRoundKey link).
  onOpenKeySchedule: (round: number) => void;
  // The filler bytes at the end of the input block (Encrypt only). The Start picture and the Input source show them.
  filler?: number;
}

// The visual column above the transport. The page renders the dependency card below the transport.
export function CipherVisuals({
  trace,
  step,
  index,
  direction,
  nr,
  granularity,
  operationSteps,
  byteSteps,
  onGranularityChange,
  resume,
  onResumed,
  onOpenKeySchedule,
  filler = 0,
}: CipherVisualsProps) {
  const dispatch = usePlayer((state) => state.dispatch);
  const playing = usePlayer((state) => state.playing);
  const selection = useByteSelection();
  const toggleFrame = useRef<HTMLDivElement>(null);
  // After a switch the player is new, and this component is new with it. Its counterpart step and the
  // sentence for the polite region are worked out once, from the resume, when it mounts.
  const [resumed] = useState<{ index: number; text: string | null } | null>(
    () => {
      if (resume === null) {
        return null;
      }
      const index = indexForResume(trace, resume.stepId, granularity);
      const target = trace.at(index);
      return {
        index,
        text: switchNotice(
          target,
          granularity,
          direction,
          roundOfStep(target, direction, nr),
        ),
      };
    },
  );

  // Move the player to the counterpart step and return the focus to the toggle. A layout effect, so the
  // step the learner sees first is already the right one.
  useLayoutEffect(() => {
    if (resumed === null) {
      return;
    }
    dispatch({ type: "jump", index: resumed.index });
    toggleFrame.current?.querySelector("button")?.focus();
    onResumed();
  }, [resumed, dispatch, onResumed]);

  const base = baseOperationId(step.line.id);
  const round = roundOfStep(step, direction, nr);
  // The example byte follows the learner's selection (pinned, hovered or focused), or the step's byte.
  const example = exampleByteOf(step.id, selection.active);
  const isArk = base === "ark" || base === "ark0";
  const status = (
    <DependencyStatus trace={trace} index={index} filler={filler} />
  );
  const pending = pendingCells(trace, index);
  const changed = writtenCells(step);
  const before = paneValues(step, BEFORE_PANE);
  const after = paneValues(step, AFTER_PANE);
  const highlight = highlightOf(
    trace,
    index,
    selection.active,
    selection.pinned,
    selection.option,
  );
  // The Before cells the learner's byte came from are drawn on the Before grid for One step, and on the
  // Start picture for the input (the start has nothing before it). Start of round and Input are drawn
  // on the card instead.
  const showOnPicture = highlight.reach === "one-step" || index === 0;
  const pictureSelection: PictureSelection = {
    couldAffect: showOnPicture ? highlight.sources : [],
    pinned: selection.pinned,
    changed,
    afterControl: selection.grid,
  };

  // The sentence is shown for the step the switch landed on, and not during playback.
  const visibleNotice =
    resumed !== null &&
    resumed.text !== null &&
    resumed.index === index &&
    !playing
      ? resumed.text
      : "";

  return (
    <>
      <RoundStrip
        trace={trace}
        currentIndex={index}
        rounds={nr}
        direction={direction}
        segmentIdOf={segmentIdOf}
        currentOperation={operationNameFor(direction, step.line.id)}
        onJump={(target) => dispatch({ type: "jump", index: target })}
        label="Round"
      />
      <div className="cipher-visuals__toggle" ref={toggleFrame}>
        <ByteToggle
          pressed={granularity === "byte"}
          onPressedChange={(next) =>
            onGranularityChange(next ? "byte" : "operation", step.id)
          }
          operationSteps={operationSteps}
          byteSteps={byteSteps}
        />
        <p
          className="cipher-visuals__notice"
          aria-live={playing ? "off" : "polite"}
          aria-atomic="true"
        >
          {visibleNotice}
        </p>
      </div>
      <RoundOperationList
        direction={direction}
        round={round}
        nr={nr}
        current={base}
      />
      {isArk ? (
        <AddRoundKeyGrids
          direction={direction}
          before={before}
          after={after}
          roundKey={paneValues(step, KEY_PANE).slice(
            16 * round,
            16 * round + 16,
          )}
          round={round}
          byteIndex={example}
          pending={[...pending]}
          selection={pictureSelection}
          onOpenKeySchedule={onOpenKeySchedule}
          belowGrids={status}
        />
      ) : (
        <OperationPicture
          op={step.line.id}
          direction={direction}
          before={before}
          after={after}
          byteIndex={example}
          mode={granularity === "byte" ? "byte" : "operation"}
          filler={filler}
          belowGrids={status}
          round={round}
          nr={nr}
          pending={[...pending]}
          changed={pictureSelection.changed}
          couldAffect={pictureSelection.couldAffect}
          pinned={pictureSelection.pinned}
          afterControl={pictureSelection.afterControl}
        />
      )}
    </>
  );
}

// The worked step of the cipher player. It explains the example byte: the learner's selected byte when
// there is one, otherwise the step's own byte (see exampleByteOf), so it never disagrees with the picture.
export function CipherWorked({
  step,
  formulaFor,
}: {
  step: Step;
  formulaFor: (step: Step, example: number) => Step["formula"];
}) {
  const selection = useByteSelection();
  const example = exampleByteOf(step.id, selection.active);
  return <WorkedStep formula={formulaFor(step, example)} />;
}
