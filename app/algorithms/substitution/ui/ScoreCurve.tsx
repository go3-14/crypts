// The score curve of the substitution search (plan 03-25, UI-SPEC "Search for the key", D-08). It is an SVG line
// drawn with d3 scale and shape maths only. React owns the DOM: d3 never mutates it. The points are decimated to
// at most CURVE_POINT_LIMIT before drawing, and each restart is a dashed marker with its number. The viewBox is the
// width of the box the curve sits in, so its 13px text is drawn at 13px on every width instead of shrinking on a phone.
import { useEffect, useRef, useState, type RefObject } from "react";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { decimate, type CurveMarker, type CurvePoint } from "../results";
import "../page.css";

const FALLBACK_WIDTH = 640;
const MIN_WIDTH = 280;
const MAX_WIDTH = 960;
// The UI-SPEC heights: 240px on desktop, 200px on phone.
const PHONE_WIDTH = 480;
const MARGIN = { top: 20, right: 16, bottom: 44, left: 60 };
const X_LABEL = "Swaps tried";
const Y_LABEL = "Score (higher is closer to English)";
const EMPTY_COPY = "The curve appears here once the search has scored a swap.";
// The gap, in pixels, a restart label needs above the next one, so rotated labels never overlap. Restarts closer
// than this keep their dashed marker, and the table under the curve lists every restart.
const LABEL_GAP = 18;
// About one x tick every 80 pixels, and never fewer than two, so tick labels do not run together on a phone.
const TICK_PIXELS = 80;

export interface ScoreCurveProps {
  readonly points: readonly CurvePoint[];
  readonly markers: readonly CurveMarker[];
  // The best score so far, read aloud in a visually hidden summary. Null when there is none.
  readonly bestScore: number | null;
}

// The width of the box the curve sits in, measured once the page is in the browser. Until then the fallback is
// used, so the first render is the same on the server and in the browser.
function useBoxWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const update = () => {
      const measured = Math.round(element.clientWidth);
      if (measured > 0) {
        setWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, measured)));
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

export function ScoreCurve({ points, markers, bestScore }: ScoreCurveProps) {
  const [frameRef, width] = useBoxWidth();
  const height = width < PHONE_WIDTH ? 200 : 240;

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
  const baseline = height - MARGIN.bottom;

  const x = scaleLinear()
    .domain([0, maxX])
    .range([MARGIN.left, width - MARGIN.right]);
  const y = scaleLinear()
    .domain([minY - pad, maxY + pad])
    .range([baseline, MARGIN.top]);

  const path =
    line<CurvePoint>()
      .x((point) => x(point.x))
      .y((point) => y(point.y))(drawn) ?? "";
  const yFormat = y.tickFormat(4);
  const xTickCount = Math.max(
    2,
    Math.floor((width - MARGIN.left - MARGIN.right) / TICK_PIXELS),
  );
  // Marker labels that have room above the previous label. The first restart is always labelled.
  const labelled = new Set<number>();
  let lastLabelX = Number.NEGATIVE_INFINITY;
  for (const marker of markers) {
    const at = x(marker.x);
    if (at - lastLabelX >= LABEL_GAP) {
      labelled.add(marker.restart);
      lastLabelX = at;
    }
  }

  return (
    <figure className="score-curve">
      <p className="field-label">Score by swap</p>
      <p className="score-curve__y-label">{Y_LABEL}</p>
      <div ref={frameRef} className="score-curve__frame">
        <svg
          className="score-curve__svg"
          viewBox={`0 0 ${width} ${height}`}
          style={{ height }}
          aria-hidden="true"
          focusable="false"
        >
          {x.ticks(xTickCount).map((tick) => (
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
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
              />
              <text
                className="score-curve__tick mono"
                x={MARGIN.left - 6}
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
              {labelled.has(marker.restart) ? (
                <text
                  className="score-curve__marker-label mono"
                  transform={`translate(${x(marker.x) + 4}, ${MARGIN.top + 4}) rotate(90)`}
                >
                  {`Restart ${marker.restart}`}
                </text>
              ) : null}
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
            x={(MARGIN.left + width - MARGIN.right) / 2}
            y={height - 6}
            textAnchor="middle"
          >
            {X_LABEL}
          </text>
        </svg>
      </div>
      {bestScore === null ? null : (
        <figcaption className="visually-hidden">
          {`Best score so far: ${bestScore.toFixed(1)}.`}
        </figcaption>
      )}
    </figure>
  );
}
