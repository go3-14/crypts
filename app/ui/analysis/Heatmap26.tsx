/// <reference types="vite/client" />
import { useState, type KeyboardEvent } from "react";
import { useRovingGrid } from "../views/useRovingGrid";
import "./Heatmap26.css";

// A 26 by 26 grid of counts as SVG (676 cells, so SVG and not canvas). React owns the DOM.
// The grid is one tab stop with roving arrow keys (useRovingGrid), and every cell has a name.
// It imports nothing from the algorithms or the engine, so Phase 4 can reuse it with its own
// labels, names and readout. The readout is the caller's, so the lab keeps its own copy.

const SIZE = 26;
// The gap between visible squares, in CSS pixels. The focus ring is drawn in this gap.
export const HEATMAP_GAP = 4;
// The label column and the header row, in CSS pixels.
export const HEATMAP_LABEL_WIDTH = 24;
// The default distance from one cell to the next (UI-SPEC C49). Each cell element is one pitch wide.
const DEFAULT_PITCH = 24;

export type HeatmapCell = { row: number; col: number; value: number };
// "keyboard" for focus, "pointer" for hover. The caller decides what a screen reader hears.
export type HeatmapSource = "keyboard" | "pointer";

export type Heatmap26Props = {
  // 26 rows of 26 counts. Missing or negative values count as zero.
  values: readonly (readonly number[])[];
  // 26 labels, used for the row and column headers and the default cell name.
  labels: readonly string[];
  // The accessible name of the grid.
  ariaLabel: string;
  // The name of one cell. The default is "P then Q: n".
  cellName?: (cell: HeatmapCell) => string;
  // Distance from one cell to the next, in CSS pixels. The visible square is the pitch minus the gap.
  cellPitch?: number;
  // Called when a cell takes keyboard focus, or when the pointer enters it.
  onFocus?: (cell: HeatmapCell, source: HeatmapSource) => void;
};

function cleanValue(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

// The fill of one cell. Zero, or an all-zero grid, takes the surface-2 fill with no ramp. Other
// values ramp from surface-1 to text-2 on a square-root scale of the largest count (UI-SPEC C48).
export function rampFill(value: number, max: number): string {
  if (value <= 0 || max <= 0) {
    return "var(--surface-2)";
  }
  const share = Math.round(Math.sqrt(value / max) * 100);
  return `color-mix(in srgb, var(--text-2) ${share}%, var(--surface-1))`;
}

function defaultName(labels: readonly string[], cell: HeatmapCell): string {
  return `${labels[cell.row] ?? ""} then ${labels[cell.col] ?? ""}: ${cell.value}`;
}

export function Heatmap26({
  values,
  labels,
  ariaLabel,
  cellName,
  cellPitch = DEFAULT_PITCH,
  onFocus,
}: Heatmap26Props) {
  const [current, setCurrent] = useState({ row: 0, col: 0 });
  const [focused, setFocused] = useState<{ row: number; col: number } | null>(
    null,
  );
  const grid = useRovingGrid({
    rows: SIZE,
    cols: SIZE,
    current,
    onCurrentChange: (row, col) => setCurrent({ row, col }),
    // Enter and Space do nothing here, but the default is stopped so Space does not scroll the page.
    onActivate: () => {},
  });

  const valueAt = (row: number, col: number) => cleanValue(values[row]?.[col]);
  let max = 0;
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      max = Math.max(max, valueAt(row, col));
    }
  }

  const square = cellPitch - HEATMAP_GAP;
  const width = HEATMAP_LABEL_WIDTH + SIZE * cellPitch;
  const indices = Array.from({ length: SIZE }, (_, index) => index);
  const nameOf = cellName ?? ((cell: HeatmapCell) => defaultName(labels, cell));

  // The grid frame takes keyboard events from its cells. The hook types them as HTML events, and
  // an SVG element passes the same event, so the handler is called with the event unchanged.
  const onGridKeyDown = (event: KeyboardEvent<SVGSVGElement>) =>
    grid.frameProps.onKeyDown(event as unknown as KeyboardEvent<HTMLElement>);

  return (
    <div className="heatmap26">
      <svg
        role="grid"
        aria-readonly="true"
        aria-label={ariaLabel}
        onKeyDown={onGridKeyDown}
        // The grid is not a tab stop of its own: the roving cell inside it is. A -1 value keeps the
        // frame focusable from script only.
        tabIndex={-1}
        width={width}
        height={width}
        viewBox={`0 0 ${width} ${width}`}
        className="heatmap26__svg"
        focusable="false"
      >
        {indices.map((col) => (
          <text
            key={`col-${col}`}
            className="heatmap26__label mono"
            aria-hidden="true"
            x={HEATMAP_LABEL_WIDTH + col * cellPitch + square / 2}
            y={HEATMAP_LABEL_WIDTH - 6}
            textAnchor="middle"
          >
            {labels[col] ?? ""}
          </text>
        ))}

        {indices.map((row) => (
          <g key={`row-${row}`} role="row" aria-label={labels[row] ?? ""}>
            <text
              className="heatmap26__label mono"
              aria-hidden="true"
              x={HEATMAP_LABEL_WIDTH - 6}
              y={HEATMAP_LABEL_WIDTH + row * cellPitch + square / 2 + 4.5}
              textAnchor="end"
            >
              {labels[row] ?? ""}
            </text>

            {indices.map((col) => {
              const value = valueAt(row, col);
              const cell: HeatmapCell = { row, col, value };
              const x = HEATMAP_LABEL_WIDTH + col * cellPitch;
              const y = HEATMAP_LABEL_WIDTH + row * cellPitch;
              const cellProps = grid.cellProps(row, col);
              return (
                <g
                  key={`cell-${row}-${col}`}
                  role="gridcell"
                  aria-label={nameOf(cell)}
                  data-cell={`${row},${col}`}
                  tabIndex={cellProps.tabIndex}
                  ref={(element) =>
                    cellProps.ref(element as unknown as HTMLElement | null)
                  }
                  className="heatmap26__cell"
                  onFocus={() => {
                    setCurrent({ row, col });
                    setFocused({ row, col });
                    onFocus?.(cell, "keyboard");
                  }}
                  onBlur={() => setFocused(null)}
                  onPointerEnter={() => onFocus?.(cell, "pointer")}
                >
                  <rect
                    className="heatmap26__hit"
                    x={x}
                    y={y}
                    width={cellPitch}
                    height={cellPitch}
                  />
                  <rect
                    data-visible=""
                    className="heatmap26__square"
                    x={x + 0.5}
                    y={y + 0.5}
                    width={square - 1}
                    height={square - 1}
                    style={{ fill: rampFill(value, max) }}
                  />
                </g>
              );
            })}
          </g>
        ))}

        {focused !== null ? (
          <rect
            data-testid="heatmap-focus-ring"
            className="heatmap26__ring"
            x={HEATMAP_LABEL_WIDTH + focused.col * cellPitch - 1}
            y={HEATMAP_LABEL_WIDTH + focused.row * cellPitch - 1}
            width={square + 2}
            height={square + 2}
          />
        ) : null}
      </svg>
    </div>
  );
}
