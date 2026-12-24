// The replay of the best restart (plan 03-28, D-09, UI-SPEC "Replay the best restart"). It steps through the
// accepted swaps the engine logged, one swap per step, on the Phase 1 transport. Each replay has its own player
// store, so stepping it never moves another player on the page, and its keys reach it only while focus is inside
// it (the player checks the focused element). The text it shows is the text the search scored, and every score
// comes from the log of the same run the results panel shows.
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SEARCH_LOG_LIMIT,
  SEARCH_TEXT_LETTER_LIMIT,
} from "../../../engine/substitution-search";
import { KeyboardMap } from "../../../ui/player/KeyboardMap";
import { PlayerProvider, usePlayer } from "../../../ui/player/PlayerProvider";
import { Transport } from "../../../ui/player/Transport";
import type { Step } from "../../../trace/types";
import { bestRestartOf, buildReplay, type ReplayModel } from "../replay";
import type { SearchRun } from "../searchRun";
import "../page.css";

const KEY_LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

// The keys of the replay: the player's keys, with one swap as the step.
const REPLAY_KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward one swap"],
  ["Left arrow", "Step back one swap"],
  ["Home", "Go to start (swap 0)"],
  ["End", "Go to end (last swap)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  ["Escape", "Pause playback"],
  ["?", "Show the keyboard map"],
];

// The counter reads "Swap {i} of {last}", with i from 0 (the key at the start) to the number of logged swaps.
function swapCounter(index: number, lastIndex: number): string {
  return `Swap ${index} of ${lastIndex}`;
}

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

export interface ReplayPanelProps {
  readonly run: SearchRun;
}

export function ReplayPanel({ run }: ReplayPanelProps) {
  const idBase = useId();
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

  const headingId = `${idBase}-heading`;
  return (
    <section className="replay" aria-labelledby={headingId}>
      <h3 id={headingId} className="leak-part__heading">
        Replay the best restart
      </h3>
      {model === null ? (
        <p>
          The best restart accepted no swaps, so there is nothing to replay.
        </p>
      ) : (
        <p>
          Each step swaps two cipher letters in the key and shows the score
          before and after. Each accepted swap raises the score.
        </p>
      )}
      <p className="label-muted">
        {`This is restart ${restart.restart}, the best of the ${run.restarts.length} restarts that ran.`}
      </p>
      {run.status !== "finished" ? (
        <p className="label-muted">
          The search did not finish. The replay uses the best of the restarts
          that did.
        </p>
      ) : null}
      {model === null ? null : <ReplayBody model={model} />}
    </section>
  );
}

interface ReplayBodyProps {
  readonly model: ReplayModel;
}

// The player for one replay. It sits inside its own PlayerProvider, so the store is this replay's alone.
function ReplayBody({ model }: ReplayBodyProps) {
  const [keysOpen, setKeysOpen] = useState(false);
  const openKeys = useCallback(() => setKeysOpen(true), []);
  const notices = (
    <>
      {model.swapLogTruncated ? (
        <p className="replay__notice">
          {`The swap log holds the first ${SEARCH_LOG_LIMIT} accepted swaps of this restart, and the restart accepted more. The replay stops at swap ${model.swaps.length}, so its last key is not the best key.`}
        </p>
      ) : null}
      {model.textCut ? (
        <p className="label-muted">
          {`The search scored the first ${SEARCH_TEXT_LETTER_LIMIT} letters of this text. The replay shows only those, and says nothing about the letters after them.`}
        </p>
      ) : null}
    </>
  );
  return (
    <>
      {notices}
      <PlayerProvider
        lastIndex={model.trace.length - 1}
        lineSize={1}
        onHelp={openKeys}
      >
        <ReplayPlayer model={model} onOpenKeys={openKeys} />
      </PlayerProvider>
      <KeyboardMap
        open={keysOpen}
        onOpenChange={setKeysOpen}
        rows={REPLAY_KEY_ROWS}
        description="These shortcuts apply when focus is inside the replay."
      />
    </>
  );
}

// The key row, the text, the transport and the step text, read from the player store of this replay.
function ReplayPlayer({
  model,
  onOpenKeys,
}: ReplayBodyProps & { readonly onOpenKeys: () => void }) {
  const idBase = useId();
  const stored = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  const textRef = useRef<HTMLElement>(null);
  // The player clamps the index to the trace, so a stale index never reads past the end.
  const index = Math.min(Math.max(stored, 0), model.trace.length - 1);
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
    <div className="replay__player">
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
      <Transport
        onOpenKeys={onOpenKeys}
        sliderLabel="Swap"
        counterText={swapCounter}
      />
      {/* Polite while paused, so a manual step is announced. Off during playback. */}
      <p
        className="replay__step-text"
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        {step.note}
      </p>
    </div>
  );
}
