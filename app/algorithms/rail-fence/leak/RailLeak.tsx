// The letter-count picture for What it leaks. The plaintext and the ciphertext have the same letters, so
// the two charts are identical. Both use the shared LetterBars on one scale, and the summary sentence is
// computed from the counts. The page renders the section heading and its summary sentence.
import { railEncrypt, RAIL_MAX, RAIL_MIN } from "../../../engine/railfence";
import { lettersOf } from "../../../engine/vigenere";
import { LetterBars } from "../../../ui/analysis/LetterBars";
import "./RailLeak.css";

export interface RailLeakProps {
  // The plaintext text. Its letters are counted, and the ciphertext is made from them.
  text: string;
  // The rail count, a whole number from RAIL_MIN to RAIL_MAX. Any other value draws nothing.
  rails: number;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SCALE_STEP = 5;
const SCALE_MIN = 5;

// The count of each letter A to Z in a text, from letters already normalised by the engine.
function countsOf(letters: string): number[] {
  const counts = new Array<number>(LETTERS.length).fill(0);
  for (let i = 0; i < letters.length; i++) {
    const index = letters.charCodeAt(i) - 65;
    if (index >= 0 && index < LETTERS.length) {
      counts[index] = (counts[index] ?? 0) + 1;
    }
  }
  return counts;
}

export function RailLeak({ text, rails }: RailLeakProps) {
  const isRailCount =
    Number.isInteger(rails) && rails >= RAIL_MIN && rails <= RAIL_MAX;
  const plain = isRailCount ? lettersOf(text) : "";
  if (plain.length === 0) {
    return null;
  }
  const cipher = railEncrypt(plain, rails);
  // The two count lists are the same, because a rail fence moves letters and does not change them.
  const plainCounts = countsOf(plain);
  const cipherCounts = countsOf(cipher);
  const total = plain.length;
  const percentOf = (counts: number[]) =>
    counts.map((count) => (count * 100) / total);
  const plainPercent = percentOf(plainCounts);
  const cipherPercent = percentOf(cipherCounts);

  // The most common letter, and the first one in A to Z order when two tie.
  let top = 0;
  for (let i = 1; i < LETTERS.length; i++) {
    if ((plainCounts[i] ?? 0) > (plainCounts[top] ?? 0)) top = i;
  }
  const topCount = plainCounts[top] ?? 0;

  // One shared scale for both charts: the largest share, rounded up to a step of 5 percent.
  const largest = Math.max(...plainPercent, ...cipherPercent);
  const yMax = Math.max(
    SCALE_MIN,
    Math.ceil(largest / SCALE_STEP) * SCALE_STEP,
  );

  return (
    <div className="rail-leak">
      <div className="rail-leak__charts">
        <LetterBars
          values={plainPercent}
          role="plain"
          yMax={yMax}
          label="Plaintext letter counts"
        />
        <LetterBars
          values={cipherPercent}
          role="cipher"
          yMax={yMax}
          label="Ciphertext letter counts, same letters"
        />
      </div>
      <p className="leak-sr-only">
        {`Plaintext and ciphertext have the same letter counts. ${LETTERS.charAt(top)} is the most common letter, ${topCount} times.`}
      </p>
      <p className="rail-leak__caption label-muted">
        The two charts are the same. Letter frequency analysis, which breaks
        substitution, finds nothing here.
      </p>
      <p className="rail-leak__limits">
        Equal counts do not show the rail count. Only the zigzag and the search
        find it.
      </p>
    </div>
  );
}
