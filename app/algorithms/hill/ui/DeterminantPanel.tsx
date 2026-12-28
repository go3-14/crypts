// The determinant panel, always shown under the matrix (How it works, item 5). It reads the determinant, the
// greatest common factor with 26 and the reason from the engine's check. It never writes the key: the key is
// passed in and only read. A key with no inverse gets the refusal sentence and the words that say there is no
// output.
import { hillCheckKey, mod26, type HillKey } from "../../../engine/hill";
import "./MatrixSteps.css";

export interface DeterminantPanelProps {
  matrix: HillKey;
}

// The 2 by 2 expansion, written out as UI-SPEC gives it: "3 times 5 minus 3 times 2 = 9". The signed value is
// the sum that is written out. When it is not already a residue from 0 to 25, the sentence says what it is mod 26
// (review A-18): "1 times 2 minus 5 times 3 = -13, which is 13 mod 26".
function expansionOf(matrix: HillKey): string {
  const a = matrix[0]?.[0] ?? 0;
  const b = matrix[0]?.[1] ?? 0;
  const c = matrix[1]?.[0] ?? 0;
  const d = matrix[1]?.[1] ?? 0;
  const signed = a * d - b * c;
  const residue = mod26(signed);
  const tail = residue === signed ? "" : `, which is ${residue} mod 26`;
  return `${a} times ${d} minus ${b} times ${c} = ${signed}${tail}`;
}

export function DeterminantPanel({ matrix }: DeterminantPanelProps) {
  const check = hillCheckKey(matrix);
  if (check.ok) {
    const lead =
      matrix.length === 2
        ? `Determinant: ${expansionOf(matrix)}.`
        : `Determinant: ${check.determinant} mod 26.`;
    return (
      <div className="hill-det">
        <p className="hill-det__sentence">
          {`${lead} The greatest common factor of ${check.determinant} and 26 is 1, so the key has an inverse mod 26.`}
        </p>
      </div>
    );
  }
  // An entry that is not a whole number from 0 to 25 is the page's to report, so this panel says nothing.
  if (check.reason === "bad-entry") return null;

  const lead =
    matrix.length === 2
      ? `Determinant: ${expansionOf(matrix)}.`
      : `Determinant: ${check.determinant} mod 26.`;
  return (
    <div className="hill-det hill-det--invalid">
      <p className="hill-det__sentence">
        {`${lead} The greatest common factor of ${check.determinant} and 26 is ${check.factor}, so the key has no inverse mod 26. It cannot encrypt or decrypt. The key is not changed.`}
      </p>
      <output className="hill-det__no-output">
        No output: the key has no inverse mod 26.
      </output>
    </div>
  );
}
