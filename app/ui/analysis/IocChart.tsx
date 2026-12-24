/// <reference types="vite/client" />
import { useId } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { scaleBand, scaleLinear } from "d3-scale";
import {
  flagFor,
  type LengthFlag,
  type LengthScore,
} from "../../analysis/candidates";
import { ENGLISH_IOC, RANDOM_IOC } from "../../analysis/english";
import "./leak.css";

// The chart is drawn in its own coordinate space. Desktop uses the full 720 by 240 space at
// its real size. Phone keeps the same size and scrolls sideways inside its wrapper, so the
// labels stay readable.
const VIEW_WIDTH = 720;
const HEIGHT_WIDE = 240;
const HEIGHT_NARROW = 200;
const MARGIN = { top: 44, right: 120, bottom: 50, left: 48 };
// A generous width for one character of a 13px flag label, used to see whether two labels meet.
const FLAG_CHAR_WIDTH = 7.5;
const Y_MAX = 0.08;
const Y_TICKS = [0, 0.02, 0.04, 0.06, 0.08];

// Wording. Each default is the Vigenère copy, so the Vigenère page renders unchanged.
const DEFAULT_WORDS = {
  top: "Top",
  multiple: "Multiple of top",
  suggested: "Suggested",
  empty: "Nothing to analyse yet",
};

function defaultSummary(top: number | null, suggested: number | null): string {
  return top === null
    ? "Index of coincidence by key length. Nothing to analyse yet."
    : `Index of coincidence by key length. Top length ${top}${
        suggested !== null ? `, suggested length ${suggested}` : ""
      }.`;
}

export type IocChartProps = {
  // One entry for each key length from 1 to 20.
  scores: readonly LengthScore[];
  // The suggested length (the shortest one near the top), or null.
  suggested: number | null;
  // The length with the highest mean, or null.
  top: number | null;
  narrow?: boolean;
  topWord?: string;
  multipleWord?: string;
  suggestedWord?: string;
  emptyText?: string;
  summarize?: (top: number | null, suggested: number | null) => string;
};

// Index of coincidence by key length, drawn with React and d3 scales only (no DOM mutation).
export function IocChart({
  scores,
  suggested,
  top,
  narrow = false,
  topWord = DEFAULT_WORDS.top,
  multipleWord = DEFAULT_WORDS.multiple,
  suggestedWord = DEFAULT_WORDS.suggested,
  emptyText = DEFAULT_WORDS.empty,
  summarize = defaultSummary,
}: IocChartProps) {
  const flagText: Record<LengthFlag, string> = {
    top: topWord,
    multiple: multipleWord,
    "not-enough-letters": "Not enough letters",
    none: "",
  };
  const rawId = useId();
  const patternId = `leak-hatch-${rawId.replace(/[^A-Za-z0-9_-]/g, "")}`;

  const height = narrow ? HEIGHT_NARROW : HEIGHT_WIDE;
  const plotLeft = MARGIN.left;
  const plotRight = VIEW_WIDTH - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = height - MARGIN.bottom;

  const lengths = scores.map((s) => s.length);
  const x = scaleBand<number>()
    .domain(lengths)
    .range([plotLeft, plotRight])
    .paddingInner(0.3)
    .paddingOuter(0.1);
  const y = scaleLinear().domain([0, Y_MAX]).range([plotBottom, plotTop]);
  // A mean above the fixed scale is drawn at the top of the plot.
  const yOf = (value: number) => y(Math.min(value, Y_MAX));
  const centreOf = (length: number) => (x(length) ?? 0) + x.bandwidth() / 2;

  const hasData = scores.some((s) => s.meanIoc !== null);
  const topMean =
    top === null
      ? null
      : (scores.find((s) => s.length === top)?.meanIoc ?? null);
  const suggestedMean =
    suggested === null
      ? null
      : (scores.find((s) => s.length === suggested)?.meanIoc ?? null);
  // When the suggested length is the top length, the Suggested label goes above the Top label.
  const sameBar = suggested !== null && suggested === top;

  // Two labels on nearby bars would run into each other, so the Suggested label moves above both.
  const labelsMeet =
    top !== null &&
    suggested !== null &&
    Math.abs(centreOf(top) - centreOf(suggested)) <
      ((topWord.length + suggestedWord.length) * FLAG_CHAR_WIDTH) / 2 + 8 &&
    Math.abs(yOf(topMean ?? 0) - yOf(suggestedMean ?? 0)) < 18;
  const suggestedLabelY =
    sameBar || labelsMeet
      ? Math.min(yOf(suggestedMean ?? 0), yOf(topMean ?? 0)) - 40
      : yOf(suggestedMean ?? 0) - 22;

  const label = summarize(top, suggested);

  const table = (
    <table className="leak-table leak-table--compact">
      <caption className="leak-sr-only">
        Index of coincidence for each key length
      </caption>
      <thead>
        <tr>
          <th scope="col">Length</th>
          <th scope="col">Mean index of coincidence</th>
          <th scope="col">Flag</th>
        </tr>
      </thead>
      <tbody>
        {scores.map((score) => {
          const flag = flagFor(score.length, scores);
          return (
            <tr key={score.length}>
              <td data-label="Length">{score.length}</td>
              <td data-label="Mean index of coincidence">
                {score.meanIoc === null
                  ? "Not enough letters"
                  : score.meanIoc.toFixed(3)}
              </td>
              <td data-label="Flag">{flagText[flag]}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const svgStyle = narrow
    ? { width: VIEW_WIDTH, height: HEIGHT_NARROW }
    : { width: "100%", height: HEIGHT_WIDE };

  return (
    <div className="leak-ioc">
      <div className="leak-ioc__scroll">
        <svg
          role="img"
          aria-label={label}
          viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="leak-ioc__svg"
          style={svgStyle}
        >
          <defs>
            <pattern
              id={patternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line className="leak-ioc__hatch" x1="0" y1="0" x2="0" y2="6" />
            </pattern>
          </defs>

          {Y_TICKS.map((value) => (
            <g key={value}>
              <line
                className="leak-ioc__grid"
                x1={plotLeft}
                x2={plotRight}
                y1={y(value)}
                y2={y(value)}
              />
              <text
                className="leak-ioc__tick"
                x={plotLeft - 8}
                y={y(value) + 5}
                textAnchor="end"
              >
                {value.toFixed(2)}
              </text>
            </g>
          ))}

          {scores.map((score) => {
            if (score.meanIoc === null) {
              return null;
            }
            const flag = flagFor(score.length, scores);
            const barY = yOf(score.meanIoc);
            const barHeight = plotBottom - barY;
            const common = {
              x: x(score.length) ?? 0,
              y: barY,
              width: x.bandwidth(),
              height: barHeight,
              "data-bar": score.length,
              "data-flag": flag,
            };
            if (flag === "top") {
              return (
                <rect
                  key={score.length}
                  {...common}
                  className="leak-ioc__bar--top"
                />
              );
            }
            if (flag === "multiple") {
              return (
                <rect
                  key={score.length}
                  {...common}
                  className="leak-ioc__bar--multiple"
                  fill={`url(#${patternId})`}
                />
              );
            }
            return (
              <rect
                key={score.length}
                {...common}
                className="leak-ioc__bar--other"
              />
            );
          })}

          <line
            className="leak-ioc__axis"
            x1={plotLeft}
            x2={plotRight}
            y1={plotBottom}
            y2={plotBottom}
          />

          {lengths.map((length) => (
            <text
              key={length}
              className="leak-ioc__tick"
              x={centreOf(length)}
              y={plotBottom + 18}
              textAnchor="middle"
            >
              {length}
            </text>
          ))}
          <text
            className="leak-ioc__axis-label"
            x={(plotLeft + plotRight) / 2}
            y={height - 8}
            textAnchor="middle"
          >
            Key length (letters)
          </text>

          <line
            className="leak-ioc__ref-random"
            x1={plotLeft}
            x2={plotRight}
            y1={y(RANDOM_IOC)}
            y2={y(RANDOM_IOC)}
          />
          <text
            className="leak-ioc__ref-label"
            x={plotRight + 8}
            y={y(RANDOM_IOC) + 5}
          >
            {`Random ${RANDOM_IOC.toFixed(3)}`}
          </text>
          <line
            className="leak-ioc__ref-english"
            x1={plotLeft}
            x2={plotRight}
            y1={y(ENGLISH_IOC)}
            y2={y(ENGLISH_IOC)}
          />
          <text
            className="leak-ioc__ref-label"
            x={plotRight + 8}
            y={y(ENGLISH_IOC) + 5}
          >
            {`English ${ENGLISH_IOC.toFixed(3)}`}
          </text>

          {top !== null && topMean !== null ? (
            <text
              className="leak-ioc__flag"
              x={centreOf(top)}
              y={yOf(topMean) - 22}
              textAnchor="middle"
            >
              {topWord}
            </text>
          ) : null}

          {suggested !== null && suggestedMean !== null ? (
            <g>
              <polygon
                className="leak-ioc__diamond"
                points={diamondPoints(
                  centreOf(suggested),
                  yOf(suggestedMean) - 10,
                )}
              />
              <text
                className="leak-ioc__flag"
                x={centreOf(suggested)}
                y={suggestedLabelY}
                textAnchor="middle"
              >
                {suggestedWord}
              </text>
            </g>
          ) : null}

          {hasData ? null : (
            <text
              className="leak-ioc__empty"
              x={(plotLeft + plotRight) / 2}
              y={(plotTop + plotBottom) / 2}
              textAnchor="middle"
            >
              {emptyText}
            </text>
          )}
        </svg>
      </div>

      <p className="label-muted">
        Multiples of the true key length score as high as the length itself, so
        the suggested length is the shortest one near the top, not the highest
        bar.
      </p>

      {narrow ? (
        table
      ) : (
        <Collapsible.Root className="leak-collapsible">
          <Collapsible.Trigger className="leak-button">
            Show values
          </Collapsible.Trigger>
          <Collapsible.Panel keepMounted className="leak-collapsible__panel">
            {table}
          </Collapsible.Panel>
        </Collapsible.Root>
      )}
    </div>
  );
}

function diamondPoints(cx: number, cy: number): string {
  const r = 6;
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
}
