import { useMemo, useState } from "react";
import { LetterBars } from "../../ui/analysis/LetterBars";
import { ENGLISH_FREQUENCY_PERCENT } from "../../analysis/english";
import type { LabModel } from "../model";
import type { LetterOrder } from "../viewLinks";
import { ValuesDisclosure, useNarrow } from "./TextAlternatives";
import { ViewToggle, type ViewOption } from "./ViewToggle";
import { measureLetters, statLine } from "./viewStats";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LETTER_LIST: readonly string[] = LETTERS.split("");
// The shared scale starts at 15 percent, as on the Vigenère page, and grows in steps of 5.
const SCALE_FLOOR = 15;
// The English shares from largest to smallest. "Largest first" draws the dashed line in this order.
const ENGLISH_LARGEST_FIRST: readonly number[] = [
  ...ENGLISH_FREQUENCY_PERCENT,
].sort((a, b) => b - a);

export type { LetterOrder } from "../viewLinks";

const ORDER_VIEWS: readonly ViewOption<LetterOrder>[] = [
  { value: "alphabetical", label: "A to Z" },
  { value: "largest-first", label: "Largest first" },
];

// The indexes of the letters, largest share first. Equal shares keep alphabetical order.
function largestFirst(percentages: readonly number[]): number[] {
  return LETTER_LIST.map((_, index) => index).sort(
    (a, b) => (percentages[b] ?? 0) - (percentages[a] ?? 0) || a - b,
  );
}

// Letter frequencies (lab section 1). Bars are intermediate grey, the English line is dashed, and
// the values table is the text alternative. A single letter shows one bar with height, and one table row.
export function LetterSection({
  model,
  view: viewProp,
  onViewChange,
}: {
  model: LabModel;
  view?: LetterOrder;
  onViewChange?: (view: LetterOrder) => void;
}) {
  const narrow = useNarrow();
  const [internalOrder, setInternalOrder] =
    useState<LetterOrder>("alphabetical");
  const order = viewProp ?? internalOrder;
  const stats = useMemo(() => measureLetters(model.letters), [model.letters]);

  if (model.emptyCopy.letters || model.percentages === null) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  const percentages = model.percentages;
  const largest = Math.max(...percentages, ...ENGLISH_FREQUENCY_PERCENT);
  const yMax = Math.max(SCALE_FLOOR, Math.ceil(largest / 5) * 5);
  const onlyOneLetter = model.letterCount === 1;
  const sorted = order === "largest-first";
  const sequence = sorted
    ? largestFirst(percentages)
    : LETTER_LIST.map((_, index) => index);
  const rows = sequence
    .map((index) => ({
      letter: LETTER_LIST[index] ?? "",
      count: model.counts[index] ?? 0,
      percent: percentages[index] ?? 0,
      english: ENGLISH_FREQUENCY_PERCENT[index] ?? 0,
    }))
    .filter((row) => !onlyOneLetter || row.count > 0);

  function chooseOrder(next: LetterOrder) {
    setInternalOrder(next);
    onViewChange?.(next);
  }

  return (
    <div className="lab-letters">
      <p className="label-muted">
        {sorted
          ? "Bars show your letters from most to least common. The dashed line shows English letter frequencies sorted the same way, not the same letters."
          : "Bars show the share of each letter in your text. The dashed line shows standard English letter frequencies."}
      </p>
      <ViewToggle
        label="Order of bars"
        options={ORDER_VIEWS}
        value={order}
        onChange={chooseOrder}
      />
      <LetterBars
        values={sequence.map((index) => percentages[index] ?? 0)}
        letters={sequence.map((index) => LETTER_LIST[index] ?? "")}
        reference={sorted ? ENGLISH_LARGEST_FIRST : ENGLISH_FREQUENCY_PERCENT}
        role="state"
        yMax={yMax}
        height={narrow ? 120 : 160}
      />
      {sorted ? (
        <div
          className="lab-letters__readouts"
          data-testid="letter-view-readout"
        >
          <p>
            {statLine(
              stats.sortedL1,
              2,
              (figure) =>
                `Sorted letter spread: ${figure} percentage points from English, sorted the same way.`,
            )}
          </p>
          <p>
            {statLine(
              stats.chi2n,
              4,
              (figure) => `Chi-squared per letter against English: ${figure}.`,
            )}
          </p>
        </div>
      ) : null}
      <ValuesDisclosure
        label="Show the values"
        openLabel="Hide the values"
        narrow={narrow}
      >
        <table className="leak-table leak-table--compact">
          <caption className="leak-sr-only">
            Letter counts and percentages, with the English percentage
          </caption>
          <thead>
            <tr>
              <th scope="col">Letter</th>
              <th scope="col">Count</th>
              <th scope="col">Percent of letters</th>
              <th scope="col">
                {sorted ? "English percent for this letter" : "English percent"}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.letter}>
                <td data-label="Letter" className="mono">
                  {row.letter}
                </td>
                <td data-label="Count">{row.count}</td>
                <td data-label="Percent of letters">
                  {row.percent.toFixed(1)}
                </td>
                <td data-label="English percent">{row.english.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ValuesDisclosure>
    </div>
  );
}
