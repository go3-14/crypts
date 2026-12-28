// The probable word check of How it breaks (plan 04-27, UI-SPEC section 1 "Probable word"). The word gives key
// letters at its positions, the first k of them are the primer, and each later key letter must copy the word.
// The check runs on the main thread (probableWordAttack has no registry key). It never reads the practice primer.
import { useId, useMemo, useState } from "react";
import { NumberField } from "@base-ui/react/number-field";
import {
  autokeyDecrypt,
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
} from "../../../../engine/autokey";
import { lettersOf } from "../../../../engine/vigenere";
import { probableWordAttack } from "../../attacks/probableWord";
import { perChainChi } from "../../attacks/perChain";
import {
  BELOW_MEASURED_COPY,
  LETTERS_ERROR,
  MIN_MEASURED_LETTERS,
  NO_RUN_BODY,
  NO_RUN_HEADING,
  PREVIEW_LETTERS,
  RELIABILITY_LEAD,
  lettersInRange,
} from "./shared";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import "./AutokeyBreaks.css";

export const DEFAULT_WORD = "MYDEARLIZZY";
export const DEFAULT_WORD_PRIMER = 5;
const WORD_MIN = 2;
const WORD_MAX = 12;

// The UI-SPEC copy of this panel. Each sentence is copied word for word; {k}, {c} and so on are filled in.
const WORD_HELPER =
  'A word the message probably starts with. The attack places it at the start of the ciphertext. "MYDEARLIZZY" is a greeting with a name, the way a speech or a letter often opens, so it is a reasonable first guess for this passage. The check below tells you whether it fits the primer length.';
const LENGTH_HELPER =
  "The length to test. Where the word is longer than the primer, the page checks the length against the word.";
const RULE_COPY = (k: number) =>
  `The word gives a key letter at each of its positions. The first ${k} key letters are the primer. When the word is longer than the primer, each later key letter must copy a letter of the word, and the page checks that. A primer longer than the word is not checked, and the letters the word does not reach are filled by a search.`;
const WHOLE_NOTE =
  "The word fixes the whole primer, so no search is needed. The check decides the length.";
// A word of exactly the primer length has no later letters, so nothing checks the length.
const NO_LATER_NOTE =
  "The word fixes the whole primer, so no search is needed. It has no letters after the primer, so it does not test the length.";
const NO_LATER_LINE =
  "It has no letters after the primer, so it does not test the length.";
const PARTIAL_NOTE =
  "Not measured for this word and primer length. The search runs anyway.";
const TOO_LONG_COPY =
  "The word is longer than the ciphertext, so the check cannot run.";

export type WordCheck =
  | { kind: "whole"; primer: string; agree: number; preview: string }
  | { kind: "disagree"; disagree: number }
  | {
      kind: "partial";
      fixed: number;
      letters: string;
      primer: string;
      preview: string;
    }
  | { kind: "too-long" };

// Counts the later key letters that agree and disagree with the word, for a primer of length k.
function laterAgreement(
  cipher: string,
  word: string,
  k: number,
): { agree: number; disagree: number } {
  let agree = 0;
  let disagree = 0;
  for (let i = k; i < word.length; i++) {
    const key = (cipher.charCodeAt(i) - word.charCodeAt(i) + 26 * 2) % 26;
    const expected = word.charCodeAt(i - k) - 65;
    if (key === expected) agree += 1;
    else disagree += 1;
  }
  return { agree, disagree };
}

// The result of the check for one word and primer length. Pure; the panel calls it on Run.
export function wordCheck(
  ciphertext: string,
  rawWord: string,
  k: number,
): WordCheck {
  const cipher = lettersOf(ciphertext);
  const word = lettersOf(rawWord);
  if (word.length > cipher.length) return { kind: "too-long" };
  if (word.length >= k) {
    const outcome = probableWordAttack(cipher, word, k);
    if (outcome.status === "found") {
      return {
        kind: "whole",
        primer: outcome.primer,
        agree: word.length - k,
        preview: outcome.plaintext.slice(0, PREVIEW_LETTERS),
      };
    }
    return {
      kind: "disagree",
      disagree: laterAgreement(cipher, word, k).disagree,
    };
  }
  // The word fixes only its own length of primer letters. The rest are filled by the per-chain test.
  const fixed = word.length;
  let fixedLetters = "";
  for (let i = 0; i < fixed; i++) {
    const key = (cipher.charCodeAt(i) - word.charCodeAt(i) + 26 * 2) % 26;
    fixedLetters += String.fromCharCode(65 + key);
  }
  const fill = perChainChi(cipher, k).primer.slice(fixed);
  const primer = fixedLetters + fill;
  return {
    kind: "partial",
    fixed,
    letters: fixedLetters,
    primer,
    preview: autokeyDecrypt(cipher, primer).slice(0, PREVIEW_LETTERS),
  };
}

// The result sentence(s) for a check.
export function wordResultLines(check: WordCheck, k: number): string[] {
  switch (check.kind) {
    case "whole":
      return [
        check.agree === 0
          ? `The word fixes all ${k} primer letters: ${check.primer}. ${NO_LATER_LINE}`
          : `The word fixes all ${k} primer letters: ${check.primer}. ${check.agree} later key letters agree with the word.`,
      ];
    case "disagree":
      return [
        `${check.disagree} later key letters disagree with the word, so the word does not fit a primer of ${k} letters.`,
      ];
    case "partial":
      return [
        `The word fixes ${check.fixed} of ${k} primer letters: ${check.letters}. A search fills the other ${k - check.fixed}.`,
      ];
    case "too-long":
      return [TOO_LONG_COPY];
  }
}

// The reliability sentence above the button. A word that fixes the whole primer needs no search. Any other
// word has no committed rate: the file measures the first 11 letters of each sample, which the page's word
// does not have to be, so the note says the rate is not measured.
export function wordReliabilityBody(
  word: string,
  k: number,
  letters: number,
): string {
  if (letters < MIN_MEASURED_LETTERS) return BELOW_MEASURED_COPY;
  if (word.length > k) return WHOLE_NOTE;
  if (word.length === k) return NO_LATER_NOTE;
  return PARTIAL_NOTE;
}

export interface ProbableWordPanelProps {
  readonly ciphertext: string;
}

export function ProbableWordPanel({ ciphertext }: ProbableWordPanelProps) {
  const wordId = useId();
  const lengthId = useId();
  const letters = useMemo(() => lettersOf(ciphertext).length, [ciphertext]);
  const [word, setWord] = useState(DEFAULT_WORD);
  const [k, setK] = useState<number | null>(DEFAULT_WORD_PRIMER);
  const [ran, setRan] = useState<{
    word: string;
    k: number;
    check: WordCheck;
  } | null>(null);

  const wordOk = lettersInRange(word, WORD_MIN, WORD_MAX);
  const kOk =
    k !== null &&
    Number.isInteger(k) &&
    k >= AUTOKEY_PRIMER_MIN &&
    k <= AUTOKEY_PRIMER_MAX;
  const runnable = wordOk && kOk;

  function onRun() {
    if (!wordOk || k === null || !kOk) return;
    setRan({ word, k, check: wordCheck(ciphertext, word, k) });
  }

  return (
    <div
      id="demo-probable-word"
      className="attack-runner autokey-breaks autokey-breaks--word"
    >
      <h2 className="attack-runner__title">Probable word</h2>
      <div className="autokey-breaks__field">
        <label className="autokey-breaks__label" htmlFor={wordId}>
          Probable word at the start
        </label>
        <input
          id={wordId}
          className="autokey-breaks__text mono"
          type="text"
          value={word}
          aria-invalid={!wordOk || undefined}
          aria-describedby={`${wordId}-helper${!wordOk ? ` ${wordId}-error` : ""}`}
          onChange={(event) => setWord(event.target.value)}
        />
        <p className="autokey-breaks__helper" id={`${wordId}-helper`}>
          {WORD_HELPER}
        </p>
        {!wordOk && (
          <p className="autokey-breaks__error" id={`${wordId}-error`}>
            {LETTERS_ERROR}
          </p>
        )}
      </div>
      <div className="autokey-breaks__field">
        <label className="autokey-breaks__label" htmlFor={lengthId}>
          Primer length
        </label>
        <NumberField.Root
          id={lengthId}
          className="autokey-breaks__number"
          min={AUTOKEY_PRIMER_MIN}
          max={AUTOKEY_PRIMER_MAX}
          value={k}
          onValueChange={(value) => setK(value)}
        >
          <NumberField.Decrement
            className="autokey-breaks__step"
            aria-label="Decrease the primer length"
          >
            −
          </NumberField.Decrement>
          <NumberField.Input className="autokey-breaks__input" />
          <NumberField.Increment
            className="autokey-breaks__step"
            aria-label="Increase the primer length"
          >
            +
          </NumberField.Increment>
        </NumberField.Root>
        <p className="autokey-breaks__helper">{LENGTH_HELPER}</p>
      </div>
      <p className="autokey-breaks__explain">
        {RULE_COPY(kOk ? k : DEFAULT_WORD_PRIMER)}
      </p>
      <ReliabilityNote
        lead={RELIABILITY_LEAD}
        body={wordReliabilityBody(
          lettersOf(word),
          kOk ? k : DEFAULT_WORD_PRIMER,
          letters,
        )}
      />
      <button
        type="button"
        className="attack-btn attack-btn--secondary autokey-breaks__run"
        disabled={!runnable}
        onClick={onRun}
      >
        Run the word check
      </button>
      <div className="autokey-breaks__output" aria-live="polite">
        {ran === null ? (
          <div className="attack-runner__empty">
            <h3>{NO_RUN_HEADING}</h3>
            <p>{NO_RUN_BODY}</p>
          </div>
        ) : (
          <>
            {wordResultLines(ran.check, ran.k).map((line) => (
              <p key={line} className="autokey-breaks__result">
                {line}
              </p>
            ))}
            {(ran.check.kind === "whole" || ran.check.kind === "partial") && (
              <p className="autokey-breaks__preview mono">
                Preview: {ran.check.preview}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
