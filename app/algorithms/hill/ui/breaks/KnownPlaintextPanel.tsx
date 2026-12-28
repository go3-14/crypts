// The known-plaintext solve for the Hill page (How it breaks). The learner gives known plaintext blocks and their
// ciphertext. Solve runs the engine's known-plaintext solve, then checks the solved key against the rest of the
// text. Both the success and the refusal are written out in full, so the result line reads as a sentence.
import { useState } from "react";
import { knownPlaintextAttack } from "../../attacks/knownPlaintext";
import { HILL_3_EXAMPLE_KEY, HILL_WORKING_KEY } from "../../examples";
import {
  hillCheckKey,
  hillEncryptBlocks,
  type HillKey,
  type HillSize,
} from "../../../../engine/hill";
import "./HillBreaks.css";

// The 3 by 3 prefill is the first group of three 3-letter blocks, taken in lexical order of their block numbers
// (1, 2, 3; then 1, 2, 4; and so on), whose plaintext matrix has a determinant with no factor in common with 26.
// The search is deterministic, and its result is recorded here and checked by a test.
export const HILL_3_PREFILL_INDEXES: readonly number[] = [1, 2, 3];
export const HILL_3_PREFILL_DETERMINANT = 25;

// The 2 by 2 prefill is blocks 1 and 4 of the working text, IT and RU, as UI-SPEC gives them.
const HILL_2_PREFILL_INDEXES: readonly number[] = [1, 4];

const ALPHABET_SIZE = 26;

function mod26(n: number): number {
  return ((n % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

// The letters of the text as indexes 0 to 25, with ASCII letters only.
function lettersIndexesOf(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) out.push(code - 65);
    else if (code >= 97 && code <= 122) out.push(code - 97);
  }
  return out;
}

// The block with the given 1-based number, as letters. Blocks are cut from the start of the text.
function blockOf(letters: number[], size: number, number: number): string {
  return letters
    .slice((number - 1) * size, number * size)
    .map((value) => String.fromCharCode(65 + value))
    .join("");
}

// The determinant mod 26 of the 3 by 3 matrix whose columns are the three blocks.
function determinantOfColumns(columns: number[][]): number {
  const m = (r: number, c: number): number => columns[c]?.[r] ?? 0;
  const value =
    m(0, 0) * (m(1, 1) * m(2, 2) - m(1, 2) * m(2, 1)) -
    m(0, 1) * (m(1, 0) * m(2, 2) - m(1, 2) * m(2, 0)) +
    m(0, 2) * (m(1, 0) * m(2, 1) - m(1, 1) * m(2, 0));
  return mod26(value);
}

// The first group of three 3-letter blocks, in lexical order of block numbers, whose plaintext matrix has a
// determinant with no factor in common with 26. Null when the text has no such group.
export function findHill3Prefill(
  text: string,
): { indexes: number[]; determinant: number } | null {
  const letters = lettersIndexesOf(text);
  const count = Math.floor(letters.length / 3);
  const block = (number: number): number[] =>
    letters.slice((number - 1) * 3, number * 3);
  for (let a = 1; a <= count; a += 1) {
    for (let b = a + 1; b <= count; b += 1) {
      for (let c = b + 1; c <= count; c += 1) {
        const determinant = determinantOfColumns([
          block(a),
          block(b),
          block(c),
        ]);
        if (gcd(determinant, ALPHABET_SIZE) === 1) {
          return { indexes: [a, b, c], determinant };
        }
      }
    }
  }
  return null;
}

// The prefilled plaintext blocks and their ciphertext, for the size. The ciphertext comes from the engine.
function prefillFor(
  size: HillSize,
  text: string,
): { plain: string[]; cipher: string[] } {
  const letters = lettersIndexesOf(text);
  const indexes = size === 2 ? HILL_2_PREFILL_INDEXES : HILL_3_PREFILL_INDEXES;
  const key = size === 2 ? HILL_WORKING_KEY : HILL_3_EXAMPLE_KEY;
  const plain = indexes.map((number) => blockOf(letters, size, number));
  const cipher = plain.map((block) => hillEncryptBlocks(block, key));
  return { plain, cipher };
}

// The key row by row: numbers separated by spaces, rows separated by semicolons, so "3 3; 2 5" reads as a matrix.
function formatKey(key: HillKey): string {
  return key.map((row) => row.join(" ")).join("; ");
}

// Matches on the whole passage: each block of the text is encrypted with the solved key and compared with the
// ciphertext of the example key. A key that cannot encrypt matches nothing.
function countMatches(
  text: string,
  size: HillSize,
  key: HillKey,
): {
  matched: number;
  total: number;
} {
  const letters = lettersIndexesOf(text);
  const total = Math.floor(letters.length / size);
  if (!hillCheckKey(key).ok) return { matched: 0, total };
  const example = size === 2 ? HILL_WORKING_KEY : HILL_3_EXAMPLE_KEY;
  let matched = 0;
  for (let number = 1; number <= total; number += 1) {
    const plain = blockOf(letters, size, number);
    if (hillEncryptBlocks(plain, key) === hillEncryptBlocks(plain, example)) {
      matched += 1;
    }
  }
  return { matched, total };
}

type SolveOutcome =
  | { kind: "empty" }
  | { kind: "found"; key: HillKey; matched: number; total: number }
  | { kind: "refused"; determinant: number; factor: number };

export interface KnownPlaintextPanelProps {
  // The size of the key: 2 for a 2 by 2 key, 3 for a 3 by 3 key.
  size: HillSize;
  // The working text, which the prefill and the check read.
  text: string;
}

export function KnownPlaintextPanel({ size, text }: KnownPlaintextPanelProps) {
  // The page keys this panel by size, so the prefill is taken once per size.
  const [plain, setPlain] = useState<string[]>(
    () => prefillFor(size, text).plain,
  );
  const [cipher, setCipher] = useState<string[]>(
    () => prefillFor(size, text).cipher,
  );
  const [outcome, setOutcome] = useState<SolveOutcome | null>(null);

  // Only letters are kept, and no block is longer than the key size. Any change clears the result, so a result
  // never describes blocks that are no longer shown.
  function edit(which: "plain" | "cipher", index: number, value: string): void {
    const letters = value
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, size);
    if (which === "plain") {
      setPlain(plain.map((old, i) => (i === index ? letters : old)));
    } else {
      setCipher(cipher.map((old, i) => (i === index ? letters : old)));
    }
    setOutcome(null);
  }

  function solve(): void {
    const complete = [...plain, ...cipher].every(
      (block) => block.length === size,
    );
    if (!complete) {
      setOutcome({ kind: "empty" });
      return;
    }
    const result = knownPlaintextAttack(plain.join(""), cipher.join(""), size);
    if (result.ok) {
      const { matched, total } = countMatches(text, size, result.key);
      setOutcome({ kind: "found", key: result.key, matched, total });
      return;
    }
    if (result.reason === "cannot-solve") {
      setOutcome({
        kind: "refused",
        determinant: result.determinant,
        factor: result.factor,
      });
      return;
    }
    setOutcome({ kind: "empty" });
  }

  const emptyCopy =
    size === 2
      ? "Enter two blocks of 2 letters each to solve the key."
      : "Enter three blocks of 3 letters each.";

  return (
    <section id="demo-known-plaintext" className="hill-breaks">
      <div className="hill-breaks__fields">
        {plain.map((value, i) => (
          <div key={i} className="hill-breaks__pair">
            <label className="hill-breaks__field">
              <span>{`Plaintext block ${i + 1}`}</span>
              <input
                type="text"
                className="hill-breaks__input"
                value={value}
                maxLength={size}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => edit("plain", i, event.target.value)}
              />
            </label>
            <label className="hill-breaks__field">
              <span>{`Ciphertext block ${i + 1}`}</span>
              <input
                type="text"
                className="hill-breaks__input"
                value={cipher[i] ?? ""}
                maxLength={size}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => edit("cipher", i, event.target.value)}
              />
            </label>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="attack-btn attack-btn--secondary hill-breaks__solve"
        onClick={solve}
      >
        Solve the key
      </button>
      <output className="hill-breaks__result">
        {outcome === null ? null : outcome.kind === "empty" ? (
          <span className="hill-breaks__line">{emptyCopy}</span>
        ) : outcome.kind === "found" ? (
          <>
            <span className="hill-breaks__line hill-breaks__found">
              {`Key found: ${formatKey(outcome.key)}.`}
            </span>
            <span className="hill-breaks__line">
              {`Check against the rest of the text: ${outcome.matched} of ${outcome.total} blocks match.`}
            </span>
          </>
        ) : (
          <span className="hill-breaks__line hill-breaks__refused">
            {`These plaintext blocks cannot be solved. Their matrix has no inverse mod 26, because its determinant ${outcome.determinant} shares the factor ${outcome.factor} with 26. Choose other blocks.`}
          </span>
        )}
      </output>
      <p className="hill-breaks__body">
        The solve needs a plaintext matrix with an inverse. It is exact when the
        matrix has one. It does not search, so it gives no success rate.
      </p>
    </section>
  );
}
