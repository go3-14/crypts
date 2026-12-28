import { useMemo, useState } from "react";
import { ANALYSIS_CHAR_LIMIT } from "../../engine/limits";
import type { LabViewLink } from "../viewLinks";
import accuracyData from "./accuracy.json";
import confusionData from "./confusion.json";
import { analyseText } from "./analyse";
import { FAMILY_LABEL } from "./measureInfo";
import { GuessSelect, type Guess } from "./GuessSelect";
import { MeasurementTable } from "./MeasurementTable";
import { RankingList } from "./RankingList";
import {
  accuracyRow,
  findTie,
  guessPlace,
  placeNote,
  rankedEntries,
  type AccuracyFile,
  type ConfusionFile,
  type TieReport,
} from "./report";
import "./IdentifyPanel.css";

// The committed figures (plan 04-23). Read here, not typed.
const ACCURACY: AccuracyFile = accuracyData;
const CONFUSION: ConfusionFile = confusionData;

// Below this many letters the tool shows no ranking (D-11).
const SHORT_TEXT_LETTERS = 200;

const LEAD =
  "The tool measures your text first. If you ask, it then ranks the cipher families by how well the measurements fit each one. It uses only statistics of your text, and it runs no attack.";

// The accuracy line (UI-SPEC section 7). The figure is the research value for the largest measured length at or
// below the text. When that length is the text's own length, the sentence says so and drops the "closest below" clause.
// The figures were scored with the closeness rule only, so a shown fixed Autokey and Enigma tie is said not to count (C-08).
function accuracyLine(
  accuracy: { length: number; top1Rate: number } | null,
  letters: number,
  tie: TieReport | null,
): string {
  if (accuracy === null) {
    return "Not measured for this length.";
  }
  const percent = Math.round(accuracy.top1Rate * 100);
  const first =
    accuracy.length === letters
      ? `In testing on another book, the family ranked first was the right one for ${percent} percent of texts with ${accuracy.length} letters.`
      : `In testing on another book, the family ranked first was the right one for ${percent} percent of texts with ${accuracy.length} letters, the measured length closest below yours.`;
  const tieClause =
    tie === null
      ? ""
      : tie.reason === "band"
        ? " The fixed Autokey and Enigma tie is not measured in these figures."
        : " A tie counts only the family ranked first.";
  return `${first} Figures as of ${ACCURACY.asOf}.${tieClause}`;
}

// The identification section of /lab (D-07): measurements first, then an optional guess, then the ranking on request.
// It takes the text of the lab's input box, and analyses only its letters, up to the 4,000 character limit.
export function IdentifyPanel({
  text,
  onOpenView,
}: {
  text: string;
  onOpenView: (link: LabViewLink) => void;
}) {
  // Keyed on the text, so a changed text clears a shown ranking and a guess (UI-SPEC, States).
  return <IdentifyBody key={text} text={text} onOpenView={onOpenView} />;
}

function IdentifyBody({
  text,
  onOpenView,
}: {
  text: string;
  onOpenView: (link: LabViewLink) => void;
}) {
  const analysis = useMemo(() => analyseText(text), [text]);
  const [shown, setShown] = useState(false);
  const [guess, setGuess] = useState<Guess>("none");

  const letters = analysis.letterCount;
  const ranked = analysis.ranking.status === "ranked" ? analysis.ranking : null;
  const tie =
    ranked === null
      ? null
      : findTie(ranked.candidates, letters, ranked.lengthUsed, CONFUSION);
  const entries = ranked === null ? [] : rankedEntries(ranked.candidates, tie);
  const place = guess === "none" ? null : guessPlace(entries, guess);
  const accuracy = accuracyRow(letters, ACCURACY);
  const topFamily = ranked?.candidates[0]?.family;

  function guessResult(): string | null {
    if (guess === "none" || place === null) {
      return null;
    }
    const label = FAMILY_LABEL[guess];
    if (topFamily === guess) {
      return "Matches your guess";
    }
    const note = placeNote(ranked?.candidates ?? [], tie, guess, place);
    const result = place.inTie
      ? `Your guess, ${label}, is in the tie at ${place.rank}.`
      : `Your guess, ${label}, is ranked ${place.rank} of 9.`;
    return note === null ? result : `${result} ${note}`;
  }

  return (
    <section
      id="which-cipher"
      className="page-section lab-section ident"
      aria-labelledby="which-cipher-heading"
    >
      <h2 id="which-cipher-heading" className="heading">
        Which cipher is this?
      </h2>
      <p className="ident-lead">{LEAD}</p>

      {text === "" ? (
        <p className="label-muted">
          Nothing to analyse yet. Paste text above to see its measurements.
        </p>
      ) : (
        <>
          {analysis.overLimit ? (
            <p
              className="field-message field-message--danger"
              data-testid="ident-cap"
            >
              {`The lab names the first ${ANALYSIS_CHAR_LIMIT.toLocaleString("en-GB")} characters it reads, and the ranking uses those.`}
            </p>
          ) : null}

          {letters < SHORT_TEXT_LETTERS ? (
            <p className="ident-short" data-testid="ident-short">
              {`Too short to say. Your text has ${letters} letters. Below 200 letters the measurements do not separate the families reliably, so the tool shows no ranking. The measurements are shown below.`}
            </p>
          ) : null}

          <MeasurementTable
            measurements={analysis.measurements}
            peakPeriod={analysis.peak?.period ?? null}
            onOpenView={onOpenView}
          />

          <div className="ident-controls">
            <GuessSelect value={guess} onChange={setGuess} />
            <p className="label-muted">
              {letters < SHORT_TEXT_LETTERS
                ? "There is no ranking below 200 letters, so your guess is not checked."
                : "Guessing is optional. The page checks your guess only when the ranking is shown."}
            </p>
            {letters >= SHORT_TEXT_LETTERS ? (
              <button
                type="button"
                className="control-button ident-show"
                onClick={() => setShown(true)}
              >
                Show the ranking
              </button>
            ) : null}
          </div>

          <output aria-live="polite" className="ident-status">
            {shown && ranked !== null
              ? "Ranking shown. Nine families, best first. Ties are marked."
              : ""}
          </output>

          {letters >= SHORT_TEXT_LETTERS && !shown ? (
            <p className="label-muted">
              The ranking is not shown yet. Press Show the ranking to see it.
            </p>
          ) : null}

          {shown && ranked !== null ? (
            <>
              <RankingList
                entries={entries}
                candidates={ranked?.candidates ?? []}
                measurements={analysis.measurements}
                peakPeriod={analysis.peak?.period ?? null}
                guess={guess}
                onOpenView={onOpenView}
              />
              {guessResult() !== null ? (
                <p
                  className="ident-guess-result"
                  data-testid="ident-guess-result"
                >
                  {guessResult()}
                </p>
              ) : null}
              <p className="ident-accuracy" data-testid="ident-accuracy">
                {accuracyLine(accuracy, letters, tie)}
              </p>
            </>
          ) : null}
        </>
      )}
    </section>
  );
}
