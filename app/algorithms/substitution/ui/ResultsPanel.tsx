// The results of the substitution search (plan 03-25, UI-SPEC "Search for the key"): the live or finished score
// curve, the best text and the best key so far, the ranked restarts, the partial and long-text states, the check
// of the top key in practice mode, and the give-up control. The best key is never called the answer, solved or
// the true key. In practice mode the practice key is in the DOM only after a matching check or a confirmed
// give-up.
import { useId, useMemo, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { decryptSubstitution } from "../../../engine/substitution";
import { SEARCH_TEXT_LETTER_LIMIT } from "../../../engine/substitution-search";
import {
  RankedTable,
  type RankedCandidate,
  type RankedTableCopy,
} from "../../../ui/attacks/RankedTable";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import {
  absentPlainLetters,
  bestOf,
  checkTopKey,
  curveOf,
  matchingLetters,
  rankRestarts,
  sameTextAsTop,
} from "../results";
import type { SearchRun } from "../searchRun";
import { keyComparison, type KeyComparison } from "../comparison";
import { KeyComparisonBlock } from "./KeyComparison";
import { ScoreCurve } from "../../../ui/analysis/ScoreCurve";
import "../page.css";

// The ranked restarts show this many rows, unless the learner asks for all of them.
const RANKED_SHOWN = 10;
const KEY_LENGTH = 26;

const SCORE_NOTE =
  "Sum of log10 probabilities of each four-letter group in the decrypted text. Higher (less negative) reads more like English. Scores compare keys for the same text only.";

const RANKED_COPY: RankedTableCopy = {
  keyColumn: "Key",
  matchedLabel: "Matches the key you used",
  noMatchText: (rank, correct, keyLength) =>
    `The closest candidate is rank ${rank}, with ${correct} of ${keyLength} letters matching your key.`,
};

// "J, X and Z" for a list of letters.
function joinLetters(letters: readonly string[]): string {
  if (letters.length <= 1) return letters.join("");
  const head = letters.slice(0, -1).join(", ");
  return `${head} and ${letters[letters.length - 1] ?? ""}`;
}

export interface ResultsPanelProps {
  readonly run: SearchRun;
  // The ciphertext the search read. In practice mode it is the practice ciphertext.
  readonly breakText: string;
  // The letters in the break text, before the scoring cap.
  readonly letterCount: number;
  // The key the learner's own output was made with. Null unless Encrypt mode uses the input source.
  readonly keyUsed: string | null;
  // The practice key. Set only in practice mode, and rendered only after a match or a confirmed give-up.
  readonly practiceKey: string | null;
  readonly onUseKey: (key: string) => void;
}

export function ResultsPanel({
  run,
  breakText,
  letterCount,
  keyUsed,
  practiceKey,
  onUseKey,
}: ResultsPanelProps) {
  const idBase = useId();
  const [showAll, setShowAll] = useState(false);
  // The last check, with the top key it checked. A later run has another top key, so the old check is not shown.
  const [checked, setChecked] = useState<{
    key: string;
    result: "match" | "mismatch";
  } | null>(null);
  const [givenUp, setGivenUp] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const curve = useMemo(() => curveOf(run), [run]);
  const best = useMemo(() => bestOf(run), [run]);
  const bestText = useMemo(
    () => (best === null ? null : decryptSubstitution(breakText, best.key)),
    [best, breakText],
  );
  const ranked = useMemo(
    () => rankRestarts(run.restarts, breakText),
    [run.restarts, breakText],
  );

  const same = sameTextAsTop(ranked);

  const candidates: RankedCandidate[] = ranked.map((row) => ({
    rank: row.rank,
    key: row.key,
    score: row.score,
    preview: row.preview,
  }));
  const restartByRank = new Map(ranked.map((row) => [row.rank, row.restart]));
  // A key that gives the same text is the key used, for every letter the text can show. The comparison block
  // applies the same rule (comparison.ts).
  const matchedRank = useMemo(() => {
    if (keyUsed === null) return null;
    const usedText = decryptSubstitution(breakText, keyUsed);
    const match = ranked.find(
      (row) => decryptSubstitution(breakText, row.key) === usedText,
    );
    return match?.rank ?? null;
  }, [keyUsed, ranked, breakText]);
  // The closest candidate to the key used, shown only when no candidate matches it.
  const closest =
    keyUsed === null || matchedRank !== null
      ? null
      : ranked.reduce<{ rank: number; correct: number } | null>(
          (found, row) => {
            const correct = matchingLetters(row.key, keyUsed);
            if (found === null || correct > found.correct) {
              return { rank: row.rank, correct };
            }
            return found;
          },
          null,
        );

  const partial = run.status === "stopped" && run.restarts.length > 0;
  // The comparison exists only for a finished run that scored the key used (plan 03-27). A stopped or failed run
  // has no finished state, so it shows none, and a key that changed since the run is not compared.
  const comparison: KeyComparison | null =
    run.status === "finished" &&
    run.finished !== null &&
    keyUsed !== null &&
    run.finished.compareKey === keyUsed &&
    run.finished.compareScore !== null
      ? keyComparison(
          breakText,
          run.finished.bestCandidate.key,
          run.finished.bestCandidate.score,
          keyUsed,
          run.finished.compareScore,
        )
      : null;
  // The top key is the finished run's best candidate. It exists only once the run has finished.
  const top =
    run.status === "finished" && run.finished !== null
      ? run.finished.bestCandidate
      : null;
  const topCheck =
    practiceKey !== null && top !== null
      ? checkTopKey(top.key, practiceKey, breakText)
      : null;
  const check =
    top !== null && checked !== null && checked.key === top.key
      ? checked.result
      : null;
  const revealed = practiceKey !== null && (givenUp || check === "match");
  const absent =
    practiceKey === null ? [] : absentPlainLetters(practiceKey, breakText);

  const restartRows = useMemo(() => {
    let runningBest = Number.NEGATIVE_INFINITY;
    return run.restarts.map((restart) => {
      runningBest = Math.max(runningBest, restart.bestScore);
      return {
        restart: restart.restart,
        startScore: restart.startScore,
        bestSoFar: runningBest,
      };
    });
  }, [run.restarts]);

  return (
    <div className="search-results">
      {partial ? (
        <output className="search-results__message search-results__partial">
          {`Partial. Cancelled after ${run.restarts.length} of ${run.requestedRestarts} restarts.`}
        </output>
      ) : null}

      {curve !== null ? (
        <div className="search-results__curve">
          <ScoreCurve
            points={curve.points}
            markers={curve.markers}
            bestScore={best?.score ?? null}
          />
          <Collapsible.Root className="note">
            <Collapsible.Trigger className="note__trigger">
              Show the curve as a table
            </Collapsible.Trigger>
            <Collapsible.Panel className="note__body">
              <table className="ranked-table">
                <thead>
                  <tr>
                    <th scope="col">Restart</th>
                    <th scope="col">Score at the restart</th>
                    <th scope="col">Best score so far</th>
                  </tr>
                </thead>
                <tbody>
                  {restartRows.map((row) => (
                    <tr key={row.restart}>
                      <td>{row.restart}</td>
                      <td className="mono">{row.startScore.toFixed(1)}</td>
                      <td className="mono">{row.bestSoFar.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Collapsible.Panel>
          </Collapsible.Root>
        </div>
      ) : null}

      {best !== null && bestText !== null ? (
        <div className="search-results__best">
          <p id={`${idBase}-text`} className="field-label">
            Best text so far
          </p>
          <section
            aria-labelledby={`${idBase}-text`}
            className="search-results__text mono role-state-text"
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box needs a tab stop
            tabIndex={0}
          >
            {bestText}
          </section>
          {letterCount > SEARCH_TEXT_LETTER_LIMIT ? (
            <p className="label-muted">
              {`The best text decrypts all ${letterCount} letters with this key.`}
            </p>
          ) : null}
          <p className="field-label">
            Best key so far{" "}
            <span className="search-results__tag">Best so far</span>
          </p>
          <p className="search-results__key mono">{`A to Z: ${best.key}`}</p>
        </div>
      ) : null}

      {ranked.length > 0 ? (
        <div className="search-results__ranked">
          <h3 className="leak-part__heading">Ranked restarts</h3>
          <RankedTable
            candidates={candidates}
            matchedRank={matchedRank}
            closestRank={closest?.rank ?? null}
            closestCorrect={closest?.correct ?? null}
            keyLength={KEY_LENGTH}
            onUseKey={onUseKey}
            copy={RANKED_COPY}
            scoreNote={SCORE_NOTE}
            direction="higher"
            limit={showAll ? ranked.length : RANKED_SHOWN}
            scoreDecimals={1}
            sourceColumn={{
              label: "Restart",
              value: (row) => String(restartByRank.get(row.rank) ?? ""),
            }}
          />
          {same.count > 1 ? (
            <p className="label-muted">
              {`${same.count} restarts reached the same text.${same.keysDiffer ? " Their keys differ only for letters that do not occur in it, so the score cannot tell them apart." : ""}`}
            </p>
          ) : null}
          {ranked.length > RANKED_SHOWN ? (
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              aria-expanded={showAll}
              onClick={() => setShowAll((open) => !open)}
            >
              {showAll
                ? `Show the top ${RANKED_SHOWN}`
                : `Show all ${ranked.length} restarts`}
            </button>
          ) : null}
        </div>
      ) : null}

      {practiceKey !== null ? (
        <div className="search-results__practice">
          {topCheck !== null ? (
            <div className="search-results__check">
              <button
                type="button"
                className="attack-btn attack-btn--secondary"
                onClick={() =>
                  top === null
                    ? undefined
                    : setChecked({
                        key: top.key,
                        result: topCheck.match ? "match" : "mismatch",
                      })
                }
              >
                Check the top key
              </button>
              {check === "match" ? (
                <output className="search-results__message">
                  {`The top key is the practice key, for the ${topCheck.compared} letters that occur in the practice text. The key is revealed.`}
                </output>
              ) : null}
              {check === "mismatch" && top !== null ? (
                <output className="search-results__message">
                  {`The top key is not the practice key. Its score is ${top.score.toFixed(1)}.`}
                </output>
              ) : null}
            </div>
          ) : null}

          <div className="search-results__give-up">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setDialogOpen(true)}
            >
              Give up and show the practice key
            </button>
          </div>

          {revealed ? (
            <output className="search-results__reveal">
              <span className="search-results__line">
                {`The practice key is ${practiceKey}.`}
              </span>
              {absent.length > 0 ? (
                <span className="search-results__line label-muted">
                  {`${joinLetters(absent)} ${absent.length === 1 ? "does" : "do"} not occur in the practice text, and no attack can recover a letter that does not occur.`}
                </span>
              ) : null}
            </output>
          ) : null}

          <ReplaceDialog
            open={dialogOpen}
            title="Show the practice key?"
            body="The key will be shown, so this text is no longer a puzzle."
            confirmLabel="Show the key"
            cancelLabel="Keep trying"
            onConfirm={() => {
              setDialogOpen(false);
              setGivenUp(true);
            }}
            onCancel={() => setDialogOpen(false)}
          />
        </div>
      ) : null}

      {comparison !== null ? (
        <KeyComparisonBlock comparison={comparison} />
      ) : null}
    </div>
  );
}
