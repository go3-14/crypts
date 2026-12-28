import { scaleBand, scaleLinear } from "d3-scale";
import { RANDOM_IOC_REFERENCE, referenceById } from "../reference";
import type { LabModel } from "../model";
import { ValuesDisclosure, useNarrow } from "./TextAlternatives";

// Autocorrelation (lab section 6). Twenty bars show the match rate at each distance. The English line
// is measured per distance on Moby-Dick, and the random line is flat at the random index. The English
// shape is not flat, so the line is drawn per distance and never as one flat value (research Q7).

// On a phone the drawing is about as wide as the screen, so its 13px text is not scaled down.
const VIEW_WIDTH = 720;
const VIEW_WIDTH_NARROW = 340;
const HEIGHT = 200;
const MARGIN = { top: 12, right: 16, bottom: 44, left: 48 };
// The axis starts at 10 percent and grows to the largest match rate, bars and English line included (C-03), so
// no bar is drawn shorter than its value. The ticks come from the scale, as the axis always did at 10 percent.
const Y_MIN = 0.1;
const X_TICKS = [1, 5, 10, 15, 20];
const ENGLISH_SOURCE_ID = "moby-dick";

function percentText(value: number): string {
  return `${(value * 100).toFixed(1)}`;
}

// The distance with the largest match rate, or null when no distance has a value.
function largestDistance(values: readonly (number | null)[]): {
  distance: number;
  value: number;
} | null {
  let best: { distance: number; value: number } | null = null;
  for (let index = 0; index < values.length; index++) {
    const value = values[index] ?? null;
    if (value !== null && (best === null || value > best.value)) {
      best = { distance: index + 1, value };
    }
  }
  return best;
}

export function AutocorrelationSection({ model }: { model: LabModel }) {
  const narrow = useNarrow();
  if (model.emptyCopy.autocorrelation) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  const english = referenceById(ENGLISH_SOURCE_ID).autocorrelation;
  const distances = model.autocorrelation.map((_, index) => index + 1);
  const best = largestDistance(model.autocorrelation);
  const summary =
    best === null
      ? "No distance has enough letters for a match rate."
      : `The largest match rate is at distance ${best.distance}, ${percentText(best.value)} percent.`;

  const plotLeft = MARGIN.left;
  const viewWidth = narrow ? VIEW_WIDTH_NARROW : VIEW_WIDTH;
  const plotRight = viewWidth - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = HEIGHT - MARGIN.bottom;
  const x = scaleBand<number>()
    .domain(distances)
    .range([plotLeft, plotRight])
    .paddingInner(0.25)
    .paddingOuter(0.1);
  const largestValue = Math.max(
    0,
    ...model.autocorrelation.filter((value): value is number => value !== null),
    ...english,
  );
  const y = scaleLinear()
    .domain([0, Math.max(Y_MIN, largestValue)])
    .range([plotBottom, plotTop])
    .nice();
  const yTicks = y.ticks(5);
  const yOf = (value: number) => y(Math.max(value, 0));
  const band = x.bandwidth();

  const englishSteps = distances.map((distance, index) => {
    const left = x(distance) ?? 0;
    const at = yOf(english[index] ?? 0);
    return `M${left} ${at} H${left + band}`;
  });

  return (
    <div className="lab-autocorrelation">
      <p className="label-muted">
        For each distance k from 1 to 20, the bar shows how often a letter
        matches the letter k places later. A repeating key of length m makes the
        bars rise at multiples of m.
      </p>
      <p className="label-muted">
        Dashed line: English, measured on Moby-Dick at each distance. Dotted
        line: random, {RANDOM_IOC_REFERENCE.toFixed(4)} at every distance.
      </p>
      <div className="lab-autocorrelation__chart">
        <svg
          role="img"
          aria-label={summary}
          viewBox={`0 0 ${viewWidth} ${HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          className="lab-autocorrelation__svg"
        >
          {yTicks.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                className="lab-autocorrelation__grid"
                x1={plotLeft}
                x2={plotRight}
                y1={y(tick)}
                y2={y(tick)}
              />
              <text
                className="lab-autocorrelation__tick"
                x={plotLeft - 8}
                y={y(tick) + 4}
                textAnchor="end"
              >
                {tick.toFixed(2)}
              </text>
            </g>
          ))}

          {distances.map((distance) => {
            const value = model.autocorrelation[distance - 1] ?? null;
            if (value === null) {
              return null;
            }
            const barY = yOf(value);
            return (
              <rect
                key={`bar-${distance}`}
                data-lag={distance}
                className="lab-autocorrelation__bar"
                x={x(distance) ?? 0}
                y={barY}
                width={band}
                height={plotBottom - barY}
              />
            );
          })}

          <line
            className="lab-autocorrelation__axis"
            x1={plotLeft}
            x2={plotRight}
            y1={plotBottom}
            y2={plotBottom}
          />
          {X_TICKS.map((tick) => (
            <text
              key={`x-${tick}`}
              className="lab-autocorrelation__tick"
              x={(x(tick) ?? 0) + band / 2}
              y={plotBottom + 18}
              textAnchor="middle"
            >
              {tick}
            </text>
          ))}
          <text
            className="lab-autocorrelation__tick"
            x={(plotLeft + plotRight) / 2}
            y={HEIGHT - 6}
            textAnchor="middle"
          >
            Distance k (letters)
          </text>

          <path
            data-english=""
            className="lab-autocorrelation__english"
            d={englishSteps.join(" ")}
          />
          <line
            data-random=""
            className="lab-autocorrelation__random"
            x1={plotLeft}
            x2={plotRight}
            y1={y(RANDOM_IOC_REFERENCE)}
            y2={y(RANDOM_IOC_REFERENCE)}
          />
        </svg>
      </div>

      <p className="leak-sr-only">{summary}</p>

      <ValuesDisclosure
        label="Show the values"
        openLabel="Hide the values"
        narrow={narrow}
      >
        <table className="leak-table leak-table--compact">
          <caption className="leak-sr-only">
            Match rate at each distance, with the English value beside it
          </caption>
          <thead>
            <tr>
              <th scope="col">Distance</th>
              <th scope="col">Match rate</th>
              <th scope="col">English value</th>
            </tr>
          </thead>
          <tbody>
            {distances.map((distance) => {
              const value = model.autocorrelation[distance - 1] ?? null;
              return (
                <tr key={`row-${distance}`}>
                  <td data-label="Distance">{distance}</td>
                  <td data-label="Match rate">
                    {value === null ? "Not enough letters" : value.toFixed(3)}
                  </td>
                  <td data-label="English value">
                    {(english[distance - 1] ?? 0).toFixed(3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ValuesDisclosure>
    </div>
  );
}
