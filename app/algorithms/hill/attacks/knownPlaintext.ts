// Known-plaintext solve for a Hill key. The plaintext blocks form the matrix P and the ciphertext blocks form
// C, one block per column, and K = C P^-1 mod 26. It is exact when P has an inverse, and it refuses otherwise.
// It runs on the main thread: it is one small matrix operation, so it has no registry key and no worker.
import {
  hillSolveKey,
  type HillSize,
  type HillSolveResult,
} from "../../../engine/hill";

export function knownPlaintextAttack(
  plainBlocks: string,
  cipherBlocks: string,
  size: HillSize,
): HillSolveResult {
  return hillSolveKey(plainBlocks, cipherBlocks, size);
}
