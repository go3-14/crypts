// The quadgram score the rail fence ranking uses on the main thread. The table is the page's own
// (app/analysis/data/english-quadgrams.q8 with its meta record), loaded by the same loader the substitution
// worker uses. It is fetched once, on the first press of the ranking button, never during render. A failed
// load is forgotten, so the next press tries again.
import quadgramMeta from "../../../analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../substitution/quadgrams";
import type { ScoreFn } from "../../../engine/substitution-search";

const quadgramUrl = new URL(
  "../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

let table: Promise<ScoreFn> | null = null;

export function loadRailScore(): Promise<ScoreFn> {
  if (table === null) {
    table = fetch(quadgramUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => loadQuadgrams(new Uint8Array(buffer), quadgramMeta))
      .catch((error: unknown) => {
        table = null;
        throw error;
      });
  }
  return table;
}
