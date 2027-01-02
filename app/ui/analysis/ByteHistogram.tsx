// A chart of the 256 byte values, drawn as SVG with d3-scale maths. React owns every DOM node.
import { useId, type CSSProperties } from "react";
import { scaleLinear } from "d3-scale";
import { UNIFORM_PERCENT } from "../../analysis/byteCounts";

// Each chart is drawn in its own coordinate space and scaled into its box, so bar heights and
// the reference line keep their true proportions at every width. Labels are 13 px, the scale's
// label size, in that space.
const VIEW_WIDTH = 480;
// On phones the view box is as wide as the chart box (about 280 px at 320 px), so one unit is one pixel
// and the 13 px labels render at 13 px. A wider box would shrink them below 11 px.
const VIEW_WIDTH_NARROW = 280;
const HEIGHT_WIDE = 240;
const HEIGHT_NARROW = 200;
// The top margin holds two label rows: the uniform label (row 1) and the scale label (row 2), both inside the box.
const MARGIN = { top: 56, right: 16, bottom: 44, left: 48 };
const X_TICKS = [0, 64, 128, 192, 255];
const BYTE_MAX = 255;
const BAR_FILL = 0.8;
// The label size of the chart text, the Label role of the UI spec (13 px).
const LABEL_SIZE = 13;

// The scale of a flat chart, shared by every page so the charts can be compared.
export const FLAT_SCALE_MAX = 1.2;
export const FLAT_TICKS = [0, 0.3, 0.6, 0.9, 1.2];
// Visually hidden, but still read by screen readers.
const SR_ONLY: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};

const FIGURE: CSSProperties = {
  margin: 0,
  minWidth: 0,
  display: "grid",
  gap: 8,
};

const CAPTION: CSSProperties = {
  margin: 0,
  fontSize: 16,
  fontWeight: 600,
};

// The summary names a flat distribution only when the computed counts show it: the largest
// count is under twice the smallest.
export function flatSummary(name: string, counts: readonly number[]): string {
  let minIndex = 0;
  let maxIndex = 0;
  counts.forEach((count, index) => {
    if (count < (counts[minIndex] ?? 0)) minIndex = index;
    if (count > (counts[maxIndex] ?? 0)) maxIndex = index;
  });
  const min = counts[minIndex] ?? 0;
  const max = counts[maxIndex] ?? 0;
  if (max < 2 * min) {
    return `${name}: no value is much more common than the others.`;
  }
  return `${name}: ${maxIndex} is the most common value, at least twice as common as ${minIndex}.`;
}

export interface ByteHistogramProps {
  title: string;
  counts: readonly number[];
  bytes: number;
  scaleMax: number;
  ticks: readonly number[];
  fillVar: string;
  // The phone layout: a shorter and narrower chart, so its labels keep their size.
  narrow: boolean;
  reference: boolean;
  summary: string;
}

// One histogram: 256 bars, one per byte value, drawn with React and d3 scales only.
export function ByteHistogram({
  title,
  counts,
  bytes,
  scaleMax,
  ticks,
  fillVar,
  narrow,
  reference,
  summary,
}: ByteHistogramProps) {
  const rawId = useId();
  const titleId = `${rawId}-title`;
  const summaryId = `${rawId}-summary`;

  const height = narrow ? HEIGHT_NARROW : HEIGHT_WIDE;
  const viewWidth = narrow ? VIEW_WIDTH_NARROW : VIEW_WIDTH;
  const plotLeft = MARGIN.left;
  const plotRight = viewWidth - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = height - MARGIN.bottom;

  const x = scaleLinear().domain([0, BYTE_MAX]).range([plotLeft, plotRight]);
  const y = scaleLinear().domain([0, scaleMax]).range([plotBottom, plotTop]);
  // Bars are one slot wide per byte value, centred on the value's X position.
  const slot = (plotRight - plotLeft) / (BYTE_MAX + 1);
  const barWidth = slot * BAR_FILL;
  const percentOf = (count: number) => (count / bytes) * 100;
  const yOf = (percent: number) => y(Math.min(Math.max(percent, 0), scaleMax));
  const scaleLabel = `Scale 0 to ${scaleMax}% of bytes`;

  return (
    <figure style={FIGURE}>
      <figcaption id={titleId} style={CAPTION}>
        {title}
      </figcaption>
      <svg
        role="img"
        aria-labelledby={titleId}
        aria-describedby={summaryId}
        viewBox={`0 0 ${viewWidth} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: "100%", height, display: "block" }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={plotLeft}
              x2={plotRight}
              y1={yOf(tick)}
              y2={yOf(tick)}
              stroke="var(--hair)"
              strokeWidth={1}
            />
            <text
              x={plotLeft - 6}
              y={yOf(tick) + 4}
              textAnchor="end"
              fontSize={LABEL_SIZE}
              fill="var(--text-3)"
            >
              {`${tick}%`}
            </text>
          </g>
        ))}

        <text
          x={plotLeft}
          y={plotTop - 14}
          fontSize={LABEL_SIZE}
          fill="var(--text-3)"
        >
          {scaleLabel}
        </text>

        {counts.map((count, value) => {
          const top = yOf(percentOf(count));
          return (
            <rect
              key={value}
              x={x(value) - barWidth / 2}
              y={top}
              width={barWidth}
              height={Math.max(plotBottom - top, 0)}
              fill={fillVar}
            />
          );
        })}

        <line
          x1={plotLeft}
          x2={plotRight}
          y1={plotBottom}
          y2={plotBottom}
          stroke="var(--text-3)"
          strokeWidth={1}
        />
        {X_TICKS.map((tick) => (
          <text
            key={tick}
            x={x(tick)}
            y={plotBottom + 16}
            textAnchor={
              tick === BYTE_MAX ? "end" : tick === 0 ? "start" : "middle"
            }
            fontSize={LABEL_SIZE}
            fill="var(--text-3)"
          >
            {tick}
          </text>
        ))}
        <text
          x={(plotLeft + plotRight) / 2}
          y={height - 8}
          textAnchor="middle"
          fontSize={LABEL_SIZE}
          fill="var(--text-3)"
        >
          Byte value (0 to 255)
        </text>

        {reference ? (
          <>
            <line
              x1={plotLeft}
              x2={plotRight}
              y1={yOf(UNIFORM_PERCENT)}
              y2={yOf(UNIFORM_PERCENT)}
              stroke="var(--text)"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            {/* The label sits in the band above the plot, clear of every bar and grid line, on the row above
                the scale label. The bars never rise above the top of the plot (the scale maximum). */}
            <text
              x={plotRight}
              y={plotTop - 30}
              textAnchor="end"
              fontSize={LABEL_SIZE}
              fill="var(--text)"
              stroke="var(--bg)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {`Uniform, ${UNIFORM_PERCENT.toFixed(2)}% per value`}
            </text>
          </>
        ) : null}
      </svg>
      <p id={summaryId} style={SR_ONLY}>
        {summary}
      </p>
    </figure>
  );
}
