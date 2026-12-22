/// <reference types="vite/client" />
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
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

// The plot fills the card width. Its height is about 140px, with a row of letters below.
const PLOT_HEIGHT = 140;
const LABEL_HEIGHT = 22;
const SVG_HEIGHT = PLOT_HEIGHT + LABEL_HEIGHT;
// Used until the card has been measured (and for the pre-rendered page).
const FALLBACK_WIDTH = 312;
// A bar fills this share of its letter slot.
const BAR_FILL = 0.75;
// Shared vertical scale: 0 to 20 percent.
const SCALE_MAX_PERCENT = 20;
// At or above this card width all 26 letters are labelled, otherwise every fifth one.
const ALL_LABELS_MIN_WIDTH = 300;
const SPARSE_LABEL_INDEXES = [0, 5, 10, 15, 20, 25];

export type ColumnHistogramsProps = {
  // ASCII letters of the analysed text (the page limits and debounces them).
  letters: string;
  // The initial column count, normally the suggested key length.
  keyLength: number;
  // Receives the candidate key built from the chosen key letters.
  onUseKey: (key: string) => void;
};

// One histogram per key column. Each bar is one ciphertext letter and keeps its height. A key
// letter change moves every bar left by whole letter slots, and a bar that passes A re-enters
// at Z, so the picture never shows a bar flying across the plot.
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
          <svg width="24" height="10" aria-hidden="true" focusable="false">
            <rect
              className="leak-legend__area"
              x="0"
              y="0"
              width="24"
              height="10"
            />
            <line className="leak-legend__line" x1="0" y1="0" x2="24" y2="0" />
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
  const rawCounts = countsOf(text);
  const percents = rawCounts.map((c) =>
    text.length === 0 ? 0 : (100 * c) / text.length,
  );

  // The offset is the unwrapped shift. It moves by the shorter way round, so a change from A to
  // Z is one step back and the bars never cross the whole plot.
  const [shiftSeen, setShiftSeen] = useState(shift);
  const [offset, setOffset] = useState(shift);
  if (shift !== shiftSeen) {
    const delta = shortestDelta(shiftSeen, shift);
    setShiftSeen(shift);
    setOffset((o) => o + delta);
  }

  const plotRef = useRef<HTMLDivElement>(null);
  const measured = useElementWidth(plotRef);
  const width = measured >= 40 ? measured : FALLBACK_WIDTH;
  const slot = width / ALPHABET;
  const clipId = `leak-clip-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;

  const [hover, setHover] = useState<number | null>(null);
  const [selected, setSelected] = useState(() => argMax(rawCounts));
  const readoutIndex = hover ?? selected;

  const fit = usable ? chiSquared(decodeText(text, shift)) : null;
  const common = mostCommon(text);
  const summary =
    common === null
      ? `Column ${position} of ${count}, 0 letters.`
      : `Column ${position} of ${count}, ${text.length} letters. Most common: ${common.letter} (${Math.round(common.percent)}%).`;

  const readout = usable
    ? `ciphertext ${LETTERS[readoutIndex]}, read as ${LETTERS[mod(readoutIndex - shift, ALPHABET)]}, ${Math.round(percents[readoutIndex] ?? 0)}%`
    : null;

  // Only a keyboard move is announced. The visible readout also follows the pointer, and reading out
  // every pointer move would flood a screen reader.
  const keyboardMoved = useRef(false);
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    if (!keyboardMoved.current) {
      return;
    }
    keyboardMoved.current = false;
    setAnnounced(
      usable
        ? `ciphertext ${LETTERS[selected]}, read as ${LETTERS[mod(selected - shift, ALPHABET)]}, ${Math.round(percents[selected] ?? 0)}%`
        : "",
    );
  }, [selected, usable, shift, percents]);

  // Ciphertext letter shown at a visible position (position p is the plaintext guess p).
  function letterAtPointer(event: PointerEvent<HTMLDivElement>): number {
    const rect = event.currentTarget.getBoundingClientRect();
    const p = Math.floor((event.clientX - rect.left) / (rect.width / ALPHABET));
    const clamped = Math.min(ALPHABET - 1, Math.max(0, p));
    return mod(clamped + shift, ALPHABET);
  }

  function onPlotKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      keyboardMoved.current = true;
      setHover(null);
      setSelected((s) => mod(s + step, ALPHABET));
    }
  }

  const base = Math.floor(offset / ALPHABET);
  const pad = (slot * (1 - BAR_FILL)) / 2;
  const barWidth = slot * BAR_FILL;
  const labelIndexes =
    width >= ALL_LABELS_MIN_WIDTH
      ? LETTERS.split("").map((_, i) => i)
      : SPARSE_LABEL_INDEXES;

  return (
    <section
      className={current ? "leak-hist leak-hist--current" : "leak-hist"}
      aria-label={`Column ${position} of ${count}`}
    >
      <p className="leak-hist__summary">{summary}</p>

      <div
        ref={plotRef}
        className="leak-hist__plot"
        tabIndex={0}
        role="group"
        aria-label={`Column ${position} letter distribution. Use the left and right arrow keys to read each ciphertext letter.`}
        onPointerMove={(event) => {
          if (usable) setHover(letterAtPointer(event));
        }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onPlotKeyDown}
      >
        <svg
          className="leak-hist__svg"
          width="100%"
          height={SVG_HEIGHT}
          viewBox={`0 0 ${width} ${SVG_HEIGHT}`}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={width} height={PLOT_HEIGHT} />
            </clipPath>
          </defs>

          <path
            className="leak-hist__english-area"
            d={englishArea(width, slot)}
          />
          <path className="leak-hist__english" d={englishEdge(slot)} />

          <g clipPath={`url(#${clipId})`}>
            <g
              className="leak-hist__shift"
              style={{ transform: `translateX(${-offset * slot}px)` }}
            >
              {usable
                ? [base - 1, base, base + 1].flatMap((m) =>
                    LETTERS.split("").map((_, j) => {
                      const scale =
                        Math.min(percents[j] ?? 0, SCALE_MAX_PERCENT) /
                        SCALE_MAX_PERCENT;
                      const active = j === readoutIndex;
                      return (
                        <rect
                          key={`${m}:${j}`}
                          className={
                            active
                              ? "leak-hist__bar leak-hist__bar--active"
                              : "leak-hist__bar"
                          }
                          data-cipher={j}
                          x={(j + ALPHABET * m) * slot + pad}
                          y={0}
                          width={barWidth}
                          height={PLOT_HEIGHT}
                          style={{ transform: `scaleY(${scale})` }}
                        />
                      );
                    }),
                  )
                : null}
            </g>
          </g>

          <line
            className="leak-hist__axis"
            x1={0}
            x2={width}
            y1={PLOT_HEIGHT}
            y2={PLOT_HEIGHT}
          />
          {labelIndexes.map((p) => (
            <text
              key={p}
              className="leak-hist__tick"
              x={p * slot + slot / 2}
              y={PLOT_HEIGHT + 16}
              textAnchor="middle"
            >
              {LETTERS[p]}
            </text>
          ))}
        </svg>
        {nothingYet ? (
          <p className="leak-hist__empty">Nothing to analyse yet</p>
        ) : null}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announced}
      </p>
      <p className="leak-hist__readout" aria-live="off">
        {readout ?? "\u00a0"}
      </p>

      <div className="leak-slider__row">
        <button
          type="button"
          className="leak-button leak-button--step"
          aria-label="Previous letter"
          onClick={() => onShift(mod(shift - 1, ALPHABET))}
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
                getAriaLabel={() => "Key letter"}
                getAriaValueText={(_formatted, value) => LETTERS[value] ?? ""}
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <button
          type="button"
          className="leak-button leak-button--step"
          aria-label="Next letter"
          onClick={() => onShift(mod(shift + 1, ALPHABET))}
        >
          <Icon name="chevron_right" size={16} />
        </button>
        <span className="leak-hist__letter role-key-text mono">
          <span className="leak-hist__diamond" aria-hidden="true" />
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

// Keeps the card's measured width in step with the layout.
function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function clampColumns(n: number): number {
  if (!Number.isFinite(n)) {
    return 1;
  }
  return Math.min(MAX_COLUMNS, Math.max(1, Math.round(n)));
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

// The shorter signed step from one shift to another, between -12 and 13.
function shortestDelta(from: number, to: number): number {
  const d = mod(to - from, ALPHABET);
  return d > 13 ? d - ALPHABET : d;
}

function countsOf(text: string): number[] {
  const counts = new Array<number>(ALPHABET).fill(0);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 65;
    if (code >= 0 && code < ALPHABET) {
      counts[code] = (counts[code] ?? 0) + 1;
    }
  }
  return counts;
}

function argMax(values: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < values.length; i++) {
    if ((values[i] ?? 0) > (values[best] ?? 0)) {
      best = i;
    }
  }
  return best;
}

function decodeText(text: string, shift: number): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 65;
    if (code < 0 || code >= ALPHABET) {
      continue;
    }
    out += LETTERS[mod(code - shift, ALPHABET)];
  }
  return out;
}

// The English frequency of each plaintext slot, as a filled step area.
function englishValue(p: number, plotHeight: number): number {
  const percent = ENGLISH_FREQUENCY_PERCENT[p] ?? 0;
  return (
    plotHeight -
    (Math.min(percent, SCALE_MAX_PERCENT) / SCALE_MAX_PERCENT) * plotHeight
  );
}

function englishEdge(slot: number): string {
  let d = `M0 ${englishValue(0, PLOT_HEIGHT)}`;
  for (let p = 0; p < ALPHABET; p++) {
    d += ` H${(p + 1) * slot}`;
    if (p < ALPHABET - 1) {
      d += ` V${englishValue(p + 1, PLOT_HEIGHT)}`;
    }
  }
  return d;
}

function englishArea(width: number, slot: number): string {
  let d = `M0 ${PLOT_HEIGHT}`;
  for (let p = 0; p < ALPHABET; p++) {
    d += ` V${englishValue(p, PLOT_HEIGHT)} H${(p + 1) * slot}`;
  }
  d += ` V${PLOT_HEIGHT} Z`;
  return width > 0 ? d : "";
}
