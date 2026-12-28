// The rail count ranking (How it breaks, items 3 to 6). The button ranks every rail count from 2 to 10 by its
// quadgram score, with rankRails, on the main thread. The table lists the counts that the text can take, and
// the reliability note and the pick result sit under it, after the ranking is pressed. The practice count is
// read only here, after the ranking is shown, and is never rendered before that.
import { useState } from "react";
import { RAIL_MIN } from "../../../../engine/railfence";
import { rankRails, type RailCandidate } from "../../attacks/bruteForceRails";
import { loadRailScore } from "../../attacks/quadgramScore";
import {
  rankingReliability,
  type RailRankingReliability,
} from "../../reliability";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import { isHandRailCount } from "./HandRail";
import "../../../../ui/attacks/attacks.css";
import "./RailBreaks.css";

export const HIDDEN_COPY = "The ranking is hidden until you press the button.";
export const SHORT_TEXT_COPY = "Enter at least 2 letters to read a rail count.";
export const BUTTON_LABEL = "Rank the rail counts";
export const BUTTON_NOTE =
  "The ranking is also where the practice count is shown.";
export const CAPTION =
  "The ranking uses only the ciphertext. It tries every rail count from 2 to 10, and the zigzag shows what each count does.";
export const SCORE_NOTE = "Higher is closer to English";
export const LOAD_ERROR_COPY =
  "The English score table did not load. Press the button to try again.";
export const PREVIEW_LETTERS = 32;

// The shared band labels (UI-SPEC, Reliability). Each is its own short sentence after the counts.
const BAND_LABEL = {
  "usually-works": "Usually works.",
  marginal: "Marginal.",
  "often-fails": "Often fails.",
  "not-measured": "Not measured.",
} as const;

type RankState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; candidates: RailCandidate[] };

// The reliability body after the bold lead "Reliability". The rate is the one measured at the length the
// reading is taken from, never the current text's own length.
export function reliabilityBody(reading: RailRankingReliability): string {
  if (reading.status === "measured") {
    return `At ${reading.measuredLength} letters, the rail count was exact in ${reading.successes} of ${reading.texts} runs. ${BAND_LABEL[reading.band]}`;
  }
  if (reading.reason === "below") {
    return `Not measured below ${reading.minLetters} letters. The ranking runs anyway.`;
  }
  return `Not measured for rail count ${reading.rails} at ${reading.letters} letters. The ranking runs anyway.`;
}

// The pick result after the ranking. The learner's count is the one typed in the hand field.
export function pickResult(pick: number, practice: number): string {
  if (pick === practice) {
    return `Your count, ${pick}, was the practice count.`;
  }
  return `Your count, ${pick}, was not the practice count. The practice count is ${practice}.`;
}

type Props = {
  // The ciphertext the ranking works on.
  ciphertext: string;
  // The number of letters in the ciphertext.
  letters: number;
  // The count the learner typed in the hand field. Null when blank or outside 2 to 10.
  handRails: number | null;
  // The practice count. Used only to write the pick result, after the ranking is shown.
  practiceRails: number;
};

export function RailRanking({
  ciphertext,
  letters,
  handRails,
  practiceRails,
}: Props) {
  // The result is kept with the text it was made from, so a result for an earlier text is never shown.
  const [state, setState] = useState<{
    forText: string;
    result: RankState;
  }>({ forText: ciphertext, result: { status: "idle" } });
  const result: RankState =
    state.forText === ciphertext ? state.result : { status: "idle" };

  if (letters < RAIL_MIN) {
    return <p className="rail-ranking__hidden">{SHORT_TEXT_COPY}</p>;
  }

  const press = () => {
    setState({ forText: ciphertext, result: { status: "loading" } });
    loadRailScore().then(
      (score) => {
        const candidates = rankRails(ciphertext, score).filter(
          (candidate) => candidate.rails <= letters,
        );
        setState({
          forText: ciphertext,
          result: { status: "ready", candidates },
        });
      },
      () => {
        setState({ forText: ciphertext, result: { status: "error" } });
      },
    );
  };

  const reading = rankingReliability(letters);

  return (
    <div className="rail-ranking">
      <div className="rail-ranking__controls">
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          disabled={result.status === "loading"}
          onClick={press}
        >
          {BUTTON_LABEL}
        </button>
        <p className="rail-ranking__label">{BUTTON_NOTE}</p>
      </div>
      {result.status === "idle" && (
        <p className="rail-ranking__hidden">{HIDDEN_COPY}</p>
      )}
      {result.status === "loading" && (
        <output className="rail-ranking__hidden">
          The ranking is running.
        </output>
      )}
      {result.status === "error" && (
        <p className="rail-ranking__error" role="alert">
          {LOAD_ERROR_COPY}
        </p>
      )}
      {result.status === "ready" && (
        <>
          <p className="rail-ranking__caption">{CAPTION}</p>
          <div className="ranked-table-wrap">
            <table className="ranked-table rail-ranking__table">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Rails</th>
                  <th scope="col">Score</th>
                  <th scope="col">Preview</th>
                </tr>
              </thead>
              <tbody>
                {result.candidates.map((candidate, index) => (
                  <tr key={candidate.rails}>
                    <td data-label="Rank">
                      {index + 1}
                      {index === 0 && (
                        <>
                          {" "}
                          <span className="ranked-table__label ranked-table__label--top">
                            Top
                          </span>
                        </>
                      )}
                    </td>
                    <td data-label="Rails">{candidate.rails}</td>
                    <td data-label="Score" className="mono">
                      {candidate.score.toFixed(2)}
                    </td>
                    <td data-label="Preview" className="mono">
                      {candidate.decrypt.slice(0, PREVIEW_LETTERS)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="rail-ranking__scale">{SCORE_NOTE}</p>
          </div>
          <ReliabilityNote lead="Reliability" body={reliabilityBody(reading)} />
          {isHandRailCount(handRails) && (
            <p className="rail-ranking__pick">
              {pickResult(handRails, practiceRails)}
            </p>
          )}
        </>
      )}
    </div>
  );
}
