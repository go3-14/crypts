// The sentences the AES attack page shows for a run that did not recover a key (W-6, W-7). They are plain
// functions, so the rules can be tested without a browser. No sentence here says that a key is shown.

// The plaintexts of one set of the square attack. Set 1 is complete at 256 sent, and set 2 at 512.
const SET_SIZE = 256;

// The sentence for a run that was cancelled after it had sent this many plaintexts (the progress snapshot).
// Null means no progress was reported. The check block is the 513th plaintext, so at 512 both sets are sent.
export function cancelledSentence(plaintexts: number | null): string {
  if (plaintexts === null || plaintexts === 0) {
    return "Cancelled before any set finished. No key recovered yet.";
  }
  if (plaintexts < SET_SIZE) {
    return "Cancelled during set 1 of 2. No key recovered yet.";
  }
  if (plaintexts === SET_SIZE) {
    return "Cancelled after set 1 of 2. No key recovered yet.";
  }
  if (plaintexts < 2 * SET_SIZE) {
    return "Cancelled during set 2 of 2. No key recovered yet.";
  }
  return "Cancelled after set 2 of 2. No key recovered yet.";
}

// The sentence for a finished run that reports an error and recovered no key. The reason is the engine's.
export function noKeyRecoveredSentence(reason: string): string {
  return `No key recovered: ${reason}. No key is shown.`;
}
