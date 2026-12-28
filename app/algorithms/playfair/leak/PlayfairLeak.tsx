// The Playfair digram picture under What it leaks. The picture is built from the ciphertext of the working
// example only. The digram counts are the non-overlapping pairs read from the start of that ciphertext, so
// J (which never appears in Playfair ciphertext) has an empty row and column. The letter chart uses the same
// ciphertext with the English reference. The page passes the ciphertext and the square in.
import { Collapsible } from "@base-ui/react/collapsible";
import { useMemo } from "react";
import { ENGLISH_FREQUENCY_PERCENT } from "../../../analysis/english";
import { letterPercentages } from "../../../analysis/frequency";
import { Heatmap26 } from "../../../ui/analysis/Heatmap26";
import { LetterBars } from "../../../ui/analysis/LetterBars";
import { useNarrow } from "../../../ui/useNarrow";
import { PairReverse } from "../ui/PairReverse";
import "../../../ui/analysis/leak.css";
import "./PlayfairLeak.css";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SIZE = 26;
// The pair shown beside the picture, computed from the square.
const EXAMPLE_PAIR = "HI";

export interface PlayfairLeakProps {
  // The ciphertext of the working example. Only letters A to Z count.
  ciphertext: string;
  // The square of the working example, 25 letters row by row.
  square: readonly string[];
}

// The letters of a text as 0 to 25 (A to Z), other characters dropped.
export function ciphertextLetterCodes(text: string): number[] {
  const codes: number[] = [];
  for (const ch of text.toUpperCase()) {
    const code = ch.charCodeAt(0) - 65;
    if (code >= 0 && code < SIZE) codes.push(code);
  }
  return codes;
}

// Counts the non-overlapping pairs of a ciphertext, read from its start.
export function digramCountsOf(codes: readonly number[]): {
  counts: number[][];
  pairs: number;
  equal: number;
} {
  const counts = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => 0),
  );
  let pairs = 0;
  let equal = 0;
  for (let i = 0; i + 1 < codes.length; i += 2) {
    const a = codes[i] ?? 0;
    const b = codes[i + 1] ?? 0;
    const row = counts[a];
    if (row !== undefined) row[b] = (row[b] ?? 0) + 1;
    pairs += 1;
    if (a === b) equal += 1;
  }
  return { counts, pairs, equal };
}

// The most common pair and its count. Ties go to the earlier pair in alphabet order.
function mostCommon(counts: readonly (readonly number[])[]): {
  a: number;
  b: number;
  n: number;
} {
  let best = { a: 0, b: 0, n: -1 };
  counts.forEach((row, a) =>
    row.forEach((n, b) => {
      if (n > best.n) best = { a, b, n };
    }),
  );
  return best;
}

export function PlayfairLeak({ ciphertext, square }: PlayfairLeakProps) {
  const narrow = useNarrow();
  const codes = useMemo(() => ciphertextLetterCodes(ciphertext), [ciphertext]);
  const { counts, pairs, equal } = useMemo(
    () => digramCountsOf(codes),
    [codes],
  );
  const percentages = useMemo(
    () => letterPercentages(ciphertext),
    [ciphertext],
  );
  const top = mostCommon(counts);
  const topPair = `${ALPHABET.charAt(top.a)}${ALPHABET.charAt(top.b)}`;
  const topPercent = pairs === 0 ? 0 : (top.n / pairs) * 100;
  const yMax = Math.max(
    15,
    Math.ceil(Math.max(...percentages, ...ENGLISH_FREQUENCY_PERCENT)),
  );
  const letters = codes.length;

  return (
    <div className="playfair-leak">
      <div className="playfair-leak__picture">
        <div className="playfair-leak__scroll">
          <Heatmap26
            values={counts}
            labels={ALPHABET.split("")}
            ariaLabel="Digram counts of the ciphertext of the working example"
          />
        </div>
        <p className="playfair-leak__readout">
          {`${topPair.charAt(0)} then ${topPair.charAt(1)}: ${top.n} times, ${topPercent.toFixed(1)} percent of ${pairs} pairs.`}
        </p>
        <p className="playfair-leak__caption">
          {`Rows are the first letter of a pair, columns the second. The pairs are the non-overlapping pairs read from the start of the ciphertext of the working example: ${pairs} pairs from ${letters} letters of the working example. They are not every adjacent couple. The leak view never uses the practice text. J never appears in Playfair ciphertext, so its row and column stay empty.`}
        </p>
      </div>
      <div className="playfair-leak__pair">
        <PairReverse square={square} pair={EXAMPLE_PAIR} />
        <p className="playfair-leak__equal">
          {`Pairs with two equal letters in the ciphertext: ${equal}. Two different letters always give two different letters, so this count is 0 by the rule.`}
        </p>
      </div>
      <LetterBars
        values={percentages}
        reference={ENGLISH_FREQUENCY_PERCENT}
        role="cipher"
        yMax={yMax}
        label="Ciphertext"
      />
      <p className="playfair-leak__limits">
        The picture shows the ciphertext only. It does not show the key or the
        message. A pattern in pairs is a clue for the search below, not a
        result.
      </p>
      <Collapsible.Root
        key={narrow ? "phone" : "wide"}
        defaultOpen={narrow}
        className="playfair-leak__table"
      >
        <Collapsible.Trigger className="playfair-leak__trigger">
          Digram counts as a table
        </Collapsible.Trigger>
        <Collapsible.Panel>
          <div className="playfair-leak__table-scroll">
            <table className="leak-table leak-table--compact">
              <thead>
                <tr>
                  <th scope="col">First</th>
                  {ALPHABET.split("").map((ch) => (
                    <th key={ch} scope="col">
                      {ch}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {counts.map((row, a) => (
                  <tr key={ALPHABET.charAt(a)}>
                    <th scope="row">{ALPHABET.charAt(a)}</th>
                    {row.map((n, b) => (
                      <td
                        key={ALPHABET.charAt(b)}
                        data-label={`${ALPHABET.charAt(a)} then ${ALPHABET.charAt(b)}`}
                      >
                        {n}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}
