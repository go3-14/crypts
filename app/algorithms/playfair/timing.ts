// The measured search times for the Playfair page, read from timing.json. The budget line shows the seconds
// for the 300 letter quadgram search from this file, so no time is typed into the copy. The file is
// provisional until plan 04-24 writes it again (see the "provisional" field).
import timingJson from "./timing.json";

export interface PlayfairTimingCell {
  readonly medianMs: number | null;
  readonly maxMs: number | null;
  readonly trials: number;
  readonly aboveTarget?: boolean;
  readonly overLimit?: boolean;
}

export interface PlayfairTimingFile {
  readonly asOf: string;
  readonly provisional: boolean;
  readonly budget: number;
  readonly targetMs: number;
  readonly hardMs: number;
  readonly lowered: readonly unknown[];
  readonly lengths: Readonly<
    Record<
      string,
      {
        readonly quadgram: PlayfairTimingCell;
        readonly letterPairs: PlayfairTimingCell;
      }
    >
  >;
}

export const PLAYFAIR_TIMING = timingJson as PlayfairTimingFile;

// The measured median of one search, in milliseconds, or null when the file has no such cell.
export function medianMsAt(
  length: number,
  scorer: "quadgram" | "letterPairs",
  file: PlayfairTimingFile = PLAYFAIR_TIMING,
): number | null {
  const cell = file.lengths[String(length)]?.[scorer];
  return cell === undefined ? null : cell.medianMs;
}
