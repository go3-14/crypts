import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { TapePane } from "../../trace/types";
import { keepInView } from "./scroll";
import { TapeRow, groupStarts } from "./TapeRow";
import "../player/player.css";

// Layout constants, matching player.css. The label column is 112px when the window is wide.
export const WINDOW_CELL_PX = 36;
export const WINDOW_LABEL_PX = 112;
export const WINDOW_WIDE_PX = 640;
export const WINDOW_MIN_PER_LINE = 8;

// Letters per line for a content width: as many cells as fit, at least 8 and at most maxPerLine.
export function fitPerLine(contentWidth: number, maxPerLine: number): number {
  const wide = contentWidth >= WINDOW_WIDE_PX;
  const cellsWidth = contentWidth - (wide ? WINDOW_LABEL_PX : 0);
  const fit = Math.floor(cellsWidth / WINDOW_CELL_PX);
  return Math.min(maxPerLine, Math.max(WINDOW_MIN_PER_LINE, fit));
}

// A tape with at most this many lines draws every line, as it always did. Only a longer tape is windowed.
// 64 lines is 512 letters at 8 letters a line, so a 400 character Vigenere text at 320 px (50 lines at 8 a
// line) is never windowed. The RC4 keystream of 3000 bytes is 188 lines at 16 a line, so it is.
export const WINDOW_THRESHOLD_LINES = 64;

// The lines drawn beyond the ones on screen, above and below, so a short scroll shows drawn lines.
export const WINDOW_OVERSCAN_LINES = 6;

const NO_STARTS: ReadonlySet<number> = new Set<number>();

// The height of one line and the distance from one line to the next (the height plus the gap).
interface LineGeometry {
  pitch: number;
  height: number;
}

// A run of consecutive lines that are drawn. Both ends are line indexes, inclusive.
interface Run {
  first: number;
  last: number;
}

export interface TapeWindowProps {
  // The tapes to align, in row order (for example plaintext, key, ciphertext). They share one length.
  panes: readonly TapePane[];
  currentCell: number | null;
  // Key length: applies to panes whose role is key.
  groupEvery?: number | null;
  // Most characters per line. The window uses fewer when the panel is narrower.
  lineSize?: number;
  onCellClick?: (index: number) => void;
  // A tape with more lines than this is windowed. The default is WINDOW_THRESHOLD_LINES. A test passes
  // Infinity to draw every line, to compare the total height with a window that draws every line.
  windowAboveLines?: number;
}

// The runs of lines to draw: the lines on screen with their overscan, and the current line with its
// overscan when the current line is off screen (a jump). The result is sorted and merged.
export function drawRuns(
  lineCount: number,
  visible: Run,
  current: number,
  overscan: number,
): Run[] {
  const clamp = (line: number) => Math.min(Math.max(line, 0), lineCount - 1);
  const runs: Run[] = [
    {
      first: clamp(visible.first - overscan),
      last: clamp(visible.last + overscan),
    },
  ];
  if (
    current >= 0 &&
    current < lineCount &&
    (current < visible.first || current > visible.last)
  ) {
    runs.push({
      first: clamp(current - overscan),
      last: clamp(current + overscan),
    });
  }
  runs.sort((a, b) => a.first - b.first);
  const merged: Run[] = [];
  for (const run of runs) {
    const previous = merged[merged.length - 1];
    if (previous !== undefined && run.first <= previous.last + 1) {
      previous.last = Math.max(previous.last, run.last);
    } else {
      merged.push({ ...run });
    }
  }
  return merged;
}

// Several tapes aligned by column in one panel. Each text line shows the rows stacked, then a gap.
//
// A long tape is windowed: only the lines on screen (and the current line, when it is off screen), with an
// overscan, are drawn. The lines between the drawn runs are empty spacers of the right height, so the total
// height and the scroll position are those of a window that draws every line. A short tape draws every line.
// Find-in-page and screen readers reach only the drawn lines of a windowed tape (see the Freeze gate).
export function TapeWindow({
  panes,
  currentCell,
  groupEvery = null,
  lineSize = 16,
  onCellClick,
  windowAboveLines = WINDOW_THRESHOLD_LINES,
}: TapeWindowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  // Starts at lineSize so the first render, including pre-rendering, does not touch the DOM.
  const [perLine, setPerLine] = useState(lineSize);
  // The first and last line the scroll position shows. Read from the DOM after a scroll or a resize.
  const [visible, setVisible] = useState<Run>({ first: 0, last: 0 });
  // The measured geometry of the lines. Null until two neighbouring lines have been drawn.
  const [geometry, setGeometry] = useState<LineGeometry | null>(null);

  // Measures the panel's content width after mount and on every resize.
  useEffect(() => {
    const root = rootRef.current;
    if (root === null || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width !== undefined) {
        setPerLine(fitPerLine(width, lineSize));
      }
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [lineSize]);

  const length = panes[0]?.cells.length ?? 0;
  const lineCount = Math.ceil(length / perLine);
  const windowed = lineCount > windowAboveLines;
  const currentLine =
    currentCell === null ? -1 : Math.floor(currentCell / perLine);
  const starts = useMemo(
    () =>
      panes.map((pane) =>
        pane.role === "key" ? groupStarts(pane, groupEvery) : NO_STARTS,
      ),
    [panes, groupEvery],
  );

  // Measures the pitch from two neighbouring lines that are drawn next to each other (the same line index
  // plus one). Runs after every render: it reads two rectangles, and sets the state only when the value changed.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null || !windowed) {
      return;
    }
    const blocks = Array.from(
      root.querySelectorAll<HTMLElement>(":scope > .tape__block"),
    );
    for (let i = 0; i + 1 < blocks.length; i++) {
      const first = blocks[i];
      const second = blocks[i + 1];
      if (
        first === undefined ||
        second === undefined ||
        Number(second.dataset.lineIndex) !== Number(first.dataset.lineIndex) + 1
      ) {
        continue;
      }
      const a = first.getBoundingClientRect();
      const b = second.getBoundingClientRect();
      const pitch = b.top - a.top;
      if (!(pitch > 0) || !(a.height > 0)) {
        return;
      }
      setGeometry((previous) =>
        previous !== null &&
        Math.abs(previous.pitch - pitch) < 0.01 &&
        Math.abs(previous.height - a.height) < 0.01
          ? previous
          : { pitch, height: a.height },
      );
      return;
    }
  }, [windowed, lineCount, perLine, length, visible, currentLine]);

  // Reads the lines on screen from the scroll position. Called on scroll, after a jump scrolls, and after the
  // geometry or the number of lines changes.
  const readVisible = useCallback(() => {
    const root = rootRef.current;
    if (root === null || !windowed || geometry === null || lineCount === 0) {
      return;
    }
    const padding = parseFloat(getComputedStyle(root).paddingTop) || 0;
    const top = root.scrollTop - padding;
    const bottom = root.scrollTop + root.clientHeight - padding;
    const clamp = (line: number) => Math.min(Math.max(line, 0), lineCount - 1);
    const first = clamp(Math.floor(top / geometry.pitch));
    const last = clamp(Math.floor(bottom / geometry.pitch));
    setVisible((previous) =>
      previous.first === first && previous.last === last
        ? previous
        : { first, last },
    );
  }, [geometry, lineCount, windowed]);

  useLayoutEffect(() => {
    readVisible();
  }, [readVisible]);

  // Moves only this window's scrollTop, so following playback never scrolls the page. Then reads the lines on
  // screen at once, so the first paint after a jump draws the lines the scroll landed on (not a blank).
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null || currentLine < 0) {
      return;
    }
    const block = root.querySelector<HTMLElement>(
      `[data-line-index="${currentLine}"]`,
    );
    if (block !== null) {
      keepInView(root, block);
      readVisible();
    }
  }, [currentLine, perLine, geometry, readVisible]);

  const runs: Run[] = windowed
    ? drawRuns(lineCount, visible, currentLine, WINDOW_OVERSCAN_LINES)
    : lineCount > 0
      ? [{ first: 0, last: lineCount - 1 }]
      : [];

  const label = panes.map((pane) => pane.label).join(", ");

  // The spacers of a windowed tape. A line is `pitch` below the one before it, and the bottom margin of a
  // drawn line counts for the space after it. So the gap of k undrawn lines is k pitches. After the last
  // drawn line (when lines follow it) the spacer is the rest of the list, whose last line has no margin.
  const spacer = (key: string, height: number) => (
    <div key={key} aria-hidden="true" style={{ height }} />
  );
  const content: ReactNode[] = [];
  let previousLast = -1;
  for (const run of runs) {
    if (windowed && geometry !== null) {
      const gap = run.first - previousLast - 1;
      if (gap > 0) {
        content.push(spacer(`gap-${run.first}`, gap * geometry.pitch));
      }
    }
    for (let lineIndex = run.first; lineIndex <= run.last; lineIndex++) {
      const start = lineIndex * perLine;
      const end = Math.min(start + perLine, length);
      content.push(
        <div
          key={lineIndex}
          className="tape__block"
          data-line-index={lineIndex}
        >
          {panes.map((pane, paneIndex) => (
            <TapeRow
              key={pane.id}
              pane={pane}
              start={start}
              end={end}
              currentCell={currentCell}
              groupStarts={starts[paneIndex] ?? NO_STARTS}
              // The bar sits once, above the top row of the current line.
              bar={lineIndex === currentLine && paneIndex === 0}
              onCellClick={onCellClick}
            />
          ))}
        </div>,
      );
    }
    previousLast = run.last;
  }
  if (windowed && geometry !== null && runs.length > 0) {
    const after = previousLast < lineCount - 1;
    if (after) {
      const height =
        (lineCount - 2 - previousLast) * geometry.pitch + geometry.height;
      content.push(spacer("tail", height));
    }
  }

  return (
    <div
      ref={rootRef}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="group"
      aria-label={label}
      // The one tab stop for the whole window. Left and Right move the step through the player root.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="tape tape-window"
      onScroll={readVisible}
    >
      {content}
    </div>
  );
}
