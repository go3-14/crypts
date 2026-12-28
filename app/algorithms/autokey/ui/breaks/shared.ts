// Shared pieces of the three Autokey break panels: the band words, the copy more than one panel reads, the
// letters check and the quadgram table loader. The loader fetches the committed table in an effect, never
// during render, and the worker never fetches it: the panel passes the table in with the job.
import { useEffect, useState } from "react";
import type { ReliabilityBand } from "../../../../attacks/reliabilityLookup";
import quadgramMeta from "../../../../analysis/data/english-quadgrams.meta.json";

// The lowest text length with a measured rate. Below it the search still runs (D-20).
export const MIN_MEASURED_LETTERS = 50;

export const BELOW_MEASURED_COPY =
  "Not measured below 50 letters. The search runs anyway.";
export const RELIABILITY_LEAD = "Reliability";
export const NO_RUN_HEADING = "No search run yet.";
export const NO_RUN_BODY = "Press Run to start.";
export const LETTERS_ERROR = "Use 2 to 12 letters, and letters only.";
export const TABLE_LOADING_COPY = "The scoring table is loading.";
export const TABLE_FAILED_COPY =
  "The scoring table could not load, so the search cannot run. Reload the page.";

// The letters of the preview under a result: the first 32 letters of the decryption.
export const PREVIEW_LETTERS = 32;

// The band words of UI-SPEC: Usually works, Marginal and Often fails.
export const BAND_WORDS: Record<ReliabilityBand, string> = {
  "usually-works": "Usually works",
  marginal: "Marginal",
  "often-fails": "Often fails",
  "not-measured": "Not measured",
};

// A word or a primer typed by the learner: letters only, in the given length range.
export function lettersInRange(raw: string, min: number, max: number): boolean {
  return /^[A-Za-z]+$/.test(raw) && raw.length >= min && raw.length <= max;
}

export interface QuadgramTable {
  readonly binary: Uint8Array;
  readonly meta: unknown;
}

export interface QuadgramTableState {
  readonly table: QuadgramTable | null;
  readonly failed: boolean;
}

// The committed quadgram table, loaded once for the panel. Its own URL is resolved from this module, so
// Vite emits it as a built asset and the same path works under the site base.
export function useQuadgramTable(): QuadgramTableState {
  const [state, setState] = useState<QuadgramTableState>({
    table: null,
    failed: false,
  });
  useEffect(() => {
    let active = true;
    const url = new URL(
      "../../../../analysis/data/english-quadgrams.q8",
      import.meta.url,
    ).href;
    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (active) {
          setState({
            table: { binary: new Uint8Array(buffer), meta: quadgramMeta },
            failed: false,
          });
        }
      })
      .catch(() => {
        if (active) setState({ table: null, failed: true });
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}
