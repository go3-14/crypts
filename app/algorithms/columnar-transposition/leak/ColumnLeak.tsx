// The letter-count section of the columnar page. The plaintext and the ciphertext hold the same letters, so the two
// charts are identical. A letter chart cannot show the width or the order, and the text says so.
import { useMemo } from "react";
import { letterPercentages } from "../../../analysis/frequency";
import { lettersOf } from "../../../analysis/shiftRanking";
import { LetterBars } from "../../../ui/analysis/LetterBars";
import "./ColumnLeak.css";

// The shared y scale of the two charts, in percent. Both charts use the same value.
const DEFAULT_Y_MAX = 15;

export const COLUMN_LEAK_SUMMARY =
  "Columnar transposition keeps every letter, so the letter counts match before and after. The order of the columns is the key, and a letter chart cannot show it.";
export const COLUMN_LEAK_SAME_COUNTS =
  "Plaintext and ciphertext have the same letter counts.";
export const COLUMN_LEAK_LIMITS =
  "Equal counts do not show the width or the order. The hand method and the search below find them.";

export interface ColumnLeakProps {
  // The plaintext and the ciphertext of the text the charts show. They hold the same letters.
  plaintext: string;
  ciphertext: string;
}

export function ColumnLeak({ plaintext, ciphertext }: ColumnLeakProps) {
  const plainPercent = useMemo(
    () => letterPercentages(lettersOf(plaintext)),
    [plaintext],
  );
  const cipherPercent = useMemo(
    () => letterPercentages(lettersOf(ciphertext)),
    [ciphertext],
  );
  const highest = Math.max(0, ...plainPercent, ...cipherPercent);
  const yMax = Math.max(DEFAULT_Y_MAX, Math.ceil(highest / 5) * 5);

  return (
    <div className="leak-section column-leak">
      <h2>What it leaks</h2>
      <p>{COLUMN_LEAK_SUMMARY}</p>
      <p className="column-leak__summary">{COLUMN_LEAK_SAME_COUNTS}</p>
      <div className="column-leak__charts">
        <section className="leak-part">
          <h3 className="leak-part__heading">Plaintext letter counts</h3>
          <LetterBars
            values={plainPercent}
            role="plain"
            yMax={yMax}
            label="Plaintext"
          />
        </section>
        <section className="leak-part">
          <h3 className="leak-part__heading">
            Ciphertext letter counts, same letters
          </h3>
          <LetterBars
            values={cipherPercent}
            role="cipher"
            yMax={yMax}
            label="Ciphertext"
          />
        </section>
      </div>
      <p>{COLUMN_LEAK_LIMITS}</p>
    </div>
  );
}
