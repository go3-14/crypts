// The letter pair scorer shared by the Playfair and columnar searches. A plaintext is a Uint8Array of letter
// values (0 to 25). The score is the sum of the English log probabilities of each adjacent pair, from
// app/analysis/bigram.ts. Pure: no DOM, no React and no worker globals, so it runs in Node.
import { logProbability } from "./bigram";

export function digramScore(plain: Uint8Array): number {
  let total = 0;
  for (let i = 1; i < plain.length; i++) {
    total += logProbability(plain[i - 1] ?? 0, plain[i] ?? 0);
  }
  return total;
}
