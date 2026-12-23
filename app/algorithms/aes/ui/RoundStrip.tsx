import { useCallback, useEffect, useRef, useState } from "react";
import { useRovingGrid } from "../../../ui/views/useRovingGrid";
import {
  clampToTrace,
  segmentAt,
  segmentStartFor,
} from "../../../trace/segments";
import type { Trace } from "../../../trace/types";
import "./roundStrip.css";

// The round strip: one chip per round, and the round control of the AES player (PLAY-05, D-04).
// A chip jumps to the first step of its round's segment. The strip knows the trace only through
// the segment helpers, and it knows the cipher only through segmentIdOf, so it has no AES code.

// The track's horizontal padding, in pixels. The current chip is kept this far inside the track edges.
const TRACK_EDGE_PX = 4;

// A scrolled strip is measured with this tolerance, so a sub-pixel scroll does not show a cue.
const CUE_TOLERANCE_PX = 0.5;

export type RoundDirection = "encrypt" | "decrypt";

export interface RoundStripProps {
  trace: Trace;
  // The step index the player shows. It is clamped here, so a stale index never reaches segmentAt.
  currentIndex: number;
  // Nr: 10 for AES-128, 12 for AES-192 and 14 for AES-256.
  rounds: number;
  // Encrypt lists rounds 0 to Nr from left to right. Decrypt lists Nr down to 0, which follows the
  // order the decrypt trace runs in (UI spec C16).
  direction: RoundDirection;
  // The segment id of a round, for example "r3". Only the cipher knows its segment naming.
  segmentIdOf: (round: number) => string;
  // The operation the current step runs, for example "SubBytes", or "Start" at the start step.
  // When it is absent, the current chip shows only its round and no operation line is drawn.
  currentOperation?: string;
  onJump: (index: number) => void;
  // The accessible name of the strip, "Round" for the cipher.
  label: string;
  // The word before a chip number in its accessible name. "Round" by default, and "Round key" for the
  // key schedule, whose chips are round keys.
  noun?: string;
}

// The rounds in the order the strip shows them. Rounds 0 to Nr, reversed for decrypt.
export function roundOrder(
  rounds: number,
  direction: RoundDirection,
): number[] {
  if (!Number.isInteger(rounds) || rounds < 0) {
    throw new RangeError(
      `rounds must be a whole number from 0, found ${rounds}`,
    );
  }
  const up = Array.from({ length: rounds + 1 }, (_, round) => round);
  return direction === "encrypt" ? up : up.reverse();
}

// The accessible name of a chip. The name carries the noun, which the visible text leaves out, so
// the chip's text reads as the number (and, for the current chip, the operation) as the UI spec sets.
function chipName(
  noun: string,
  round: number,
  current: boolean,
  operation?: string,
): string {
  if (!current) {
    return `${noun} ${round}`;
  }
  return operation === undefined
    ? `${noun} ${round}, current`
    : `${noun} ${round} ${operation}, current`;
}

export function RoundStrip({
  trace,
  currentIndex,
  rounds,
  direction,
  segmentIdOf,
  currentOperation,
  onJump,
  label,
  noun = "Round",
}: RoundStripProps) {
  const order = roundOrder(rounds, direction);
  const index = clampToTrace(currentIndex, trace.length);
  const currentId = segmentAt(trace.segments, index)?.id;
  const currentPosition = order.findIndex(
    (round) => segmentIdOf(round) === currentId,
  );
  // The tab stop sits on the current chip. When no segment holds the index, it falls back to the first chip.
  const currentCol = currentPosition < 0 ? 0 : currentPosition;

  // The arrow keys move the tab stop, and the move is tied to the current chip it started from. When
  // the current chip changes (a step, a jump or a new key size), the tab stop goes back to it.
  const [tab, setTab] = useState({ anchor: currentCol, col: currentCol });
  let tabCol = tab.col;
  if (tab.anchor !== currentCol) {
    setTab({ anchor: currentCol, col: currentCol });
    tabCol = currentCol;
  }

  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLOListElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const roving = useRovingGrid({
    rows: 1,
    cols: order.length,
    current: { row: 0, col: tabCol },
    onCurrentChange: (_row, nextCol) =>
      setTab({ anchor: currentCol, col: nextCol }),
  });

  // The current chip stays inside the track when the current round changes. Only the track's own
  // horizontal scroll moves. scrollIntoView is not used, because it also scrolls the page, so a strip
  // below the fold would pull the page down on load and at every round change during playback.
  // The 4px edge matches the track's padding, which keeps the chip's focus ring inside the box too.
  useEffect(() => {
    const box = track.current;
    const chip =
      currentPosition >= 0 ? chips.current[currentPosition] : undefined;
    if (box === null || chip === undefined || chip === null) {
      return;
    }
    const edge = TRACK_EDGE_PX;
    const boxRect = box.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    if (chipRect.left < boxRect.left + edge) {
      box.scrollLeft -= boxRect.left + edge - chipRect.left;
    } else if (chipRect.right > boxRect.right - edge) {
      box.scrollLeft += chipRect.right - (boxRect.right - edge);
    }
  }, [currentPosition]);

  // The cues say that chips are hidden on a side. They show on the side that has more, as an edge
  // fade and an arrow (not colour alone). The state goes on the frame as data attributes, not in React
  // state, so scrolling never re-renders the strip. It is read again on scroll and on resize.
  const updateCues = useCallback(() => {
    const box = track.current;
    const element = frame.current;
    if (box === null || element === null) {
      return;
    }
    const moreLeft = box.scrollLeft > CUE_TOLERANCE_PX;
    const moreRight =
      box.scrollLeft + box.clientWidth < box.scrollWidth - CUE_TOLERANCE_PX;
    element.dataset.moreLeft = String(moreLeft);
    element.dataset.moreRight = String(moreRight);
  }, []);

  useEffect(() => {
    updateCues();
    const box = track.current;
    if (box === null) {
      return;
    }
    const observer = new ResizeObserver(() => updateCues());
    observer.observe(box);
    window.addEventListener("resize", updateCues);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateCues);
    };
  }, [updateCues]);

  function jumpTo(round: number) {
    const start = segmentStartFor(trace.segments, segmentIdOf(round));
    if (start === -1) {
      return;
    }
    onJump(clampToTrace(start, trace.length));
  }

  return (
    <div className="round-strip" data-keys-owner="round-strip">
      <div ref={frame} className="round-strip__frame">
        <span
          className="round-strip__cue round-strip__cue--left"
          aria-hidden="true"
        >
          <svg viewBox="0 0 8 12" focusable="false">
            <path d="M6 1 L2 6 L6 11" />
          </svg>
        </span>
        <ol
          ref={track}
          className="round-strip-track"
          aria-label={label}
          onScroll={updateCues}
        >
          {order.map((round, position) => {
            const current = position === currentPosition;
            const cell = roving.cellProps(0, position);
            return (
              <li key={round} className="round-strip-item">
                <button
                  type="button"
                  ref={(element) => {
                    cell.ref(element);
                    chips.current[position] = element;
                  }}
                  tabIndex={cell.tabIndex}
                  onKeyDown={roving.frameProps.onKeyDown}
                  className={
                    current
                      ? "round-strip-chip round-strip-chip--current"
                      : "round-strip-chip"
                  }
                  aria-label={chipName(noun, round, current, currentOperation)}
                  aria-current={current ? "true" : undefined}
                  onClick={() => jumpTo(round)}
                >
                  <span className="round-strip-number">{round}</span>
                  {current && currentOperation !== undefined ? (
                    <span className="round-strip-name">
                      {` ${currentOperation}`}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
        <span
          className="round-strip__cue round-strip__cue--right"
          aria-hidden="true"
        >
          <svg viewBox="0 0 8 12" focusable="false">
            <path d="M2 1 L6 6 L2 11" />
          </svg>
        </span>
      </div>
      {currentOperation !== undefined ? (
        <p className="round-strip-operation">
          {`Current operation: ${currentOperation}.`}
        </p>
      ) : null}
    </div>
  );
}
