import { LetterBars } from "../../ui/analysis/LetterBars";
import { ENGLISH_FREQUENCY_PERCENT } from "../../analysis/english";
import type { LabModel } from "../model";
import { ValuesDisclosure, useNarrow } from "./TextAlternatives";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// The shared scale starts at 15 percent, as on the Vigenère page, and grows in steps of 5.
const SCALE_FLOOR = 15;

// Letter frequencies (lab section 1). Bars are intermediate grey, the English line is dashed, and
// the values table is the text alternative. A single letter shows its own bar and row only.
export function LetterSection({ model }: { model: LabModel }) {
  const narrow = useNarrow();
  if (model.emptyCopy.letters || model.percentages === null) {
    return <p className="label-muted">Nothing to analyse yet.</p>;
  }
  const percentages = model.percentages;
  const largest = Math.max(...percentages, ...ENGLISH_FREQUENCY_PERCENT);
  const yMax = Math.max(SCALE_FLOOR, Math.ceil(largest / 5) * 5);
  const onlyOneLetter = model.letterCount === 1;
  const rows = LETTERS.split("")
    .map((letter, index) => ({
      letter,
      count: model.counts[index] ?? 0,
      percent: percentages[index] ?? 0,
      english: ENGLISH_FREQUENCY_PERCENT[index] ?? 0,
    }))
    .filter((row) => !onlyOneLetter || row.count > 0);

  return (
    <div className="lab-letters">
      <p className="label-muted">
        Bars show the share of each letter in your text. The dashed line shows
        standard English letter frequencies.
      </p>
      <LetterBars
        values={percentages}
        reference={ENGLISH_FREQUENCY_PERCENT}
        role="state"
        yMax={yMax}
        height={narrow ? 120 : 160}
      />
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
              <th scope="col">English percent</th>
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
