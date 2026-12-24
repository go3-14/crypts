// The Caesar leak charts and the frequency break. The leak charts sit under What it leaks and always use the
// working example. The break sits under How it breaks: a decryption slider that slides the ciphertext bars
// against the English line, a live fit number, and the Rank all 26 shifts button. The ranking is the reveal
// (D-02), so nothing in the break shows the answer before the button is pressed.
import { useMemo, useState } from "react";
import { Slider } from "@base-ui/react/slider";
import { ENGLISH_FREQUENCY_PERCENT } from "../../../analysis/english";
import { chiSquared } from "../../../analysis/columns";
import { letterPercentages } from "../../../analysis/frequency";
import { lettersOf, rankShifts } from "../../../analysis/shiftRanking";
import { caesarDecrypt, caesarEncrypt } from "../../../engine/monoalphabetic";
import { LetterBars } from "../../../ui/analysis/LetterBars";
import { DemoAnchor } from "../../../ui/attacks/AttackMap";
import {
  RankedTable,
  type RankedCandidate,
  type RankedTableCopy,
} from "../../../ui/attacks/RankedTable";
import { CAESAR_EXAMPLE } from "../examples";
import "../ui/shift.css";
import "./CaesarLeak.css";

const MIN_SHIFT = 0;
const MAX_SHIFT = 25;
const LARGE_STEP = 5;
const PREVIEW_LETTERS = 32;
// The shared y scale of the frequency charts, in percent. The leak and break charts use the same one.
const Y_MAX = 15;
const ENGLISH = ENGLISH_FREQUENCY_PERCENT;

const LEAK_SUMMARY =
  "Shifting moves each letter to another letter, but it keeps every frequency. The ciphertext bars are the plaintext bars moved along the alphabet.";
const LEAK_LIMITS =
  "If the ciphertext bars match the English shape at one slide, that supports a single shift. A shape that matches English when sorted by height, but not at any slide, only suggests a one-to-one substitution. A text too short to have a shape shows nothing, and a flat frequency would not prove the cipher strong.";

const BREAK_BODY =
  "Real text uses some letters much more often than others. Slide the decryption shift until the ciphertext bars line up with the English line. The fit number falls as they line up. Your own best shift comes before the full ranking.";
const HIDDEN_BEFORE_RANK =
  "The full ranking is hidden until you press the button. The ranking is also where the practice shift is shown.";
const AFTER_RANK =
  "The most common letter is often E. That guess fails on short texts, so use the ranking.";
const TOO_SHORT_TO_RANK =
  "Not enough letters to rank the shifts yet. Type at least two letters.";
const TOO_SHORT_TO_FIT = "Fit: not enough letters to score yet.";

const RANKED_COPY: RankedTableCopy = {
  keyColumn: "Shift",
  matchedLabel: "Matches the key you used",
  noMatchText: () => "",
};

const RANKING_SCORE_NOTE =
  "Lower is closer to English. Chi-squared compares the counts of the text with English letter frequencies.";

// The working example, in plaintext and in the ciphertext it makes. The leak charts never change with the
// input, so they are computed once.
const WORKED_PLAINTEXT = lettersOf(CAESAR_EXAMPLE.plaintext);
const WORKED_CIPHERTEXT = lettersOf(
  caesarEncrypt(CAESAR_EXAMPLE.plaintext, CAESAR_EXAMPLE.shift),
);
const WORKED_PLAIN_PERCENT = letterPercentages(WORKED_PLAINTEXT);
const WORKED_CIPHER_PERCENT = letterPercentages(WORKED_CIPHERTEXT);

// The ciphertext bars at a decryption shift s. Decrypting with s moves the ciphertext letter at place p + s
// to place p, so each place takes the bar of that letter. The English line does not move.
export function slideBars(percent: readonly number[], shift: number): number[] {
  return percent.map((_, place) => percent[(place + shift) % 26] ?? 0);
}

function letterOf(shift: number): string {
  return String.fromCharCode(65 + shift);
}

// The chi-squared fit of the decryption at this shift, to one decimal, or the too-short copy.
function fitText(letters: string, shift: number): string {
  if (letters.length < 2) return TOO_SHORT_TO_FIT;
  const chi = chiSquared(caesarDecrypt(letters, shift));
  return `Fit: ${chi.toFixed(1)}. Lower is closer to English.`;
}

function clampShift(value: number): number {
  return Math.min(MAX_SHIFT, Math.max(MIN_SHIFT, value));
}

// The two frequency charts under What it leaks. Both use the working example and the shared scale.
export function CaesarLeakCharts() {
  return (
    <div className="leak-section caesar-leak">
      <p>{LEAK_SUMMARY}</p>
      <p>{LEAK_LIMITS}</p>
      <div className="caesar-leak__charts">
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
            reference={ENGLISH}
            role="cipher"
            yMax={Y_MAX}
            label="Ciphertext"
          />
        </section>
      </div>
    </div>
  );
}

// The frequency break. breakText is the ciphertext the learner breaks. matchedShift is the key used to make
// it (encrypt mode with the learner's own text), or null when no key is known (decrypt mode).
export function CaesarFrequencyBreak({
  breakText,
  matchedShift,
}: {
  breakText: string;
  matchedShift: number | null;
}) {
  const [decryptShift, setDecryptShift] = useState(0);
  // The break text the ranking was made for. The ranking shows only while the text is unchanged (the
  // ranking clears when the ciphertext changes).
  const [rankedFor, setRankedFor] = useState<string | null>(null);

  const letters = useMemo(() => lettersOf(breakText), [breakText]);
  const percent = useMemo(() => letterPercentages(letters), [letters]);
  const slid = useMemo(
    () => slideBars(percent, decryptShift),
    [percent, decryptShift],
  );
  const shown = rankedFor !== null && rankedFor === breakText;
  const ranking = useMemo(
    () => (shown ? rankShifts(breakText) : []),
    [shown, breakText],
  );

  const candidates: RankedCandidate[] = useMemo(() => {
    const preview = letters.slice(0, PREVIEW_LETTERS);
    return ranking.map((row, index) => ({
      rank: index + 1,
      key: String(row.shift),
      score: row.chi,
      preview: caesarDecrypt(preview, row.shift),
    }));
  }, [ranking, letters]);

  const rankOf = (shift: number | null): number | null => {
    if (shift === null) return null;
    const index = ranking.findIndex((row) => row.shift === shift);
    return index < 0 ? null : index + 1;
  };
  const matchedRank = rankOf(matchedShift);
  const pickRank = rankOf(decryptShift);

  return (
    <div className="caesar-break">
      <h3 className="leak-part__heading">Break it by frequency</h3>
      <p>{BREAK_BODY}</p>

      <DemoAnchor rowIds={["frequency"]}>
        <div className="caesar-break__view">
          <LetterBars
            values={slid}
            reference={ENGLISH}
            role="cipher"
            yMax={Y_MAX}
            height={160}
            label="Ciphertext at this decryption shift"
          />
          <div className="caesar-key__controls">
            <div className="caesar-key__row">
              <Slider.Root
                className="caesar-key__slider"
                value={decryptShift}
                min={MIN_SHIFT}
                max={MAX_SHIFT}
                step={1}
                largeStep={LARGE_STEP}
                onValueChange={(value) => {
                  if (typeof value === "number") {
                    setDecryptShift(clampShift(value));
                  }
                }}
              >
                <Slider.Label className="caesar-key__label">
                  Decryption shift
                </Slider.Label>
                <Slider.Control className="caesar-key__control">
                  <Slider.Track className="caesar-key__track">
                    <Slider.Indicator className="caesar-key__indicator" />
                    <Slider.Thumb
                      className="caesar-key__thumb"
                      getAriaValueText={(_formatted, value) =>
                        `Decrypting with shift ${value}. Each ciphertext letter moves back ${value} places.`
                      }
                    />
                  </Slider.Track>
                </Slider.Control>
              </Slider.Root>
            </div>
            <div className="caesar-key__row">
              <button
                type="button"
                className="caesar-key__step"
                aria-label="Decrease decryption shift"
                onClick={() => setDecryptShift(clampShift(decryptShift - 1))}
              >
                −
              </button>
              <button
                type="button"
                className="caesar-key__step"
                aria-label="Increase decryption shift"
                onClick={() => setDecryptShift(clampShift(decryptShift + 1))}
              >
                +
              </button>
            </div>
          </div>
          <p className="caesar-break__fit">{fitText(letters, decryptShift)}</p>
        </div>
      </DemoAnchor>

      <DemoAnchor rowIds={["brute-force"]}>
        <div className="caesar-break__ranking">
          {!shown && (
            <p className="caesar-break__hidden">{HIDDEN_BEFORE_RANK}</p>
          )}
          <div>
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setRankedFor(breakText)}
            >
              Rank all 26 shifts
            </button>
          </div>
          {shown && ranking.length === 0 && (
            <p className="caesar-break__note">{TOO_SHORT_TO_RANK}</p>
          )}
          {shown && ranking.length > 0 && (
            <>
              <h4 className="caesar-break__heading">
                All 26 shifts, ranked by fit
              </h4>
              <RankedTable
                candidates={candidates}
                matchedRank={matchedRank}
                closestRank={null}
                closestCorrect={null}
                keyLength={1}
                onUseKey={(key) => setDecryptShift(Number(key))}
                copy={RANKED_COPY}
                scoreNote={RANKING_SCORE_NOTE}
                direction="lower"
                limit={26}
              />
              {pickRank !== null && (
                <p className="caesar-break__pick">
                  {pickRank === 1
                    ? "Your pick is the top rank."
                    : `Your pick, shift ${decryptShift} (${letterOf(decryptShift)}), is rank ${pickRank}.`}
                </p>
              )}
              <p className="caesar-break__note">{AFTER_RANK}</p>
            </>
          )}
        </div>
      </DemoAnchor>
    </div>
  );
}
