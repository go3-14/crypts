import { scaleLinear } from "d3-scale";
import type { LengthScore } from "../../analysis/candidates";
import { IocChart } from "../../ui/analysis/IocChart";
import {
  ENGLISH_IOC_REFERENCE,
  RANDOM_IOC_REFERENCE,
  englishReferences,
  randomReference,
} from "../reference";
import type { LabModel } from "../model";
import { useNarrow } from "./TextAlternatives";
import "./views.css";

// Index of coincidence and entropy (lab section 4). The reference values come from the committed
// reference file and the constants in app/analysis/english.ts. They are reference values, not a
// cipher identifier (UI-SPEC C68), and the copy never says a value proves a cipher secure.

// The scale of the index of coincidence picture, in view units, and its domain.
const VIEW_WIDTH = 720;
const SCALE_PAD = 16;
const SCALE_LOW = 0.03;
const SCALE_HIGH = 0.08;
const SCALE_HEIGHT = 48;

export function MeasureSection({ model }: { model: LabModel }) {
  if (model.indexOfCoincidence === null || model.entropyBits === null) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  const ioc = model.indexOfCoincidence;
  const entropy = model.entropyBits;
  const english = englishReferences();
  const englishEntropy =
    english.reduce((sum, reference) => sum + reference.entropyBits, 0) /
    Math.max(1, english.length);
  const englishEntropyList = english
    .map((reference) => reference.entropyBits.toFixed(3))
    .join(" and ");
  const englishIocList = english
    .map((reference) => reference.ioc.toFixed(4))
    .join(" and ");
  const random = randomReference();

  return (
    <div className="lab-measures">
      <div className="lab-measure">
        <p>
          {`Index of coincidence: ${ioc.toFixed(4)}. English ${ENGLISH_IOC_REFERENCE.toFixed(4)}, a reference value used on every page. Two English books measure ${englishIocList}. Random ${RANDOM_IOC_REFERENCE.toFixed(4)}.`}
        </p>
        <IocScale value={ioc} />
      </div>

      <div className="lab-measure">
        <p>
          {`Entropy of the letter frequencies: ${entropy.toFixed(3)} bits per letter. English about ${englishEntropy.toFixed(2)} bits, measured on two English books (${englishEntropyList}). Random ${random.entropyBits.toFixed(3)} bits, the maximum for 26 letters.`}
        </p>
      </div>

      <p className="label-muted">
        The index of coincidence is the chance that two letters picked at random
        are the same letter. Entropy counts the spread of single letters, so it
        ignores order.
      </p>
      <p className="label-muted">
        These measures describe letter counts. A high index can come from a long
        text, a repeated phrase or a plain English passage. Neither measure says
        which cipher made the text.
      </p>
    </div>
  );
}

// The picture of the index of coincidence on a 0.03 to 0.08 scale. The text above is the reading,
// so the picture is hidden from assistive technology. A value outside the scale is held at the edge,
// with an arrow that points outward, so the marker stays in the picture (C-04).
function IocScale({ value }: { value: number }) {
  const x = scaleLinear()
    .domain([SCALE_LOW, SCALE_HIGH])
    .range([SCALE_PAD, VIEW_WIDTH - SCALE_PAD])
    .clamp(true);
  const ticks = x.ticks(6);
  const outside =
    value < SCALE_LOW ? "low" : value > SCALE_HIGH ? "high" : null;
  const markerX = x(value);
  const arrow =
    outside === "high"
      ? `${markerX},${SCALE_HEIGHT / 2 - 6} ${markerX + 8},${SCALE_HEIGHT / 2} ${markerX},${SCALE_HEIGHT / 2 + 6}`
      : outside === "low"
        ? `${markerX},${SCALE_HEIGHT / 2 - 6} ${markerX - 8},${SCALE_HEIGHT / 2} ${markerX},${SCALE_HEIGHT / 2 + 6}`
        : null;
  const midY = SCALE_HEIGHT / 2;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="lab-ioc-scale"
      viewBox={`0 0 ${VIEW_WIDTH} ${SCALE_HEIGHT}`}
      preserveAspectRatio="none"
      style={{ display: "block", width: "100%", height: SCALE_HEIGHT }}
    >
      <line
        x1={SCALE_PAD}
        x2={VIEW_WIDTH - SCALE_PAD}
        y1={midY}
        y2={midY}
        className="lab-ioc-scale__axis"
      />
      {ticks.map((tick) => (
        <line
          key={`tick-${tick}`}
          x1={x(tick)}
          x2={x(tick)}
          y1={midY - 4}
          y2={midY + 4}
          className="lab-ioc-scale__axis"
        />
      ))}
      <line
        x1={x(ENGLISH_IOC_REFERENCE)}
        x2={x(ENGLISH_IOC_REFERENCE)}
        y1={4}
        y2={SCALE_HEIGHT - 4}
        className="lab-ioc-scale__english"
      />
      <line
        x1={x(RANDOM_IOC_REFERENCE)}
        x2={x(RANDOM_IOC_REFERENCE)}
        y1={4}
        y2={SCALE_HEIGHT - 4}
        className="lab-ioc-scale__random"
      />
      <line
        x1={markerX}
        x2={markerX}
        y1={0}
        y2={SCALE_HEIGHT}
        className="lab-ioc-scale__text"
        data-clamped={outside ?? undefined}
      />
      {arrow !== null ? (
        <polygon points={arrow} className="lab-ioc-scale__text" />
      ) : null}
    </svg>
  );
}

// The key-length peak for key lengths 2 to 20 (plan 04-25). Length 1 is left out. The highest mean wins,
// and the shorter length wins a tie. Null when no length from 2 to 20 has a mean.
export function keyLengthPeak(
  scores: readonly LengthScore[],
): { length: number; value: number } | null {
  let best: { length: number; value: number } | null = null;
  for (const score of scores) {
    if (score.length < 2 || score.meanIoc === null) {
      continue;
    }
    if (
      best === null ||
      score.meanIoc > best.value ||
      (score.meanIoc === best.value && score.length < best.length)
    ) {
      best = { length: score.length, value: score.meanIoc };
    }
  }
  return best;
}

// Index of coincidence by key length (lab section 7). The shared chart takes the lab wording, and
// its own values table is the text alternative. The readout names the key-length peak.
export function KeyLengthSection({ model }: { model: LabModel }) {
  const narrow = useNarrow();
  if (model.emptyCopy.keyLength) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  const peak = keyLengthPeak(model.keyLength.scores);
  return (
    <>
      <IocChart
        scores={model.keyLength.scores}
        suggested={model.keyLength.suggested}
        top={model.keyLength.top}
        narrow={narrow}
        suggestedWord="Candidate key length"
        emptyText="Nothing to analyse yet."
        summarize={(top, suggested) =>
          top === null
            ? "Index of coincidence by key length. Nothing to analyse yet."
            : `Index of coincidence by key length. Top length ${top}${
                suggested !== null ? `, candidate key length ${suggested}` : ""
              }.`
        }
      />
      {peak === null ? null : (
        <p className="lab-view-readout" data-testid="key-length-readout">
          {`Key-length peak: ${peak.value.toFixed(4)} at key length ${peak.length}, the highest value for key lengths 2 to 20.`}
        </p>
      )}
    </>
  );
}
