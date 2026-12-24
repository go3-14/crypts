// The affine leak charts under What it leaks. The plaintext chart uses the working example with the English
// line. The ciphertext chart uses the working example's ciphertext, which stays fixed, and draws the English
// line moved to the cipher letters by the a and b in the key area. Both charts use the shared scale. The
// charts always use the working example, never the practice text, so the practice text is not shown before
// the break.
import { useMemo } from "react";
import { Link } from "react-router";
import { ENGLISH_FREQUENCY_PERCENT } from "../../../analysis/english";
import { letterPercentages } from "../../../analysis/frequency";
import { lettersOf } from "../../../analysis/shiftRanking";
import {
  encryptAffine,
  inverseMultiplier,
  isValidMultiplier,
} from "../../../engine/affine";
import { LetterBars } from "../../../ui/analysis/LetterBars";
import { AFFINE_EXAMPLE } from "../examples";
import "./AffineLeak.css";

// The shared y scale of the frequency charts, in percent. Both charts on the page use the same value.
const Y_MAX = 15;
const ENGLISH = ENGLISH_FREQUENCY_PERCENT;
const ALPHABET = 26;

const LEAK_SUMMARY =
  "Affine keeps the shape of the letter frequencies, so it leaks what a shift leaks. Its mapping relabels the alphabet and does not add a new one.";
const LEAK_LIMITS_BEFORE_LAB =
  "The frequency shape shows a monoalphabetic cipher. It does not show the key, and a flat frequency would not prove the cipher strong. Digram shapes leak as well: see ";
const REFERENCE_CAPTION =
  "The dashed line is English letter frequency, moved to the cipher letters by the a and b in the key area.";
const NO_REFERENCE_CAPTION =
  "No English line is drawn, because the a in the key area does not make a mapping.";

// The working example, in plaintext and in the ciphertext it makes with its own key. Computed once.
const WORKED_PLAINTEXT = lettersOf(AFFINE_EXAMPLE.plaintext);
const WORKED_CIPHERTEXT = lettersOf(
  encryptAffine(AFFINE_EXAMPLE.plaintext, AFFINE_EXAMPLE.a, AFFINE_EXAMPLE.b),
);
const WORKED_PLAIN_PERCENT = letterPercentages(WORKED_PLAINTEXT);
const WORKED_CIPHER_PERCENT = letterPercentages(WORKED_CIPHERTEXT);

// The English frequency at each cipher letter under the key (a, b). A cipher letter c comes from the plaintext
// letter a^-1 (c - b) mod 26, so its expected frequency is the English frequency of that plaintext letter.
// Null when a is not a valid multiplier, because then no such mapping exists.
export function englishUnderKey(a: number, b: number): number[] | null {
  if (!isValidMultiplier(a)) return null;
  const inverse = inverseMultiplier(a);
  return Array.from({ length: ALPHABET }, (_, cipher) => {
    const plain = (((inverse * (cipher - b)) % ALPHABET) + ALPHABET) % ALPHABET;
    return ENGLISH[plain] ?? 0;
  });
}

export function AffineLeakCharts({
  a,
  b,
}: {
  // The a and b in the key area. Null when the value is not a whole number from 0 to 25.
  a: number | null;
  b: number | null;
}) {
  const underKey = useMemo(
    () => (a === null || b === null ? null : englishUnderKey(a, b)),
    [a, b],
  );

  return (
    <div className="leak-section affine-leak">
      <p>{LEAK_SUMMARY}</p>
      <p>
        {LEAK_LIMITS_BEFORE_LAB}
        <Link to="/lab">the lab</Link>.
      </p>
      <div className="affine-leak__charts">
        <section className="leak-part">
          <h3 className="leak-part__heading">Plaintext letter frequencies</h3>
          <LetterBars
            values={WORKED_PLAIN_PERCENT}
            reference={ENGLISH}
            role="plain"
            yMax={Y_MAX}
            label="Plaintext"
          />
        </section>
        <section className="leak-part">
          <h3 className="leak-part__heading">
            Ciphertext letter frequencies, same text
          </h3>
          <LetterBars
            values={WORKED_CIPHER_PERCENT}
            reference={underKey ?? undefined}
            role="cipher"
            yMax={Y_MAX}
            label="Ciphertext"
          />
          <p className="affine-leak__caption">
            {underKey === null ? NO_REFERENCE_CAPTION : REFERENCE_CAPTION}
          </p>
        </section>
      </div>
    </div>
  );
}
