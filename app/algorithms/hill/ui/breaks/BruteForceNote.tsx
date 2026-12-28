// The text-only note on the size of the Hill key spaces (How it breaks). It runs no search. Every number is
// computed from 26, never typed.
import "./HillBreaks.css";

const ALPHABET_SIZE = 26;

// Groups the digits of a whole number in threes, as 456,976 is written.
function withGroups(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function BruteForceNote() {
  const keys2 = ALPHABET_SIZE ** 4;
  const keys3 = ALPHABET_SIZE ** 9;
  const trillions = (keys3 / 1e12).toFixed(1);
  return (
    <div className="hill-breaks__note">
      <p>
        {`There are 26 to the power 4, which is ${withGroups(keys2)}, matrices of size 2 by 2. Each could be tested against the text. This page does not run that test. Use the known-plaintext solve when you have two known blocks.`}
      </p>
      <p>
        {`A 3 by 3 key has 26 to the power 9 matrices, about ${trillions} trillion. This page runs no search for 3 by 3 keys.`}
      </p>
    </div>
  );
}
