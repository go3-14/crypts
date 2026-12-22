/// <reference types="vite/client" />
import { useId, useState } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { Slider } from "@base-ui/react/slider";
import {
  bestShift,
  chiSquared,
  columnsOf,
  keyToString,
} from "../../../analysis/columns";
import { ENGLISH_FREQUENCY_PERCENT } from "../../../analysis/english";
import { mostCommon } from "../../../analysis/frequency";
import { Icon } from "../../../ui/Icon";
import "./leak.css";

const ALPHABET = 26;
const MAX_COLUMNS = 20;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Bars are 4px wide with 2px gaps, 96px high, on a shared 0 to 20 percent scale.
const BAR_WIDTH = 4;
const BAR_STEP = 6;
const PLOT_HEIGHT = 96;
const SCALE_MAX_PERCENT = 20;
const LABEL_ROOM = 16;
const HIST_WIDTH = (ALPHABET - 1) * BAR_STEP + BAR_WIDTH;
const HIST_HEIGHT = PLOT_HEIGHT + LABEL_ROOM;

// The English reference: a step line through each letter's English frequency.
const ENGLISH_PATH = englishStepPath();

export type ColumnHistogramsProps = {
  // ASCII letters of the analysed text (the page limits and debounces them).
  letters: string;
  // The initial column count, normally the suggested key length.
  keyLength: number;
  // Receives the candidate key built from the chosen key letters.
  onUseKey: (key: string) => void;
};

// One histogram per key column. Each Key letter slider subtracts its letter from the column,
// so the bars move against the fixed English line. The best fit is the shift with the lowest
// chi-squared value.
export function ColumnHistograms({
  letters,
  keyLength,
  onUseKey,
}: ColumnHistogramsProps) {
  const fieldId = useId();
  const [count, setCount] = useState(() => clampColumns(keyLength));
  const [seenKeyLength, setSeenKeyLength] = useState(keyLength);
  const [shifts, setShifts] = useState<number[]>(() =>
    Array.from({ length: MAX_COLUMNS }, () => 0),
  );
  const [dragging, setDragging] = useState(false);
  const [current, setCurrent] = useState(0);

  // The page can suggest a new key length while the reader works. Follow it, keep the shifts.
  if (keyLength !== seenKeyLength) {
    setSeenKeyLength(keyLength);
    setCount(clampColumns(keyLength));
  }

  const columns = columnsOf(letters, count);
  const index = Math.min(current, count - 1);
  const candidate = keyToString(shifts.slice(0, count));
  const nothingYet = letters.length < 2;

  function setShift(column: number, value: number) {
    setShifts((prev) => {
      const next = prev.slice();
      next[column] = value;
      return next;
    });
  }

  function bestFitAll() {
    setShifts((prev) => {
      const next = prev.slice();
      columns.forEach((text, i) => {
        if (text.length >= 2) {
          next[i] = bestShift(text).shift;
        }
      });
      return next;
    });
  }

  return (
    <div className="leak-hist-panel">
      <div className="leak-hist-controls">
        <label htmlFor={fieldId} className="leak-hist__label">
          Key length for columns
        </label>
        <NumberField.Root
          id={fieldId}
          className="leak-number"
          min={1}
          max={MAX_COLUMNS}
          value={count}
          onValueChange={(value) => {
            if (value !== null) {
              setCount(clampColumns(value));
            }
          }}
        >
          <NumberField.Decrement
            className="leak-number__step"
            aria-label="Decrease key length"
          >
            −
          </NumberField.Decrement>
          <NumberField.Input className="leak-number__input" />
          <NumberField.Increment
            className="leak-number__step"
            aria-label="Increase key length"
          >
            +
          </NumberField.Increment>
        </NumberField.Root>
      </div>

      {count === 1 ? (
        <p className="leak-hist__note">
          A key of length 1 is a Caesar cipher. The column chart is the whole
          text.
        </p>
      ) : null}

      <div className="leak-hist-controls">
        <button
          type="button"
          className="leak-button"
          onClick={bestFitAll}
          disabled={nothingYet}
        >
          Best fit for all columns
        </button>
        <span className="leak-legend">
          <svg width="24" height="8" aria-hidden="true" focusable="false">
            <line className="leak-legend__line" x1="0" y1="4" x2="24" y2="4" />
          </svg>
          English
        </span>
      </div>

      <div
        className={
          dragging ? "leak-hist-grid leak-hist--instant" : "leak-hist-grid"
        }
      >
        {columns.map((text, i) => (
          <ColumnPanel
            key={i}
            position={i + 1}
            count={count}
            text={text}
            shift={shifts[i] ?? 0}
            current={i === index}
            nothingYet={nothingYet}
            onShift={(value) => setShift(i, value)}
            onBestFit={() => {
              if (text.length >= 2) {
                setShift(i, bestShift(text).shift);
              }
            }}
            onDragging={setDragging}
          />
        ))}
      </div>

      <div className="leak-hist-nav">
        <button
          type="button"
          className="leak-button"
          onClick={() => setCurrent(Math.max(0, index - 1))}
          disabled={index === 0}
        >
          Previous column
        </button>
        <p className="label-muted">{`Column ${index + 1} of ${count}`}</p>
        <button
          type="button"
          className="leak-button"
          onClick={() => setCurrent(Math.min(count - 1, index + 1))}
          disabled={index >= count - 1}
        >
          Next column
        </button>
      </div>

      <div className="leak-candidate">
        <span className="label-muted">Candidate key</span>
        <span className="leak-candidate__key mono role-state-text">
          <span className="leak-candidate__marker" aria-hidden="true" />
          {candidate}
        </span>
        <button
          type="button"
          className="leak-button"
          onClick={() => onUseKey(candidate)}
        >
          Use this key
        </button>
      </div>

      <p className="label-muted">
        Each column is a Caesar cipher. Slide a column until its bars match the
        English line. The shift that fits is the key letter for that column.
        Short columns look noisy, so the best fit can be wrong.
      </p>
    </div>
  );
}

type ColumnPanelProps = {
  // 1-based column number.
  position: number;
  count: number;
  text: string;
  shift: number;
  current: boolean;
  nothingYet: boolean;
  onShift: (value: number) => void;
  onBestFit: () => void;
  onDragging: (active: boolean) => void;
};

function ColumnPanel({
  position,
  count,
  text,
  shift,
  current,
  nothingYet,
  onShift,
  onBestFit,
  onDragging,
}: ColumnPanelProps) {
  const usable = text.length >= 2;
  const counts = decodeCounts(text, shift);
  const common = mostCommon(text);
  const fit = usable ? chiSquared(decodeText(text, shift)) : null;
  const summary =
    common === null
      ? `Column ${position} of ${count}, 0 letters.`
      : `Column ${position} of ${count}, ${text.length} letters. Most common: ${common.letter} (${Math.round(common.percent)}%).`;

  return (
    <section
      className={current ? "leak-hist leak-hist--current" : "leak-hist"}
      aria-label={`Column ${position} of ${count}`}
    >
      <p className="leak-sr-only">{summary}</p>
      <p className="leak-hist__label" aria-hidden="true">
        {`Column ${position}`}
      </p>

      <div className="leak-hist__plot">
        <svg
          className="leak-hist__svg"
          width={HIST_WIDTH}
          height={HIST_HEIGHT}
          viewBox={`0 0 ${HIST_WIDTH} ${HIST_HEIGHT}`}
          aria-hidden="true"
          focusable="false"
        >
          {usable
            ? counts.map((c, i) => {
                const percent = (100 * c) / text.length;
                const scale =
                  Math.min(percent, SCALE_MAX_PERCENT) / SCALE_MAX_PERCENT;
                return (
                  <rect
                    key={i}
                    className="leak-hist__bar"
                    x={i * BAR_STEP}
                    y={0}
                    width={BAR_WIDTH}
                    height={PLOT_HEIGHT}
                    style={{ transform: `scaleY(${scale})` }}
                  />
                );
              })
            : null}
          <line
            className="leak-hist__axis"
            x1={0}
            x2={HIST_WIDTH}
            y1={PLOT_HEIGHT}
            y2={PLOT_HEIGHT}
          />
          <path className="leak-hist__english" d={ENGLISH_PATH} />
          <text className="leak-hist__tick" x={0} y={HIST_HEIGHT - 2}>
            A
          </text>
          <text
            className="leak-hist__tick"
            x={HIST_WIDTH}
            y={HIST_HEIGHT - 2}
            textAnchor="end"
          >
            Z
          </text>
        </svg>
        {nothingYet ? (
          <p className="leak-hist__empty">Nothing to analyse yet</p>
        ) : null}
      </div>

      <div className="leak-slider__row">
        <button
          type="button"
          className="leak-button leak-button--step"
          aria-label="Previous letter"
          onClick={() => onShift((shift + ALPHABET - 1) % ALPHABET)}
        >
          <Icon name="chevron_left" size={16} />
        </button>
        <Slider.Root
          className="leak-slider__root"
          value={shift}
          min={0}
          max={ALPHABET - 1}
          step={1}
          onValueChange={(value, details) => {
            onDragging(details.reason === "drag");
            onShift(value);
          }}
          onValueCommitted={() => onDragging(false)}
        >
          <Slider.Label className="leak-hist__label">Key letter</Slider.Label>
          <Slider.Control className="leak-slider__control">
            <Slider.Track className="leak-slider__track">
              <Slider.Indicator className="leak-slider__indicator" />
              <Slider.Thumb
                className="leak-slider__thumb"
                getAriaValueText={(_formatted, value) => LETTERS[value] ?? ""}
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <button
          type="button"
          className="leak-button leak-button--step"
          aria-label="Next letter"
          onClick={() => onShift((shift + 1) % ALPHABET)}
        >
          <Icon name="chevron_right" size={16} />
        </button>
        <span className="leak-hist__letter role-key-text" aria-hidden="true">
          {LETTERS[shift] ?? "A"}
        </span>
      </div>

      <div className="leak-hist__row">
        <p className="leak-hist__fit">
          {fit === null
            ? "Not enough letters"
            : `Fit: ${fit.toFixed(2)}, lower is better`}
        </p>
        <button
          type="button"
          className="leak-button"
          onClick={onBestFit}
          disabled={!usable}
        >
          Best fit
        </button>
      </div>
    </section>
  );
}

function clampColumns(n: number): number {
  if (!Number.isFinite(n)) {
    return 1;
  }
  return Math.min(MAX_COLUMNS, Math.max(1, Math.round(n)));
}

// Counts of the letters after subtracting the shift, so index i is the letter i of the
// plaintext guess.
function decodeCounts(text: string, shift: number): number[] {
  const counts = new Array<number>(ALPHABET).fill(0);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 65;
    if (code < 0 || code >= ALPHABET) {
      continue;
    }
    const decoded = (((code - shift) % ALPHABET) + ALPHABET) % ALPHABET;
    counts[decoded] = (counts[decoded] ?? 0) + 1;
  }
  return counts;
}

function decodeText(text: string, shift: number): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 65;
    if (code < 0 || code >= ALPHABET) {
      continue;
    }
    const decoded = (((code - shift) % ALPHABET) + ALPHABET) % ALPHABET;
    out += String.fromCharCode(65 + decoded);
  }
  return out;
}

function englishStepPath(): string {
  let d = "";
  ENGLISH_FREQUENCY_PERCENT.forEach((percent, i) => {
    const y =
      PLOT_HEIGHT -
      (Math.min(percent, SCALE_MAX_PERCENT) / SCALE_MAX_PERCENT) * PLOT_HEIGHT;
    const left = i * BAR_STEP;
    const right = left + BAR_WIDTH;
    d += i === 0 ? `M${left} ${y}` : ` H${left - 1} V${y}`;
    d += ` H${right}`;
  });
  return d;
}
