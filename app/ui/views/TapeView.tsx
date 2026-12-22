import { useEffect, useMemo, useRef } from "react";
import { tapeValue } from "../../trace/adapters";
import type { Role, TapePane } from "../../trace/types";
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

const MARKER_PATHS: Record<Role, string | null> = {
  plain: null,
  key: "M6 0.5 L11.5 6 L6 11.5 L0.5 6 Z",
  cipher: "M6 1 L11.5 11 L0.5 11 Z",
  state: null,
  recovered:
    "M6 0.5 L7.5 4.3 L11.5 4.5 L8.4 7 L9.4 11.2 L6 8.9 L2.6 11.2 L3.6 7 L0.5 4.5 L4.5 4.3 Z",
};

// Each role has a distinct shape, so no two roles differ by colour alone.
function Marker({ role }: { role: Role }) {
  const common = {
    viewBox: "0 0 12 12",
    className: "tape__marker",
    "aria-hidden": true,
  };
  if (role === "plain") {
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      </svg>
    );
  }
  if (role === "state") {
    return (
      <svg {...common}>
        <rect
          x="1.5"
          y="1.5"
          width="9"
          height="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    );
  }
  const path = MARKER_PATHS[role];
  return (
    <svg {...common}>
      <path d={path ?? ""} fill="currentColor" />
    </svg>
  );
}

// Start indexes of key groups: a letter that begins a new group of groupEvery letters.
// Only letters count, so pass-through characters do not move the divider.
function groupStarts(pane: TapePane, groupEvery: number | null): Set<number> {
  const starts = new Set<number>();
  if (groupEvery === null || groupEvery < 1) {
    return starts;
  }
  let letters = 0;
  for (let index = 0; index < pane.cells.length; index++) {
    const value = tapeValue(pane, index);
    if (value === undefined || value === "") {
      continue;
    }
    if (letters > 0 && letters % groupEvery === 0) {
      starts.add(index);
    }
    letters += 1;
  }
  return starts;
}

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

  // Keep the current line in view inside the tape window, without moving the page more than needed.
  useEffect(() => {
    if (currentLine < 0) {
      return;
    }
    const line = rootRef.current?.querySelector(
      `[data-line-index="${currentLine}"]`,
    );
    line?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "auto",
    });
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
      className={`tape tape--${pane.role}`}
    >
      {lines.map((lineIndex) => {
        const start = lineIndex * lineSize;
        const end = Math.min(start + lineSize, pane.cells.length);
        const cells = Array.from(
          { length: end - start },
          (_, offset) => start + offset,
        );
        return (
          <div
            key={lineIndex}
            className="tape__line"
            data-line-index={lineIndex}
          >
            <div className="tape__label">
              <Marker role={pane.role} />
              <span>{pane.label}</span>
            </div>
            <div className="tape__cells">
              {cells.map((index) => {
                const value = tapeValue(pane, index);
                const classes = ["tape__cell"];
                let text = "";
                let title: string | undefined;
                if (value === undefined) {
                  classes.push("tape__cell--pending");
                  text = "\u00B7";
                } else if (value === "") {
                  classes.push("tape__cell--unused");
                  title = "not used";
                } else {
                  text = String(value);
                }
                if (starts.has(index)) {
                  classes.push("tape__cell--group");
                }
                if (index === currentCell) {
                  classes.push("tape__cell--current");
                }
                return (
                  // Pointer shortcut only: the tape is one tab stop, so keyboard users move with the arrows.
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                  <span
                    key={index}
                    className={classes.join(" ")}
                    data-cell-index={index}
                    title={title}
                    onClick={() => onCellClick?.(index)}
                  >
                    {text}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
