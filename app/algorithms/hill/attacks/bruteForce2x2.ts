// Brute force over every 2 by 2 Hill key. The keyspace is 26 to the power 4. Each key is checked with the
// engine first, so a key with no inverse mod 26 is skipped and never tried. Each decrypt is scored with the
// quadgram table. The text is cut to ANALYSIS_CHAR_LIMIT letters before the loop. Pure functions, no DOM.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import {
  hillCheckKey,
  hillDecryptBlocks,
  type HillKey,
} from "../../../engine/hill";
import type { ScoreFn } from "../../../engine/substitution-search";
import { ANALYSIS_CHAR_LIMIT } from "../../../engine/limits";
import { loadQuadgrams } from "../../substitution/quadgrams";

export const HILL_KEY_TOTAL = 26 ** 4;
const PREVIEW_LETTERS = 32;

export interface HillBruteForceParams {
  ciphertext: string;
  // The quadgram table bytes and their meta record, as the substitution search receives them.
  binary: Uint8Array;
  meta: unknown;
}

export interface HillBruteForceBest {
  // The key as letters in row order, A equal 0. The key "DDCF" is [[3, 3], [2, 5]].
  key: string;
  score: number;
  preview: string;
}

export interface HillBruteForceResult {
  total: number;
  tried: number;
  skipped: number;
  complete: boolean;
  best: HillBruteForceBest | null;
}

// The ciphertext as letters only, with the same rules as the engine, cut to the analysis limit.
function lettersOnly(text: string): string {
  return text
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, ANALYSIS_CHAR_LIMIT);
}

function keyLetters(key: HillKey): string {
  let out = "";
  for (const row of key) {
    for (const value of row) out += String.fromCharCode(65 + value);
  }
  return out;
}

// Validates eagerly, so a table that cannot be used throws when the attack is created.
export function hillBruteForce2x2(
  params: HillBruteForceParams,
): AttackRun<HillBruteForceResult> {
  const score = loadQuadgrams(params.binary, params.meta);
  const cipher = lettersOnly(params.ciphertext);
  if (cipher.length < 2) {
    throw new RangeError(
      "the 2 by 2 brute force needs at least two letters of text",
    );
  }
  return search(cipher, score);
}

function* search(
  cipher: string,
  score: ScoreFn,
): AttackRun<HillBruteForceResult> {
  let tried = 0;
  let skipped = 0;
  let done = 0;
  let best: HillBruteForceBest | null = null;

  for (let a = 0; a < 26; a += 1) {
    for (let b = 0; b < 26; b += 1) {
      for (let c = 0; c < 26; c += 1) {
        for (let d = 0; d < 26; d += 1) {
          done += 1;
          const key: HillKey = [
            [a, b],
            [c, d],
          ];
          if (hillCheckKey(key).ok) {
            tried += 1;
            const plain = hillDecryptBlocks(cipher, key);
            const values = new Uint8Array(plain.length);
            for (let i = 0; i < plain.length; i += 1) {
              values[i] = plain.charCodeAt(i) - 65;
            }
            const value = score(values);
            if (best === null || value > best.score) {
              best = {
                key: keyLetters(key),
                score: value,
                preview: plain.slice(0, PREVIEW_LETTERS),
              };
            }
          } else {
            skipped += 1;
          }
          // Yields after every key, so the worker can post progress and a stop request is never far away.
          const progress: AttackProgress = {
            done,
            total: HILL_KEY_TOTAL,
            label: `Tried ${tried} keys and skipped ${skipped} with no inverse`,
            snapshot: {
              tried,
              skipped,
              bestKey: best?.key ?? null,
              bestScore: best?.score ?? null,
            },
          };
          yield progress;
        }
      }
    }
  }

  return {
    total: HILL_KEY_TOTAL,
    tried,
    skipped,
    complete: true,
    best,
  };
}
