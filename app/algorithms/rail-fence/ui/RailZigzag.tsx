// The rail fence zigzag and its read-off (How it works items 1 to 3). The picture follows the step player. It
// draws only what the trace says has happened up to the step it is given: a letter appears on its rail at its
// placing step, and a ciphertext letter appears in the read-off at its reading step. Each reading step draws
// one link line, from the zigzag cell being read to its place in the read-off. No line is drawn while writing.
// Nothing here recalculates the cipher: every cell and link comes from the trace (buildRailTrace).
import { useLayoutEffect, useRef, useState } from "react";
import type { GridPane, Step, TapePane, Trace } from "../../../trace/types";
import "./RailZigzag.css";

// The pane ids the rail fence trace uses (trace.ts). The zigzag and the ciphertext tape are the only panes read.
const GRID_PANE = "grid";
const OUT_PANE = "out";

export interface RailZigzagProps {
  // The trace the player shows, and the index of the step it is showing.
  trace: Trace;
  index: number;
}

// What the picture shows at one step, read from the trace steps up to it.
interface Picture {
  rails: number;
  cols: number;
  // The zigzag cells, row by row, with null where no letter is written yet.
  cells: readonly (string | null)[];
  railLabels: readonly string[];
  // The ciphertext letters the read-off has so far, in reading order.
  readOff: readonly string[];
  // The zigzag cell each read-off letter came from, by read-off index.
  cellOfReadOff: ReadonlyMap<number, number>;
  // The zigzag cell this step places a letter on, or null.
  writing: number | null;
  // The zigzag cell this step reads, or null.
  reading: number | null;
  // The read-off index this step fills, or null.
  readingOut: number | null;
  // Zigzag cells whose letter has been read by this step or an earlier one.
  readSoFar: ReadonlySet<number>;
}

function gridOf(step: Step): GridPane {
  const pane = step.panes.find(
    (candidate): candidate is GridPane =>
      candidate.kind === "grid" && candidate.id === GRID_PANE,
  );
  if (pane === undefined) throw new Error("rail fence trace has no grid pane");
  return pane;
}

function outOf(step: Step): TapePane {
  const pane = step.panes.find(
    (candidate): candidate is TapePane =>
      candidate.kind === "tape" && candidate.id === OUT_PANE,
  );
  if (pane === undefined) throw new Error("rail fence trace has no out tape");
  return pane;
}

function pictureOf(trace: Trace, index: number): Picture {
  const step = trace.at(index);
  const grid = gridOf(step);
  const out = outOf(step);
  const cols = grid.cols;

  const cellOfReadOff = new Map<number, number>();
  const readSoFar = new Set<number>();
  let reading: number | null = null;
  let readingOut: number | null = null;
  // Walk the steps up to this one. A reading link ties a zigzag cell to a read-off letter.
  for (let j = 0; j <= index; j++) {
    for (const link of trace.at(j).links) {
      if (link.to.pane !== OUT_PANE || typeof link.to.cell !== "number") {
        continue;
      }
      const from = link.from.find((ref) => ref.pane === GRID_PANE);
      if (from === undefined || typeof from.cell !== "number") continue;
      cellOfReadOff.set(link.to.cell, from.cell);
      readSoFar.add(from.cell);
      if (j === index) {
        reading = from.cell;
        readingOut = link.to.cell;
      }
    }
  }

  const writeMark = step.marks.find(
    (mark) => mark.ref.pane === GRID_PANE && mark.mark === "write",
  );
  const writing =
    writeMark !== undefined && typeof writeMark.ref.cell === "number"
      ? writeMark.ref.cell
      : null;

  const readOff: string[] = [];
  for (let i = 0; i < (out.filled ?? 0); i++) {
    readOff.push(out.cells[i] === undefined ? "" : String(out.cells[i]));
  }

  return {
    rails: grid.rows,
    cols,
    cells: grid.cells.map((cell) => (cell === null ? null : String(cell))),
    railLabels: grid.rowLabels ?? [],
    readOff,
    cellOfReadOff,
    writing,
    reading,
    readingOut,
    readSoFar,
  };
}

// The link runs down from the cell being read, along the gap under the zigzag, and down to its read-off letter. Each
// column of the zigzag holds one letter, so the cells straight below the cell being read are empty and the first
// drop crosses no letter. The gap under the zigzag is clear of text too.
interface LinkLine {
  key: string;
  x1: number;
  y1: number;
  gapY: number;
  x2: number;
  y2: number;
}

// The distance from the bottom of the zigzag box to the horizontal part of the link.
const LINK_GAP_PX = 8;

function linkPath(line: LinkLine): string {
  return `M ${line.x1} ${line.y1} L ${line.x1} ${line.gapY} L ${line.x2} ${line.gapY} L ${line.x2} ${line.y2}`;
}

// Scrolls the zigzag box, and only the box, until the cell is inside it, with half a cell clear at each side so the
// outline of the current letter is never cut. The rail labels stay at the left, so the cell must clear them too.
// The page does not scroll: scrollIntoView would move the page too.
function revealInBox(box: HTMLElement, cell: HTMLElement): void {
  const frame = box.getBoundingClientRect();
  const visibleLeft = frame.left + box.clientLeft;
  const visibleRight = visibleLeft + box.clientWidth;
  const label = box.querySelector<HTMLElement>("th");
  const firstFree = label
    ? Math.max(visibleLeft, label.getBoundingClientRect().right)
    : visibleLeft;
  const rect = cell.getBoundingClientRect();
  const clear = rect.width / 2;
  if (rect.left < firstFree + clear) {
    box.scrollLeft -= firstFree + clear - rect.left;
  } else if (rect.right > visibleRight - clear) {
    box.scrollLeft += rect.right - (visibleRight - clear);
  }
}

const WRITE_CUE = "Writing";
const READ_CUE = "Reading";
const READ_COPY =
  "Read the rails one after another, from rail 1 to the last rail. The ciphertext is those letters in that order.";
const CAPTION =
  "The letters go down and up the rails. Reading row by row gives the ciphertext.";

export function RailZigzag({ trace, index }: RailZigzagProps) {
  const blockRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const readOffRef = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<LinkLine | null>(null);

  const picture = pictureOf(trace, index);
  const {
    rails,
    cols,
    cells,
    railLabels,
    readOff,
    cellOfReadOff,
    writing,
    reading,
    readingOut,
    readSoFar,
  } = picture;
  const current = writing ?? reading;
  const linkKey =
    reading !== null && readingOut !== null ? `${reading}>${readingOut}` : "";

  // The box follows the current cell, then the one link is measured. Positions depend on the layout, so they are
  // measured before paint, and again on resize and on scroll of the box.
  useLayoutEffect(() => {
    const block = blockRef.current;
    const scroller = scrollRef.current;
    const readOffBox = readOffRef.current;
    if (block === null || scroller === null || readOffBox === null) return;
    if (current !== null) {
      const cell = scroller.querySelector<HTMLElement>(
        `[data-cell="${current}"]`,
      );
      if (cell !== null) revealInBox(scroller, cell);
    }
    // The read-off is one row in its own box, so the letter being read is kept in view there too.
    if (readingOut !== null) {
      const out = readOffBox.querySelector<HTMLElement>(
        `[data-out="${readingOut}"]`,
      );
      if (out !== null) revealInBox(readOffBox, out);
    }
    const measure = () => {
      if (reading === null || readingOut === null) {
        setLine(null);
        return;
      }
      const from = block.querySelector<HTMLElement>(`[data-cell="${reading}"]`);
      const to = block.querySelector<HTMLElement>(`[data-out="${readingOut}"]`);
      if (from === null || to === null) {
        setLine(null);
        return;
      }
      const origin = block.getBoundingClientRect();
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      setLine({
        key: linkKey,
        x1: a.left + a.width / 2 - origin.left,
        y1: a.bottom - origin.top,
        gapY:
          scroller.getBoundingClientRect().bottom - origin.top + LINK_GAP_PX,
        x2: b.left + b.width / 2 - origin.left,
        y2: b.top - origin.top,
      });
    };
    measure();
    window.addEventListener("resize", measure);
    scroller.addEventListener("scroll", measure);
    readOffBox.addEventListener("scroll", measure);
    return () => {
      window.removeEventListener("resize", measure);
      scroller.removeEventListener("scroll", measure);
      readOffBox.removeEventListener("scroll", measure);
    };
  }, [trace, current, reading, readingOut, linkKey]);

  const rows = Array.from({ length: rails }, (_, r) => r);
  const colIndexes = Array.from({ length: cols }, (_, k) => k);
  // A line is shown only when it was measured for the link this step draws, so a stale line never appears.
  const shownLine = line !== null && line.key === linkKey ? line : null;

  return (
    <div className="rail-zigzag" ref={blockRef}>
      <p className="rail-zigzag__intro">{READ_COPY}</p>

      <div className="rail-zigzag__scroll" ref={scrollRef}>
        <table
          className="rail-zigzag__grid"
          aria-label={`Zigzag, ${rails} rails, ${cols} letters. Rows are rails.`}
        >
          <tbody>
            {rows.map((r) => {
              const cue =
                writing !== null && Math.floor(writing / cols) === r
                  ? WRITE_CUE
                  : reading !== null && Math.floor(reading / cols) === r
                    ? READ_CUE
                    : null;
              return (
                <tr key={r}>
                  <th scope="row" className="rail-zigzag__rail">
                    <span className="rail-zigzag__rail-name">
                      {railLabels[r] ?? `Rail ${r + 1}`}
                    </span>
                    {cue !== null ? (
                      <span className="rail-zigzag__cue">{cue}</span>
                    ) : null}
                  </th>
                  {colIndexes.map((k) => {
                    const cell = r * cols + k;
                    const letter = cells[cell] ?? null;
                    if (letter === null) {
                      return (
                        <td
                          key={k}
                          className="rail-zigzag__cell rail-zigzag__cell--null"
                        >
                          <span className="rail-zigzag__sr">empty</span>
                        </td>
                      );
                    }
                    const isCurrent = cell === current;
                    const isRead = readSoFar.has(cell);
                    const state = isCurrent
                      ? reading !== null
                        ? "current, reading"
                        : "current, writing"
                      : isRead
                        ? "read"
                        : null;
                    const classes = [
                      "rail-zigzag__cell",
                      "rail-zigzag__cell--letter",
                      isCurrent ? "rail-zigzag__cell--current" : "",
                    ]
                      .filter((name) => name !== "")
                      .join(" ");
                    return (
                      <td
                        key={k}
                        data-cell={cell}
                        data-current={isCurrent ? "true" : undefined}
                        className={classes}
                      >
                        {letter}
                        {isRead ? (
                          <span
                            className="rail-zigzag__tick"
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                        ) : null}
                        {state !== null ? (
                          <span className="rail-zigzag__sr">{state}</span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rail-zigzag__layer" aria-hidden="true">
        <svg
          className="rail-zigzag__links"
          focusable="false"
          data-measured={shownLine !== null ? "true" : "false"}
        >
          {shownLine !== null ? (
            <path
              key={shownLine.key}
              className="rail-zigzag__link"
              d={linkPath(shownLine)}
              fill="none"
            />
          ) : null}
        </svg>
      </div>

      <div className="rail-zigzag__readoff-scroll" ref={readOffRef}>
        <p className="rail-zigzag__readoff">
          {readOff.map((ch, i) => {
            const cell = cellOfReadOff.get(i);
            const rail = cell === undefined ? 0 : Math.floor(cell / cols);
            const position = cell === undefined ? 0 : (cell % cols) + 1;
            return (
              <span
                key={i}
                data-out={i}
                className="rail-zigzag__out"
                aria-label={`Ciphertext letter ${i + 1} is on rail ${rail + 1}, position ${position}.`}
              >
                {ch}
              </span>
            );
          })}
        </p>
      </div>
      <p className="rail-zigzag__caption label-muted">{CAPTION}</p>
    </div>
  );
}
