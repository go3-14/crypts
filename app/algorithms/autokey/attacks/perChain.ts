// Per-chain chi-squared test on Autokey, the contrast method on the Autokey page. Chain j holds the
// positions j, j+k, j+2k and so on. Each primer letter controls its own chain: for every guess u of
// the primer letter, the chain's plaintext is rebuilt (P_i = C_i - P_(i-k), starting from C_j - u),
// and the guess whose chain is closest to English by chi-squared wins. Each chain is scored alone, so
// an early error carries into the later letters. The method is toy-only: it works for short primers
// and fails as the primer grows. Results carry toyOnly so no page can present it as a full break.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import {
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
} from "../../../engine/autokey";
import { lettersOf } from "../../../engine/vigenere";
import { chiSquared } from "../../../analysis/columns";

// Letters kept for each primer position, best first.
export const PER_CHAIN_TOP = 3;

export interface PerChainCandidate {
  letter: string;
  // Chi-squared of the chain for this guess. Null when no positions of the text fall in the chain.
  chi: number | null;
}

export interface PerChainResult {
  primerLength: number;
  // The best letter for each primer position, in order.
  primer: string;
  // For each primer position, the best PER_CHAIN_TOP guesses with their chi-squared values.
  candidates: PerChainCandidate[][];
  // Always true. The page shows this result as a toy-only method.
  toyOnly: true;
}

function letterOf(n: number): string {
  return String.fromCharCode(65 + (((n % 26) + 26) % 26));
}

function valueOf(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

// The chain for primer position j, rebuilt for one guess u of that primer letter.
function chainFor(cipher: string, j: number, k: number, u: number): string {
  let chain = "";
  let prev = 0;
  let first = true;
  for (let i = j; i < cipher.length; i += k) {
    const c = valueOf(cipher.charAt(i));
    const p = first ? c - u : c - prev;
    first = false;
    prev = ((p % 26) + 26) % 26;
    chain += letterOf(prev);
  }
  return chain;
}

// The per-chain result for one primer length.
export function perChainChi(
  ciphertext: string,
  primerLength: number,
): PerChainResult {
  if (
    !Number.isInteger(primerLength) ||
    primerLength < AUTOKEY_PRIMER_MIN ||
    primerLength > AUTOKEY_PRIMER_MAX
  ) {
    throw new RangeError(
      `primer length must be from ${AUTOKEY_PRIMER_MIN} to ${AUTOKEY_PRIMER_MAX}`,
    );
  }
  const cipher = lettersOf(ciphertext);
  const primer: string[] = [];
  const candidates: PerChainCandidate[][] = [];
  for (let j = 0; j < primerLength; j++) {
    const scored: PerChainCandidate[] = [];
    for (let u = 0; u < 26; u++) {
      const chain = chainFor(cipher, j, primerLength, u);
      scored.push({
        letter: letterOf(u),
        chi: chain.length === 0 ? null : chiSquared(chain),
      });
    }
    // Chains with no letters give null chi and sort after every scored guess. A tie goes to the
    // earlier letter, so the result is the same on every run.
    scored.sort((a, b) => {
      if (a.chi === null && b.chi === null) return 0;
      if (a.chi === null) return 1;
      if (b.chi === null) return -1;
      return a.chi - b.chi;
    });
    candidates.push(scored.slice(0, PER_CHAIN_TOP));
    primer.push(scored[0]?.letter ?? "A");
  }
  return {
    primerLength,
    primer: primer.join(""),
    candidates,
    toyOnly: true,
  };
}

export const PER_CHAIN_LENGTHS: readonly number[] = Array.from(
  { length: AUTOKEY_PRIMER_MAX - AUTOKEY_PRIMER_MIN + 1 },
  (_, i) => AUTOKEY_PRIMER_MIN + i,
);

export interface PerChainRunParams {
  ciphertext: string;
  // Primer lengths to test. The default is every length from 1 to 12.
  lengths?: readonly number[];
}

export interface PerChainRunResult {
  results: PerChainResult[];
  toyOnly: true;
  complete: true;
}

// The job the worker runs. It yields once per primer length and returns one result per length.
export function* perChainRun(
  params: PerChainRunParams,
): AttackRun<PerChainRunResult> {
  const lengths = params.lengths ?? PER_CHAIN_LENGTHS;
  const results: PerChainResult[] = [];
  for (let index = 0; index < lengths.length; index++) {
    const length = lengths[index] ?? AUTOKEY_PRIMER_MIN;
    const result = perChainChi(params.ciphertext, length);
    results.push(result);
    const progress: AttackProgress = {
      done: index + 1,
      total: lengths.length,
      label: `Per-chain test, primer length ${length}`,
      snapshot: { length, primer: result.primer },
    };
    yield progress;
  }
  return { results, toyOnly: true, complete: true };
}
