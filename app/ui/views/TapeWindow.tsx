import { useEffect, useMemo, useRef, useState } from "react";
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

const NO_STARTS: ReadonlySet<number> = new Set<number>();

export interface TapeWindowProps {
  // The tapes to align, in row order (for example plaintext, key, ciphertext). They share one length.
  panes: readonly TapePane[];
  currentCell: number | null;
  // Key length: applies to panes whose role is key.
  groupEvery?: number | null;
  // Most characters per line. The window uses fewer when the panel is narrower.
  lineSize?: number;
  onCellClick?: (index: number) => void;
}

// Several tapes aligned by column in one panel. Each text line shows the rows stacked, then a gap.
export function TapeWindow({
  panes,
  currentCell,
  groupEvery = null,
  lineSize = 16,
  onCellClick,
}: TapeWindowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  // Starts at lineSize so the first render, including pre-rendering, does not touch the DOM.
  const [perLine, setPerLine] = useState(lineSize);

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
  const currentLine =
    currentCell === null ? -1 : Math.floor(currentCell / perLine);
  const starts = useMemo(
    () =>
      panes.map((pane) =>
        pane.role === "key" ? groupStarts(pane, groupEvery) : NO_STARTS,
      ),
    [panes, groupEvery],
  );

  // Moves only this window's scrollTop, so following playback never scrolls the page.
  useEffect(() => {
    const root = rootRef.current;
    if (root === null || currentLine < 0) {
      return;
    }
    const block = root.querySelector<HTMLElement>(
      `[data-line-index="${currentLine}"]`,
    );
    if (block !== null) {
      keepInView(root, block);
    }
  }, [currentLine, perLine]);

  const lines = Array.from({ length: lineCount }, (_, lineIndex) => lineIndex);
  const label = panes.map((pane) => pane.label).join(", ");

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
    >
      {lines.map((lineIndex) => {
        const start = lineIndex * perLine;
        const end = Math.min(start + perLine, length);
        return (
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
          </div>
        );
      })}
    </div>
  );
}
