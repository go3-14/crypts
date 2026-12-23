// The reliability note. Every number it quotes comes from the measured cell the reading was taken
// from (rowN and columnM), never from the current text. A band is always named in words, and a
// reading the page did not measure says so and shows no percentage.
import type { Reliability, ReliabilityBand } from "../attacks/reliability";
import { Icon } from "../../../ui/Icon";
import "../../../ui/attacks/attacks.css";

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

// The measured reading. It names the condition the rate was measured under: texts of N letters with a
// key of m letters, where the attack was told nothing about the key length. The page only has an
// estimate of the key length, so the rate applies only if the estimate is right.
function measuredSentence(reliability: Reliability): string {
  const probability = reliability.probability ?? 0;
  const successes = Math.round(probability * reliability.trials);
  const stand =
    reliability.keyLength === reliability.columnM
      ? ""
      : ` The table has no column for ${reliability.keyLength}, so the next longer measured length, ${reliability.columnM}, is used.`;
  return `In our tests, texts of ${reliability.rowN} letters with a ${reliability.columnM}-letter key were fully recovered in ${successes} of ${reliability.trials} runs. The key length here is estimated from the text, so this rate only applies if the estimate is right.${stand}`;
}

// The often-fails reading. It states the letter count and the reason, and never quotes a rate.
function oftenFailsSentence(
  letterCount: number,
  limits: ReliabilityLimits,
): string {
  return `This text has ${letterCount} letters, too few for the letter patterns to show. Even ${limits.longestMeasuredKey}-letter keys fail more than half the time at this length, and longer keys are harder. Try a longer text.`;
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
    if (reliability.band === "often-fails") {
      return oftenFailsSentence(letterCount, limits);
    }
    return `Key lengths above ${limits.longestMeasuredKey} were not measured, so there is no success rate to show.`;
  }
  switch (reliability.band) {
    case "usually-works":
      return `${measuredSentence(reliability)} Check the gap between rank 1 and rank 2 before trusting it.`;
    case "marginal":
      return `${measuredSentence(reliability)} This is marginal, so compare rank 1 with rank 2 before trusting it.`;
    case "often-fails":
      return oftenFailsSentence(letterCount, limits);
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
