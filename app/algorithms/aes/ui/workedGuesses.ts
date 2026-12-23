// The worked lines of the stage after set 1 (D-44), and the run's time label. These are plain
// functions of the run's own checks, so they can be tested without the page.
import type { SquareByteCheck } from "../attacks/square";

export function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// Reads one byte of round key 4 from the run's hex, or null when the run recovered no key.
export function recoveredByte(roundKey4: string, byte: number): number | null {
  if (roundKey4.length !== 32) return null;
  const value = Number.parseInt(roundKey4.slice(2 * byte, 2 * byte + 2), 16);
  return Number.isNaN(value) ? null : value;
}

// The guess the page shows as staying: the value the run recovered, when set 1 keeps it. The lowest
// kept guess is the fallback for a run that recovered nothing.
export function stayingGuess(
  check: SquareByteCheck,
  recovered: number | null,
): number | null {
  if (recovered !== null && check.setOneKept.includes(recovered)) {
    return recovered;
  }
  return check.stays?.guess ?? null;
}

function joinHex(values: readonly number[]): string {
  const hex = values.map(hexByte);
  if (hex.length <= 1) return hex.join("");
  const last = hex[hex.length - 1];
  return `${hex.slice(0, -1).join(", ")} and ${last}`;
}

// The chance survivors of set 1: kept by set 1 but not the guess shown as staying. Set 2 rules some
// out. The rest reach the check block, which rules them out.
export function chanceLines(
  check: SquareByteCheck,
  staying: number | null,
): string[] {
  if (staying === null) return [];
  const chance = check.setOneKept.filter((guess) => guess !== staying);
  if (chance.length === 0) return [];
  const ruledOut = chance.filter((guess) => !check.setTwoKept.includes(guess));
  const kept = chance.filter((guess) => check.setTwoKept.includes(guess));
  const lines: string[] = [];
  if (ruledOut.length > 0) {
    const single = ruledOut.length === 1;
    lines.push(
      `${single ? "Guess" : "Guesses"} ${joinHex(ruledOut)} also ${single ? "stays" : "stay"}, but only by chance. Set 2 ${single ? "rules it" : "rules them"} out.`,
    );
  }
  if (kept.length > 0) {
    const single = kept.length === 1;
    lines.push(
      `${single ? "Guess" : "Guesses"} ${joinHex(kept)} also ${single ? "stays" : "stay"} after set 2, so only the check block ${single ? "rules it" : "rules them"} out.`,
    );
  }
  return lines;
}

// The run's time in this browser: a whole number of milliseconds, or "under 1 ms".
export function timeLabel(elapsedMs: number): string {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 1) return "under 1 ms";
  return `${Math.round(elapsedMs)} ms`;
}
