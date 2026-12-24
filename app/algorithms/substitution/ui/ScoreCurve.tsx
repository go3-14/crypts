// The score curve of the substitution search (plan 03-25, UI-SPEC "Search for the key", D-08). It is an SVG line
// drawn with d3 scale and shape maths only. React owns the DOM: d3 never mutates it. The points are decimated to
// at most CURVE_POINT_LIMIT before drawing, and each restart is a dashed marker with its number.
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { decimate, type CurveMarker, type CurvePoint } from "../results";
import "../page.css";

const WIDTH = 640;
const HEIGHT = 240;
const MARGIN = { top: 20, right: 16, bottom: 44, left: 64 };
const X_LABEL = "Swaps tried";
const Y_LABEL = "Score (higher is closer to English)";
const EMPTY_COPY = "The curve appears here once the search has scored a swap.";

export interface ScoreCurveProps {
  readonly points: readonly CurvePoint[];
  readonly markers: readonly CurveMarker[];
  // The best score so far, read aloud in a visually hidden summary. Null when there is none.
  readonly bestScore: number | null;
}

export function ScoreCurve({ points, markers, bestScore }: ScoreCurveProps) {
  if (points.length === 0) {
    return (
      <div className="score-curve">
        <p className="label-muted">{EMPTY_COPY}</p>
      </div>
    );
  }

  const drawn = decimate(points);
  let maxX = 1;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const point of drawn) {
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }
  for (const marker of markers) {
    maxX = Math.max(maxX, marker.x);
  }
  // A flat curve still gets a band, so its line sits in the middle of the plot.
  const span = maxY - minY;
  const pad = span > 0 ? span * 0.05 : 1;

  const x = scaleLinear()
    .domain([0, maxX])
    .range([MARGIN.left, WIDTH - MARGIN.right]);
  const y = scaleLinear()
    .domain([minY - pad, maxY + pad])
    .range([HEIGHT - MARGIN.bottom, MARGIN.top]);

  const path =
    line<CurvePoint>()
      .x((point) => x(point.x))
      .y((point) => y(point.y))(drawn) ?? "";
  const yFormat = y.tickFormat(4);
  const baseline = HEIGHT - MARGIN.bottom;

  return (
    <figure className="score-curve">
      <p className="field-label">Score by swap</p>
      <svg
        className="score-curve__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        focusable="false"
      >
        {x.ticks(5).map((tick) => (
          <g key={`x-${tick}`}>
            <line
              className="score-curve__grid"
              x1={x(tick)}
              x2={x(tick)}
              y1={MARGIN.top}
              y2={baseline}
            />
            <text
              className="score-curve__tick mono"
              x={x(tick)}
              y={baseline + 16}
              textAnchor="middle"
            >
              {x.tickFormat()(tick)}
            </text>
          </g>
        ))}
        {y.ticks(4).map((tick) => (
          <g key={`y-${tick}`}>
            <line
              className="score-curve__grid"
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text
              className="score-curve__tick mono"
              x={MARGIN.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="central"
            >
              {yFormat(tick)}
            </text>
          </g>
        ))}
        {markers.map((marker) => (
          <g key={`restart-${marker.restart}`}>
            <line
              className="score-curve__marker"
              x1={x(marker.x)}
              x2={x(marker.x)}
              y1={MARGIN.top}
              y2={baseline}
            />
            <text
              className="score-curve__marker-label mono"
              transform={`translate(${x(marker.x) + 4}, ${MARGIN.top + 4}) rotate(90)`}
            >
              {`Restart ${marker.restart}`}
            </text>
          </g>
        ))}
        <path
          className="score-curve__line"
          d={path}
          fill="none"
          data-drawn={drawn.length}
        />
        <text
          className="score-curve__axis mono"
          x={(MARGIN.left + WIDTH - MARGIN.right) / 2}
          y={HEIGHT - 6}
          textAnchor="middle"
        >
          {X_LABEL}
        </text>
        <text
          className="score-curve__axis mono"
          transform={`translate(14, ${(MARGIN.top + baseline) / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          {Y_LABEL}
        </text>
      </svg>
      {bestScore === null ? null : (
        <figcaption className="visually-hidden">
          {`Best score so far: ${bestScore.toFixed(1)}.`}
        </figcaption>
      )}
    </figure>
  );
}
