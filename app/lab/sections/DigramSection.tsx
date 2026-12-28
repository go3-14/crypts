import { useMemo, useState } from "react";
import { TOP_NGRAM_ROWS, type LabModel, type NgramRow } from "../model";
import { ViewToggle, type ViewOption } from "./ViewToggle";
import { blockTripleCounts, blockTripleTotal, topBlocks } from "./digramBlocks";
import { measureLetters, statLine } from "./viewStats";

// The most common digrams and trigrams (lab section 3). Both lists come from labModel, ties in
// alphabetical order, and each shows the empty copy when there are not enough letters.
//
// The "Read trigrams as" choice (plan 04-25) swaps the trigram list for the ten most common blocks of three
// cut from letter 1, with the block match readout. The default is the Phase 3 list.

export type { TrigramView } from "../viewLinks";
import type { TrigramView } from "../viewLinks";

const TRIGRAM_VIEWS: readonly ViewOption<TrigramView>[] = [
  { value: "every", label: "Every neighbouring trigram" },
  { value: "blocks-from-1", label: "Blocks of three from letter 1" },
];

export function DigramSection({
  model,
  view: viewProp,
  onViewChange,
}: {
  model: LabModel;
  view?: TrigramView;
  onViewChange?: (view: TrigramView) => void;
}) {
  const [internalView, setInternalView] = useState<TrigramView>("every");
  const view = viewProp ?? internalView;
  const isBlocks = view === "blocks-from-1";

  const blockRows = useMemo(
    () =>
      topBlocks(
        blockTripleCounts(model.letters),
        blockTripleTotal(model.letters),
        TOP_NGRAM_ROWS,
      ),
    [model.letters],
  );
  const stats = useMemo(() => measureLetters(model.letters), [model.letters]);

  function chooseView(next: TrigramView) {
    setInternalView(next);
    onViewChange?.(next);
  }

  return (
    <div className="lab-pairs">
      {isBlocks ? null : (
        <p className="label-muted">
          Counts overlap: in THE, the pairs TH and HE both count. Counts ignore
          spaces and punctuation, so a pair can join two words.
        </p>
      )}
      <ViewToggle
        label="Read trigrams as"
        options={TRIGRAM_VIEWS}
        value={view}
        onChange={chooseView}
      />
      <div className="lab-pairs__tables">
        <PairTable
          title="Digrams"
          column="Pair"
          rows={model.topDigrams}
          empty={model.emptyCopy.digrams}
        />
        {isBlocks ? (
          <PairTable
            title="Blocks of three"
            column="Block"
            rows={blockRows}
            empty={model.emptyCopy.trigrams}
          />
        ) : (
          <PairTable
            title="Trigrams"
            column="Trigram"
            rows={model.topTrigrams}
            empty={model.emptyCopy.trigrams}
          />
        )}
      </div>
      {isBlocks ? (
        <p className="lab-view-readout" data-testid="trigram-view-readout">
          {statLine(
            stats.blk3,
            4,
            (figure) => `Chance that two blocks match: ${figure}.`,
          )}
        </p>
      ) : null}
    </div>
  );
}

function PairTable({
  title,
  column,
  rows,
  empty,
}: {
  title: string;
  column: string;
  rows: readonly NgramRow[];
  empty: boolean;
}) {
  return (
    <div className="lab-pairs__table">
      <h3 className="heading">{title}</h3>
      {empty ? (
        <p className="label-muted">Not enough letters for pairs yet.</p>
      ) : (
        <div className="leak-table-wrap">
          <table className="leak-table">
            <caption className="leak-sr-only">{`Most common ${title.toLowerCase()}`}</caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">{column}</th>
                <th scope="col">Count</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.ngram}>
                  <td data-label="Rank">{index + 1}</td>
                  <td data-label={column} className="mono lab-pairs__gram">
                    {row.ngram}
                  </td>
                  <td data-label="Count">{row.count}</td>
                  <td data-label="Share">{`${row.share.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
