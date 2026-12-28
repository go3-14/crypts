import type { LabViewLink } from "../viewLinks";
import type { Candidate } from "./rank";
import { STATISTIC_NAMES } from "./statistics";
import type { Measurements } from "./statistics";
import type { RankedEntry } from "./report";
import type { TieReport } from "./report";
import { FAMILY_LABEL, cardValue, infoFor } from "./measureInfo";
import { ViewLink } from "./MeasurementTable";

// How many measurements a card lists under Fits and under Does not fit.
const CARD_LIMIT = 4;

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

// The ordered list of the ranking: one card per family, and one tie card for a tie (UI-SPEC, Ranking and Ties).
export function RankingList({
  entries,
  measurements,
  peakPeriod,
  onOpenView,
}: {
  entries: readonly RankedEntry[];
  measurements: Measurements;
  peakPeriod: number | null;
  onOpenView: (link: LabViewLink) => void;
}) {
  return (
    <ol className="ident-ranking">
      {entries.map((entry) =>
        entry.kind === "tie" ? (
          <li
            key={`tie-${entry.tie.first}-${entry.tie.second}`}
            className="ident-card ident-card--tie"
            aria-label={`Tie: ${FAMILY_LABEL[entry.tie.first]} and ${FAMILY_LABEL[entry.tie.second]}, at rank ${entry.rank}`}
          >
            <div className="ident-card__head">
              <h3 className="ident-card__name">
                Tie: {FAMILY_LABEL[entry.tie.first]} and{" "}
                {FAMILY_LABEL[entry.tie.second]}
              </h3>
              <span className="ident-card__rank">
                Tie, at rank {entry.rank}
              </span>
            </div>
            <p className="ident-card__reason">{tieReason(entry.tie)}</p>
            {entry.tie.closeness !== null &&
            entry.tie.reason === "closeness" ? (
              <p className="ident-card__reason">
                {`The two scores differ by ${entry.tie.closeness.toFixed(2)} inter-quartile units. The rule ties scores within 0.5.`}
              </p>
            ) : null}
          </li>
        ) : (
          <FamilyCard
            key={entry.candidate.family}
            rank={entry.rank}
            candidate={entry.candidate}
            measurements={measurements}
            peakPeriod={peakPeriod}
            onOpenView={onOpenView}
          />
        ),
      )}
    </ol>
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
    <li className="ident-card" data-family={candidate.family}>
      <div className="ident-card__head">
        <h3 className="ident-card__name">{label}</h3>
        <span className="ident-card__rank">Rank {rank}</span>
      </div>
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
    </li>
  );
}
