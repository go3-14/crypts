// One run of the second-byte count: how many keys, the run button and the chart. The worker counts at full speed and
// keeps the counts as they grew. The chart then replays them, and a slider goes back to any point (D-12, D-22).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Slider } from "@base-ui/react/slider";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ByteHistogram } from "../../../ui/analysis/ByteHistogram";
import { groupThousands, stoppedCopy } from "../../../ui/attacks/AttackRunner";
import { useNarrow } from "../../../ui/useNarrow";
import { useAttack } from "../../../workers/useAttack";
import { SECOND_BYTE_ATTACK } from "../attacks/index";
import {
  topValue,
  type CountFrame,
  type SecondByteResult,
} from "../attacks/secondByte";
import "../../../ui/reused-pad/reused-pad.css";

// How often 0 is the single most common value, measured over 6,915 runs (05-06-PLAN.md).
const SIZES = [
  { keys: 4096, rate: "With 4,096 keys this works in about 69 of 100 runs." },
  { keys: 16384, rate: "With 16,384 keys this works in almost every run." },
  {
    keys: 65536,
    rate: "With 65,536 keys this worked in all of 6,915 test runs.",
  },
] as const;
const DEFAULT_KEYS = 65536;
const FRAME_MS = 100;
const SCALE_MAX = 2;
const TICKS = [0, 0.5, 1, 1.5, 2];

export const hexByte = (value: number) => value.toString(16).padStart(2, "0");

export interface CountRunProps {
  // The message each key encrypts. Mount a new component for a new message.
  message: readonly number[];
  chartTitle: string;
  runLabel: string;
  againLabel: string;
  fillVar: string;
  // True to run at once, without a press of the button.
  autoStart?: boolean;
  // What the counts on screen show. The page asks for it again for each frame.
  readout: (frame: CountFrame, finished: boolean) => ReactNode;
  // Shown above the chart once a run has finished.
  renderSamples?: (samples: number[][]) => ReactNode;
}

export function CountRun({
  message,
  chartTitle,
  runLabel,
  againLabel,
  fillVar,
  autoStart = false,
  readout,
  renderSamples,
}: CountRunProps) {
  const { state, preload, start } = useAttack();
  const [keys, setKeys] = useState<number>(DEFAULT_KEYS);
  // The first run starts itself once. Later runs are started by the button.
  const startRef = useRef({ autoStart, message, start, preload });

  useEffect(() => {
    const first = startRef.current;
    if (first.autoStart) {
      first.start(SECOND_BYTE_ATTACK, {
        message: first.message,
        total: DEFAULT_KEYS,
      });
    } else {
      first.preload();
    }
  }, []);

  const result =
    state.status === "done" ? (state.result as SecondByteResult) : null;
  const running = state.status === "running";
  const rate = SIZES.find((size) => size.keys === keys)?.rate ?? "";

  return (
    <div className="rc4-run">
      <p className="field-label rc4-text">Number of random keys</p>
      <ToggleGroup
        aria-label="Number of random keys"
        className="control-group rc4-wrap"
        value={[String(keys)]}
        onValueChange={(values) => {
          if (values[0] !== undefined) setKeys(Number(values[0]));
        }}
      >
        {SIZES.map((size) => (
          <Toggle
            key={size.keys}
            value={String(size.keys)}
            className="control-group__item"
          >
            {groupThousands(size.keys)}
          </Toggle>
        ))}
      </ToggleGroup>
      <p className="label-muted rc4-text">{rate}</p>
      <div>
        <button
          type="button"
          className="attack-btn"
          aria-disabled={running}
          onClick={() => {
            if (!running) start(SECOND_BYTE_ATTACK, { message, total: keys });
          }}
        >
          {running ? "Counting" : result === null ? runLabel : againLabel}
        </button>
      </div>
      {state.status === "error" ? (
        <p className="rc4-text attack-runner__danger" role="alert">
          {stoppedCopy(state.message)}
        </p>
      ) : null}
      {state.status === "unsupported" ? (
        <p className="rc4-text attack-runner__danger" role="alert">
          {state.message}
        </p>
      ) : null}
      {result === null ? null : (
        <>
          {renderSamples?.(result.samples)}
          <Replay
            frames={result.frames}
            chartTitle={chartTitle}
            fillVar={fillVar}
            readout={readout}
          />
        </>
      )}
    </div>
  );
}

function summaryOf({ keys, counts }: CountFrame): string {
  const top = topValue(counts);
  return top === null
    ? `After ${groupThousands(keys)} keys, two values share the highest count.`
    : `After ${groupThousands(keys)} keys, ${hexByte(top)} is the most common value, with ${groupThousands(counts[top] ?? 0)}.`;
}

function Replay({
  frames,
  chartTitle,
  fillVar,
  readout,
}: {
  frames: readonly CountFrame[];
  chartTitle: string;
  fillVar: string;
  readout: CountRunProps["readout"];
}) {
  const narrow = useNarrow();
  const last = frames.length - 1;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        if (still || at >= last) {
          setAt(last);
          setPlaying(false);
        } else {
          setAt(at + 1);
        }
      },
      still ? 0 : FRAME_MS,
    );
    return () => window.clearTimeout(timer);
  }, [playing, at, last]);

  const frame = frames[at];
  const whole = frames[last];
  if (frame === undefined || whole === undefined) return null;
  const keysText = `${groupThousands(frame.keys)} of ${groupThousands(whole.keys)}`;

  return (
    <div className="rc4-replay">
      <p className="rc4-text" data-testid="keys-so-far">
        {`Keys so far: ${keysText}`}
      </p>
      <div className="rc4-chart">
        <ByteHistogram
          title={chartTitle}
          counts={frame.counts}
          bytes={frame.keys}
          scaleMax={SCALE_MAX}
          ticks={TICKS}
          fillVar={fillVar}
          narrow={narrow}
          reference
          summary={summaryOf(frame)}
        />
      </div>
      <Slider.Root
        className="pad-tool__slider"
        min={0}
        max={Math.max(last, 1)}
        step={1}
        value={at}
        onValueChange={(value) => {
          setPlaying(false);
          setAt(
            Math.min(last, typeof value === "number" ? value : (value[0] ?? 0)),
          );
        }}
      >
        <Slider.Label className="pad-tool__label">Keys counted</Slider.Label>
        <Slider.Control className="pad-tool__control">
          <Slider.Track className="pad-tool__track">
            <Slider.Indicator className="pad-tool__indicator" />
            <Slider.Thumb
              className="pad-tool__thumb"
              getAriaValueText={() => keysText}
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <div>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          onClick={() => {
            if (!playing && at >= last) setAt(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause the chart" : "Play the chart"}
        </button>
      </div>
      <div>{readout(frame, frame.keys === whole.keys)}</div>
      {/* The chart changes many times, so only its end is announced. */}
      <output className="visually-hidden" aria-live="polite">
        {!playing && at === last ? summaryOf(whole) : ""}
      </output>
    </div>
  );
}
