import type { LabModel, NgramRow } from "../model";

// The most common digrams and trigrams (lab section 3). Both lists come from labModel, ties in
// alphabetical order, and each shows the empty copy when there are not enough letters.
export function DigramSection({ model }: { model: LabModel }) {
  return (
    <div className="lab-pairs">
      <p className="label-muted">
        Counts overlap: in THE, the pairs TH and HE both count. Counts ignore
        spaces and punctuation, so a pair can join two words.
      </p>
      <div className="lab-pairs__tables">
        <PairTable
          title="Digrams"
          column="Pair"
          rows={model.topDigrams}
          empty={model.emptyCopy.digrams}
        />
        <PairTable
          title="Trigrams"
          column="Trigram"
          rows={model.topTrigrams}
          empty={model.emptyCopy.trigrams}
        />
      </div>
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
