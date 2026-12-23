// What it leaks (BLCK-05, D-13). Two histograms from a real sample of AES output, drawn as SVG with
// d3-scale maths. React owns every DOM node; D3 only maps values to positions. The sample is
// computed in an effect, never during render, so the page still pre-renders in Node.
import { useEffect, useId, useState, type CSSProperties } from "react";
import { scaleLinear } from "d3-scale";
import {
  CHI_SQUARED_DF,
  UNIFORM_PERCENT,
  advanceLeakSample,
  chiSquared,
  finishLeakSample,
  startLeakSample,
  type LeakSample,
} from "../analysis/leak";

const SAMPLE_BLOCKS = 4096;
// One timer task encrypts at most this many blocks, so no task holds the main thread for the whole
// sample. 4096 blocks make 16 tasks.
const SAMPLE_SLICE_BLOCKS = 256;
const NARROW_QUERY = "(max-width: 640px)";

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

const OUTPUT_SCALE_MAX = 1.2;
const OUTPUT_TICKS = [0, 0.3, 0.6, 0.9, 1.2];
const INPUT_SCALE_MAX = 100;
const INPUT_TICKS = [0, 25, 50, 75, 100];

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

// The prop is named keyBytes, not key: React reserves the key prop and never passes it to a component.
export type WhatItLeaksProps = {
  // The page key, as bytes. Used only to encrypt the local counter sample. Never sent or stored.
  keyBytes: Uint8Array;
  // The key size in bits (128, 192 or 256). Recorded on the section for the page and tests.
  keySize: 128 | 192 | 256;
};

type ComputedSample = {
  keyBytes: Uint8Array;
  keySize: number;
  sample: LeakSample;
};

export function WhatItLeaks({ keyBytes, keySize }: WhatItLeaksProps) {
  const [computed, setComputed] = useState<ComputedSample | null>(null);
  const [narrow, setNarrow] = useState(false);

  // A stored sample counts only for the key it was made from. A new key is pending until its own
  // sample arrives, so no state has to be reset inside the effect.
  const sample =
    computed !== null &&
    computed.keyBytes === keyBytes &&
    computed.keySize === keySize
      ? computed.sample
      : null;

  // The sample is built in slices, one per timer task, so the pending line paints first and the page
  // stays responsive. The result is stored only after the last slice, so no partial sample is shown.
  // A key change or unmount cancels the pending slice, and its partial result is dropped.
  useEffect(() => {
    const accumulator = startLeakSample(keyBytes, SAMPLE_BLOCKS);
    let timer: number | undefined;
    const runSlice = () => {
      timer = undefined;
      const done = advanceLeakSample(accumulator, SAMPLE_SLICE_BLOCKS);
      if (done) {
        setComputed({
          keyBytes,
          keySize,
          sample: finishLeakSample(accumulator),
        });
      } else {
        timer = window.setTimeout(runSlice, 0);
      }
    };
    timer = window.setTimeout(runSlice, 0);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [keyBytes, keySize]);

  // The phone layout uses the shorter charts and one column. Read in an effect, never in render.
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const height = narrow ? HEIGHT_NARROW : HEIGHT_WIDE;
  const viewWidth = narrow ? VIEW_WIDTH_NARROW : VIEW_WIDTH;

  return (
    <section
      className="aes-leak"
      aria-labelledby="aes-leak-heading"
      data-key-size={keySize}
      style={{ display: "grid", gap: 24, minWidth: 0 }}
    >
      <h2 id="aes-leak-heading" className="heading" style={{ margin: 0 }}>
        What it leaks
      </h2>
      <p style={{ margin: 0 }}>
        No statistic here is expected to reveal anything about AES. This is not
        a proof of security. Real leaks come from misuse and from
        implementations.
      </p>

      {sample === null ? (
        <output className="label-muted" style={{ margin: 0, display: "block" }}>
          Computing the sample
        </output>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: narrow
                ? "minmax(0, 1fr)"
                : "repeat(2, minmax(0, 1fr))",
              gap: 24,
              minWidth: 0,
            }}
          >
            <Histogram
              title="Output bytes, 4,096 blocks"
              counts={sample.outputCounts}
              bytes={sample.bytes}
              scaleMax={OUTPUT_SCALE_MAX}
              ticks={OUTPUT_TICKS}
              fillVar="var(--cipher-graphic)"
              viewWidth={viewWidth}
              height={height}
              reference
              summary={outputSummary(sample.outputCounts)}
            />
            <Histogram
              title="Input bytes, the counter"
              counts={sample.inputCounts}
              bytes={sample.bytes}
              scaleMax={INPUT_SCALE_MAX}
              ticks={INPUT_TICKS}
              fillVar="var(--plain-graphic)"
              viewWidth={viewWidth}
              height={height}
              reference={false}
              summary={inputSummary(sample.inputCounts)}
            />
          </div>

          <p style={{ margin: 0 }}>
            {`Output bytes: chi-squared against uniform is ${chiSquared(sample.outputCounts).toFixed(1)} with ${CHI_SQUARED_DF} degrees of freedom. For uniform random bytes the average is ${CHI_SQUARED_DF}. A value near ${CHI_SQUARED_DF} means no flatness problem was found. It does not show that the cipher is secure.`}
          </p>
          <p style={{ margin: 0 }}>
            The counter histogram is peaked at 0, because most counter bytes are
            zero. That contrast is the point: the cipher output is flat, the
            input is not.
          </p>
          <p style={{ margin: 0 }}>
            A flat histogram does not prove security. Block modes leak more than
            the block cipher does, and the page for ECB mode is planned. Leaks
            in use come from misuse, such as reusing a key, and from
            implementations, such as timing and cache effects. Those are covered
            under How it breaks.
          </p>
        </>
      )}
    </section>
  );
}

// The output summary names a flat distribution only when the computed counts show it: the largest
// count is under twice the smallest.
function outputSummary(counts: readonly number[]): string {
  let minIndex = 0;
  let maxIndex = 0;
  counts.forEach((count, index) => {
    if (count < (counts[minIndex] ?? 0)) minIndex = index;
    if (count > (counts[maxIndex] ?? 0)) maxIndex = index;
  });
  const min = counts[minIndex] ?? 0;
  const max = counts[maxIndex] ?? 0;
  if (max < 2 * min) {
    return "Output bytes: no value is much more common than the others.";
  }
  return `Output bytes: ${maxIndex} is the most common value, at least twice as common as ${minIndex}.`;
}

// The input summary names the most common value from the computed histogram. Ties go to the lower
// value, so the sentence is true for any sample.
function inputSummary(counts: readonly number[]): string {
  let maxIndex = 0;
  counts.forEach((count, index) => {
    if (count > (counts[maxIndex] ?? 0)) maxIndex = index;
  });
  return `Input bytes: ${maxIndex} is the most common value.`;
}

type HistogramProps = {
  title: string;
  counts: readonly number[];
  bytes: number;
  scaleMax: number;
  ticks: readonly number[];
  fillVar: string;
  viewWidth: number;
  height: number;
  reference: boolean;
  summary: string;
};

// One histogram: 256 bars, one per byte value, drawn with React and d3 scales only.
function Histogram({
  title,
  counts,
  bytes,
  scaleMax,
  ticks,
  fillVar,
  viewWidth,
  height,
  reference,
  summary,
}: HistogramProps) {
  const rawId = useId();
  const titleId = `${rawId}-title`;
  const summaryId = `${rawId}-summary`;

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
