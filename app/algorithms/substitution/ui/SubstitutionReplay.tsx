// The replay of the best restart of the substitution search (plan 03-28, D-09, UI-SPEC "Replay the best restart").
// It builds the replay model from the run and hands the shared ReplayPanel its copy and its step view: the key row
// and the text. Each step is one accepted swap. The text it shows is the text the search scored, and every score
// comes from the log of the same run the results panel shows.
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import {
  SEARCH_LOG_LIMIT,
  SEARCH_TEXT_LETTER_LIMIT,
} from "../../../engine/substitution-search";
import type { Step } from "../../../trace/types";
import { ReplayPanel, type ReplayUnit } from "../../../ui/attacks/ReplayPanel";
import { bestRestartOf, buildReplay, type ReplayModel } from "../replay";
import type { SearchRun } from "../searchRun";
import "../page.css";

const KEY_LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

const REPLAY_UNIT: ReplayUnit = { one: "swap", many: "swaps" };
const INTRO =
  "Each step swaps two cipher letters in the key and shows the score before and after. Each accepted swap raises the score.";
const NO_SWAPS =
  "The best restart accepted no swaps, so there is nothing to replay.";

// The cells of a tape pane of a step, as text. A step without the pane has none.
function tapeCells(step: Step, paneId: string): string[] {
  const pane = step.panes.find((item) => item.id === paneId);
  if (pane === undefined || pane.kind !== "tape") return [];
  return pane.cells.map((cell) => String(cell));
}

// The cells this step changed, read from its write marks. The start step has none, so nothing is outlined there.
function changedCells(step: Step, paneId: string): Set<number> {
  return new Set(
    step.marks
      .filter((mark) => mark.mark === "write" && mark.ref.pane === paneId)
      .map((mark) => mark.ref.cell),
  );
}

export interface SubstitutionReplayProps {
  readonly run: SearchRun;
}

export function SubstitutionReplay({ run }: SubstitutionReplayProps) {
  const restart = useMemo(() => bestRestartOf(run), [run]);
  const model = useMemo(
    () =>
      restart === null || restart.swaps.length === 0
        ? null
        : buildReplay({
            text: run.text,
            startKey: restart.startKey,
            startScore: restart.startScore,
            swaps: restart.swaps,
            swapLogTruncated: restart.swapLogTruncated,
          }),
    [restart, run.text],
  );
  // Nothing is shown while the search runs, and nothing when no restart has finished.
  if (restart === null) return null;

  const notes = [
    `This is restart ${restart.restart}, the best of the ${run.restarts.length} restarts that ran.`,
  ];
  if (run.status !== "finished") {
    notes.push(
      "The search did not finish. The replay uses the best of the restarts that did.",
    );
  }
  if (model !== null && model.textCut) {
    notes.push(
      `The search scored the first ${SEARCH_TEXT_LETTER_LIMIT} letters of this text. The replay shows only those, and says nothing about the letters after them.`,
    );
  }
  const notices =
    model !== null && model.swapLogTruncated
      ? [
          `The swap log holds the first ${SEARCH_LOG_LIMIT} accepted swaps of this restart, and the restart accepted more. The replay stops at swap ${model.swaps.length}, so its last key is not the best key.`,
        ]
      : [];

  return (
    <ReplayPanel
      intro={model === null ? NO_SWAPS : INTRO}
      notes={notes}
      notices={notices}
      unit={REPLAY_UNIT}
      lastIndex={model === null ? 0 : model.trace.length - 1}
      noteAt={(index) => model?.trace.at(index)?.note ?? ""}
      renderStep={(index) =>
        model === null ? null : <SwapStep model={model} index={index} />
      }
    />
  );
}

interface SwapStepProps {
  readonly model: ReplayModel;
  readonly index: number;
}

// The key row and the text with this key, for one step. The page's own view of a step, drawn inside the shared panel.
function SwapStep({ model, index }: SwapStepProps) {
  const idBase = useId();
  const textRef = useRef<HTMLElement>(null);
  const step = model.trace.at(index);
  const keyCells = tapeCells(step, "key");
  const textCells = tapeCells(step, "out");
  const swappedKey = changedCells(step, "key");
  const changedText = changedCells(step, "out");

  // Brings the first changed letter of the text into the 4-line box, so the outline is in view after a step.
  useLayoutEffect(() => {
    const box = textRef.current;
    if (box === null) return;
    const first = box.querySelector<HTMLElement>(".replay__char--changed");
    box.scrollTop =
      first === null ? 0 : Math.max(0, first.offsetTop - box.clientHeight / 2);
  }, [index]);

  const textLabelId = `${idBase}-text`;
  return (
    <>
      <p className="replay__label label-muted">
        Key: plain letter above, cipher letter below
      </p>
      {/* The group name carries the whole key, so a screen reader hears it without the cells. */}
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        aria-label={`Key at swap ${index}, A to Z: ${keyCells.join("")}`}
        className="replay-key"
      >
        {KEY_LETTERS.map((plain, position) => (
          <span key={plain} className="replay-key__pair" aria-hidden="true">
            <span className="replay-key__plain">{plain}</span>
            <span
              className={
                swappedKey.has(position)
                  ? "replay-key__cipher replay-key__cipher--swapped"
                  : "replay-key__cipher"
              }
            >
              {keyCells[position] ?? ""}
            </span>
          </span>
        ))}
      </div>
      <p id={textLabelId} className="replay__label label-muted">
        Text with this key, changed letters outlined
      </p>
      <section
        ref={textRef}
        aria-labelledby={textLabelId}
        className="replay__text mono"
        // A scroll box needs a tab stop, so the text is reachable by keyboard.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        {textCells.map((ch, position) => (
          <span
            key={position}
            className={
              changedText.has(position)
                ? "replay__char replay__char--changed"
                : "replay__char"
            }
          >
            {ch}
          </span>
        ))}
      </section>
    </>
  );
}
