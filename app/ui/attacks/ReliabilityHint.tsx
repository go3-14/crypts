// The reliability note. Every number it quotes comes from the measured cell the reading was taken
// from (rowN and columnM), never from the current text. A band is always named in words, and a
// reading the page did not measure says so and shows no percentage.
import type {
  Reliability,
  ReliabilityBand,
} from "../../algorithms/vigenere/attacks/reliability";
import { Icon } from "../Icon";
import "./attacks.css";

export type ReliabilityLimits = {
  // Texts with fewer letters than this were not measured.
  shortestMeasured: number;
  // Key lengths above this were not measured.
  longestMeasuredKey: number;
};

const LEAD: Record<ReliabilityBand, string> = {
  "usually-works": "Usually works",
  marginal: "Marginal",
  "often-fails": "Often fails",
  "not-measured": "Not measured",
};

type Props = {
  reliability: Reliability;
  letterCount: number;
  limits: ReliabilityLimits;
};

// The sentence that quotes the tabulated cell, with its successes and trials.
function measuredSentence(reliability: Reliability): string {
  const probability = reliability.probability ?? 0;
  const successes = Math.round(probability * reliability.trials);
  return `In our tests with ${reliability.rowN} letters and key length ${reliability.columnM}, the page recovered the full key in ${successes} of ${reliability.trials} texts.`;
}

// The body text after the bold lead word.
function bodyText(
  reliability: Reliability,
  letterCount: number,
  limits: ReliabilityLimits,
): string {
  if (reliability.reason === "short") {
    return `Texts shorter than ${limits.shortestMeasured} letters were not measured, so there is no success rate to show. This text has ${letterCount} letters, so treat the ranking as a guess and try a longer text.`;
  }
  if (reliability.reason === "long-key") {
    return `Key lengths above ${limits.longestMeasuredKey} were not measured, so there is no success rate to show.`;
  }
  const measured = measuredSentence(reliability);
  switch (reliability.band) {
    case "usually-works":
      return `${measured} Check the gap between rank 1 and rank 2 before trusting it.`;
    case "marginal":
      return `${measured} This is marginal, so compare rank 1 with rank 2 before trusting it.`;
    case "often-fails":
      return `${measured} This text has ${letterCount} letters, so at this length the attack often fails. Treat the ranking as a guess and try a longer text.`;
    case "not-measured":
      return `Key lengths above ${limits.longestMeasuredKey} were not measured, so there is no success rate to show.`;
  }
}

export function ReliabilityHint({ reliability, letterCount, limits }: Props) {
  return (
    <div className="reliability-hint" role="note">
      <span className="reliability-hint__icon">
        <Icon name="info" size={16} />
      </span>
      <p>
        <strong>{LEAD[reliability.band]}.</strong>{" "}
        {bodyText(reliability, letterCount, limits)}
      </p>
    </div>
  );
}
