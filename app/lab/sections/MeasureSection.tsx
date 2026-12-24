import { scaleLinear } from "d3-scale";
import { IocChart } from "../../ui/analysis/IocChart";
import {
  ENGLISH_IOC_REFERENCE,
  RANDOM_IOC_REFERENCE,
  englishReferences,
  randomReference,
} from "../reference";
import type { LabModel } from "../model";
import { useNarrow } from "./TextAlternatives";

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
// so the picture is hidden from assistive technology.
function IocScale({ value }: { value: number }) {
  const x = scaleLinear()
    .domain([SCALE_LOW, SCALE_HIGH])
    .range([SCALE_PAD, VIEW_WIDTH - SCALE_PAD]);
  const ticks = x.ticks(6);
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
        x1={x(value)}
        x2={x(value)}
        y1={0}
        y2={SCALE_HEIGHT}
        className="lab-ioc-scale__text"
      />
    </svg>
  );
}

// Index of coincidence by key length (lab section 7). The shared chart takes the lab wording, and
// its own values table is the text alternative.
export function KeyLengthSection({ model }: { model: LabModel }) {
  const narrow = useNarrow();
  if (model.emptyCopy.keyLength) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  return (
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
  );
}
