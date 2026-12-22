import { useEffect, useMemo, useRef } from "react";
import type { TapePane } from "../../trace/types";
import { keepInView } from "./scroll";
import { TapeRow, groupStarts } from "./TapeRow";
import "../player/player.css";

export interface TapeViewProps {
  pane: TapePane;
  // Index of the cell the current step writes, or null.
  currentCell: number | null;
  // Key length for the key row: a dashed divider starts every this many letters.
  groupEvery?: number | null;
  // Characters per line. Desktop uses 16.
  lineSize?: number;
  // The page makes one pane the tab stop, so several tapes do not add several.
  focusable?: boolean;
  onCellClick?: (index: number) => void;
}

// One pane as lines of cells. Each line is one row; the bar marks the current column on its line.
export function TapeView({
  pane,
  currentCell,
  groupEvery = null,
  lineSize = 16,
  focusable = true,
  onCellClick,
}: TapeViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lineCount = Math.ceil(pane.cells.length / lineSize);
  const currentLine =
    currentCell === null ? -1 : Math.floor(currentCell / lineSize);
  const starts = useMemo(
    () => groupStarts(pane, groupEvery),
    [pane, groupEvery],
  );

  // Keep the current line in view by moving the window's own scrollTop, never the page.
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
  }, [currentLine]);

  const lines = Array.from({ length: lineCount }, (_, lineIndex) => lineIndex);

  return (
    <div
      ref={rootRef}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="group"
      aria-label={pane.label}
      // The one tab stop for this tape. Left and Right move the step through the player root.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={focusable ? 0 : -1}
      className="tape tape-view"
    >
      {lines.map((lineIndex) => {
        const start = lineIndex * lineSize;
        const end = Math.min(start + lineSize, pane.cells.length);
        return (
          <div
            key={lineIndex}
            className="tape__block"
            data-line-index={lineIndex}
          >
            <TapeRow
              pane={pane}
              start={start}
              end={end}
              currentCell={currentCell}
              groupStarts={starts}
              bar={lineIndex === currentLine}
              onCellClick={onCellClick}
            />
          </div>
        );
      })}
    </div>
  );
}
