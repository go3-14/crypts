import { useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import type { LabViewLink } from "../viewLinks";
import type { Candidate } from "./rank";
import { STATISTIC_NAMES } from "./statistics";
import type { Measurements } from "./statistics";
import { guessPlace, type RankedEntry, type TieReport } from "./report";
import type { Guess } from "./GuessSelect";
import { FAMILY_LABEL, cardValue, infoFor } from "./measureInfo";
import { ViewLink } from "./MeasurementTable";

// How many measurements a card lists under Fits and under Does not fit.
const CARD_LIMIT = 4;

// The places shown before the closed part. A tie card counts as its two places, so the open part is the tie
// and the family at rank 3, or the first three families.
const OPEN_PLACES = 3;

// The copy of a tie's reason (UI-SPEC section 7, Ties). Placeholders are filled from the tie and its counts.
export function tieReason(tie: TieReport): string {
  const a = FAMILY_LABEL[tie.first];
  const b = FAMILY_LABEL[tie.second];
  if (tie.reason === "band") {
    return "Autokey and Enigma are a tie from 200 to 400 letters. The measurements do not separate these two families at this length.";
  }
  if (tie.confusion === null) {
    return `${a} and ${b} are a tie at this length, by the closeness rule.`;
  }
  const c = tie.confusion;
  return `${a} and ${b} are a tie at this length. The measurements do not separate them. In testing on another book at ${c.length} letters, ${c.x} of ${c.nA} ${a} texts were called ${b}, and ${c.y} of ${c.nB} ${b} texts were called ${a}.`;
}

interface RankingProps {
  entries: readonly RankedEntry[];
  candidates: readonly Candidate[];
  measurements: Measurements;
  peakPeriod: number | null;
  guess: Guess;
  onOpenView: (link: LabViewLink) => void;
}

// The ranking (UI-SPEC section 7, Ranking and Ties). The first three places are open. The other families sit in a
// closed Collapsible, and their list continues the numbering with start. The closed part opens by itself when the
// learner's guess is in it, and the learner can close it again until the guess changes.
export function RankingList({
  entries,
  candidates,
  measurements,
  peakPeriod,
  guess,
  onOpenView,
}: RankingProps) {
  const open = entries.filter((entry) => entry.rank <= OPEN_PLACES);
  const closed = entries.filter((entry) => entry.rank > OPEN_PLACES);
  const guessIsClosed = guess !== "none" && guessPlace(closed, guess) !== null;
  const [moreOpen, setMoreOpen] = useState(guessIsClosed);
  const [seenGuess, setSeenGuess] = useState<Guess>(guess);
  // A new guess opens the closed part when the guess is in it. This is the React pattern for state that follows a
  // prop, so no effect is needed.
  if (guess !== seenGuess) {
    setSeenGuess(guess);
    if (guessIsClosed) {
      setMoreOpen(true);
    }
  }

  const renderEntry = (entry: RankedEntry) =>
    entry.kind === "tie" ? (
      <TieCard
        key={`tie-${entry.tie.first}-${entry.tie.second}`}
        rank={entry.rank}
        tie={entry.tie}
        candidates={candidates}
        measurements={measurements}
        peakPeriod={peakPeriod}
        onOpenView={onOpenView}
      />
    ) : (
      <FamilyCard
        key={entry.candidate.family}
        rank={entry.rank}
        candidate={entry.candidate}
        measurements={measurements}
        peakPeriod={peakPeriod}
        onOpenView={onOpenView}
      />
    );

  return (
    <>
      <ol className="ident-ranking">{open.map(renderEntry)}</ol>
      {closed.length > 0 ? (
        <Collapsible.Root
          className="ident-more"
          open={moreOpen}
          onOpenChange={setMoreOpen}
        >
          <Collapsible.Trigger className="control-button ident-more__trigger">
            {`Show the other ${closed.length} families`}
          </Collapsible.Trigger>
          <Collapsible.Panel keepMounted className="ident-more__panel">
            <ol
              className="ident-ranking ident-ranking--closed"
              start={closed[0]?.rank}
            >
              {closed.map(renderEntry)}
            </ol>
          </Collapsible.Panel>
        </Collapsible.Root>
      ) : null}
    </>
  );
}

// The Fits and Does not fit groups of one family, at this length. Each measurement is a sentence with its lab view.
function FamilyEvidence({
  candidate,
  measurements,
  peakPeriod,
  onOpenView,
}: {
  candidate: Candidate;
  measurements: Measurements;
  peakPeriod: number | null;
  onOpenView: (link: LabViewLink) => void;
}) {
  const label = FAMILY_LABEL[candidate.family];
  // The statistics in their order, with the value and the fit flag of each.
  const rows = STATISTIC_NAMES.map((stat, index) => ({
    stat,
    value: measurements[stat],
    fits: candidate.fits[index] === true,
  })).filter((row) => row.value !== null);

  const fits = rows.filter((row) => row.fits).slice(0, CARD_LIMIT);
  const apart = rows.filter((row) => !row.fits).slice(0, CARD_LIMIT);

  const sentence = (row: (typeof rows)[number], word: string) => {
    const info = infoFor(row.stat);
    const value = cardValue(info, row.value ?? 0, peakPeriod);
    return (
      <li key={row.stat}>
        <ViewLink link={info.view} onOpen={onOpenView}>
          {info.name}
        </ViewLink>
        {` is ${value}, ${word} the typical ${label} value.`}
      </li>
    );
  };

  return (
    <>
      {fits.length > 0 ? (
        <div className="ident-card__group">
          <p className="ident-card__word ident-card__word--fits">
            <span aria-hidden="true" className="ident-mark ident-mark--solid" />
            Fits
          </p>
          <ul className="ident-card__list">
            {fits.map((row) => sentence(row, "close to"))}
          </ul>
        </div>
      ) : null}
      {apart.length > 0 ? (
        <div className="ident-card__group">
          <p className="ident-card__word">
            <span
              aria-hidden="true"
              className="ident-mark ident-mark--hollow"
            />
            Does not fit
          </p>
          <ul className="ident-card__list">
            {apart.map((row) => sentence(row, "far from"))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

// A tie card: the family names, the reason for the tie, and then the Fits and Does not fit lists of each family.
function TieCard({
  rank,
  tie,
  candidates,
  measurements,
  peakPeriod,
  onOpenView,
}: {
  rank: number;
  tie: TieReport;
  candidates: readonly Candidate[];
  measurements: Measurements;
  peakPeriod: number | null;
  onOpenView: (link: LabViewLink) => void;
}) {
  const sides = [tie.first, tie.second].flatMap((family) => {
    const candidate = candidates.find((item) => item.family === family);
    return candidate === undefined ? [] : [candidate];
  });
  return (
    <li
      className="ident-card ident-card--tie"
      value={rank}
      aria-label={`Tie: ${FAMILY_LABEL[tie.first]} and ${FAMILY_LABEL[tie.second]}, at rank ${rank}`}
    >
      <div className="ident-card__head">
        <h3 className="ident-card__name">
          Tie: {FAMILY_LABEL[tie.first]} and {FAMILY_LABEL[tie.second]}
        </h3>
        <span className="ident-card__rank">Tie, at rank {rank}</span>
      </div>
      <p className="ident-card__reason">{tieReason(tie)}</p>
      {tie.closeness !== null && tie.reason === "closeness" ? (
        <p className="ident-card__reason">
          {`The two scores differ by ${tie.closeness.toFixed(2)} inter-quartile units. The rule ties scores within 0.5.`}
        </p>
      ) : null}
      {sides.map((candidate) => (
        <div
          key={candidate.family}
          className="ident-card__side"
          data-family={candidate.family}
        >
          <h4 className="ident-card__sub">{FAMILY_LABEL[candidate.family]}</h4>
          <FamilyEvidence
            candidate={candidate}
            measurements={measurements}
            peakPeriod={peakPeriod}
            onOpenView={onOpenView}
          />
        </div>
      ))}
    </li>
  );
}

function FamilyCard({
  rank,
  candidate,
  measurements,
  peakPeriod,
  onOpenView,
}: {
  rank: number;
  candidate: Candidate;
  measurements: Measurements;
  peakPeriod: number | null;
  onOpenView: (link: LabViewLink) => void;
}) {
  return (
    <li className="ident-card" data-family={candidate.family} value={rank}>
      <div className="ident-card__head">
        <h3 className="ident-card__name">{FAMILY_LABEL[candidate.family]}</h3>
        <span className="ident-card__rank">Rank {rank}</span>
      </div>
      <FamilyEvidence
        candidate={candidate}
        measurements={measurements}
        peakPeriod={peakPeriod}
        onOpenView={onOpenView}
      />
    </li>
  );
}
