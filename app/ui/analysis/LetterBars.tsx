import { scaleBand, scaleLinear } from "d3-scale";
import { useNarrow } from "../useNarrow";
import "./leak.css";

// Twenty-six bars, A to Z. React owns the DOM; d3 supplies only the scales.
// Shared UI: this file must not import from app/algorithms (lint boundary).

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LETTER_LIST: readonly string[] = LETTERS.split("");
// On a phone the drawing is about as wide as the screen, so its 13px text is not scaled down.
const VIEW_WIDTH = 520;
const VIEW_WIDTH_NARROW = 340;
const MARGIN = { top: 12, right: 8, bottom: 26, left: 36 };
const MARGIN_LEFT_NARROW = 26;
const DEFAULT_HEIGHT = 160;
const DEFAULT_Y_MAX = 15;
const Y_TICKS = [0, 5, 10, 15];
// Steps for a scale above 15. The first step that leaves at most four intervals is used, so a larger scale
// gets its own labels instead of bars with none. Scales of 15 or lower keep Y_TICKS exactly as before.
const TICK_STEPS = [5, 10, 20, 25, 50, 100];
const MAX_INTERVALS = 4;

export type LetterRole = "plain" | "cipher" | "state";

type MarkerShape = "circle" | "triangle" | "square";

// Each role has a graphic colour token and a cue that does not depend on colour:
// the outline weight, a dotted outline for state, and a marker shape in the key.
const ROLE_LOOK: Record<
  LetterRole,
  { colour: string; edgeWidth: number; dash: string; marker: MarkerShape }
> = {
  plain: {
    colour: "var(--plain-graphic)",
    edgeWidth: 1,
    dash: "",
    marker: "circle",
  },
  cipher: {
    colour: "var(--cipher-graphic)",
    edgeWidth: 3,
    dash: "",
    marker: "triangle",
  },
  state: {
    colour: "var(--state-graphic)",
    edgeWidth: 2,
    dash: "1 2",
    marker: "square",
  },
};

export type LetterBarsProps = {
  // Percentages for A to Z, in letter order.
  values: readonly number[];
  // Optional English percentages for A to Z, drawn as a dashed step line.
  reference?: readonly number[];
  role: LetterRole;
  // The shared scale maximum, in percent. Every chart on a page uses the same value.
  yMax?: number;
  // Height in CSS pixels.
  height?: number;
  // Words put before the visually hidden summary, for example "Plaintext".
  label?: string;
  // The letter under each bar, in bar order. The default is A to Z. Twenty-six letters, one per bar.
  letters?: readonly string[];
};

// The y tick values for a scale maximum: the fixed ticks up to 15, and for a larger scale multiples of a step.
export function yTicksFor(yMax: number): number[] {
  if (yMax <= DEFAULT_Y_MAX) {
    return Y_TICKS.filter((tick) => tick <= yMax);
  }
  const step =
    TICK_STEPS.find(
      (candidate) => Math.floor(yMax / candidate) <= MAX_INTERVALS,
    ) ??
    TICK_STEPS[TICK_STEPS.length - 1] ??
    100;
  const ticks: number[] = [];
  for (let tick = 0; tick <= yMax; tick += step) {
    ticks.push(tick);
  }
  return ticks;
}

// Keeps a bad value from reaching the scale: NaN and negatives count as zero.
function clean(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

// The most common letter and its share, or null when every value is zero.
function mostCommon(
  values: readonly number[],
  letters: readonly string[],
): {
  letter: string;
  percent: number;
} | null {
  let best = -1;
  let bestValue = 0;
  for (let i = 0; i < letters.length; i++) {
    const value = clean(values[i]);
    if (value > bestValue) {
      best = i;
      bestValue = value;
    }
  }
  if (best < 0) {
    return null;
  }
  return { letter: letters[best] ?? "", percent: bestValue };
}

function summaryOf(
  values: readonly number[],
  label: string | undefined,
  letters: readonly string[],
): string {
  const prefix = label ? `${label}: ` : "";
  const top = mostCommon(values, letters);
  if (top === null) {
    return `${prefix}None is the most common letter.`;
  }
  return `${prefix}${top.letter} is the most common letter, ${top.percent.toFixed(1)} percent.`;
}

function MarkerIcon({ shape }: { shape: MarkerShape }) {
  const common = { fill: "var(--text)", stroke: "none" };
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
      data-marker={shape}
    >
      {shape === "circle" ? <circle cx={6} cy={6} r={4.5} {...common} /> : null}
      {shape === "triangle" ? (
        <polygon points="6,1.5 10.5,10.5 1.5,10.5" {...common} />
      ) : null}
      {shape === "square" ? (
        <rect
          x={1.5}
          y={1.5}
          width={9}
          height={9}
          fill="none"
          stroke="var(--text)"
          strokeWidth={1.5}
        />
      ) : null}
    </svg>
  );
}

// One bar per letter on a shared linear scale, with an optional English reference line.
export function LetterBars({
  values,
  reference,
  role,
  yMax = DEFAULT_Y_MAX,
  height = DEFAULT_HEIGHT,
  label,
  letters = LETTER_LIST,
}: LetterBarsProps) {
  const look = ROLE_LOOK[role];
  const narrow = useNarrow();
  const viewWidth = narrow ? VIEW_WIDTH_NARROW : VIEW_WIDTH;
  const plotLeft = narrow ? MARGIN_LEFT_NARROW : MARGIN.left;
  const plotRight = viewWidth - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = height - MARGIN.bottom;

  const x = scaleBand<string>()
    .domain([...letters])
    .range([plotLeft, plotRight])
    .paddingInner(0.2)
    .paddingOuter(0.1);
  const y = scaleLinear().domain([0, yMax]).range([plotBottom, plotTop]);
  // A value above the shared maximum is drawn at the top of the plot.
  const yOf = (value: number) => y(Math.min(clean(value), yMax));

  const bandWidth = x.bandwidth();
  const referenceSteps = reference
    ? letters.map((letter, i) => {
        const left = x(letter) ?? 0;
        const at = yOf(clean(reference[i]));
        return `M${left} ${at} H${left + bandWidth}`;
      })
    : [];

  return (
    <figure className="letter-bars" style={{ margin: 0 }}>
      {/* The marker is a key for the label beside it. Alone it would mean nothing, so it needs a label. */}
      {label === undefined ? null : (
        <div
          className="label-muted"
          aria-hidden="true"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBlockEnd: "4px",
          }}
        >
          <MarkerIcon shape={look.marker} />
          {label}
        </div>
      )}

      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${viewWidth} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", width: "100%", height, overflow: "visible" }}
      >
        {yTicksFor(yMax).map((tick) => (
          <text
            key={tick}
            data-tick={tick}
            x={plotLeft - 6}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize={13}
            className="mono"
            style={{ fill: "var(--text-2)" }}
          >
            {tick}
          </text>
        ))}

        {letters.map((letter, i) => {
          const value = clean(values[i]);
          const barY = yOf(value);
          return (
            <rect
              key={letter}
              data-letter={letter}
              x={x(letter) ?? 0}
              y={barY}
              width={bandWidth}
              height={plotBottom - barY}
              style={{
                fill: look.colour,
                stroke: look.colour,
                strokeWidth: `${look.edgeWidth}px`,
                strokeDasharray: look.dash,
              }}
            />
          );
        })}

        <line
          x1={plotLeft}
          x2={plotRight}
          y1={plotBottom}
          y2={plotBottom}
          style={{ stroke: "var(--text-2)", strokeWidth: 1 }}
        />

        {letters.map((letter) => (
          <text
            key={letter}
            data-axis={letter}
            x={(x(letter) ?? 0) + bandWidth / 2}
            y={plotBottom + 16}
            textAnchor="middle"
            fontSize={13}
            className="mono"
            style={{ fill: "var(--text-2)" }}
          >
            {letter}
          </text>
        ))}

        {reference ? (
          <path
            data-reference=""
            d={referenceSteps.join(" ")}
            fill="none"
            style={{
              stroke: "var(--text-2)",
              strokeWidth: 2,
              strokeDasharray: "6 4",
            }}
          />
        ) : null}
      </svg>

      <p className="leak-sr-only">{summaryOf(values, label, letters)}</p>
    </figure>
  );
}
