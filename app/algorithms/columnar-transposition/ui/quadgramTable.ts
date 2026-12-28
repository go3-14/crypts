// The quadgram table for the columnar hand board and the search. It is fetched once per page load, and a failed load
// is forgotten so the next request tries again. Both callers read the same table.
import type { ScoreFn } from "../../../engine/substitution-search";
import { loadQuadgrams } from "../../substitution/quadgrams";
import quadgramMeta from "../../../analysis/data/english-quadgrams.meta.json";

const TABLE_URL = new URL(
  "../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

let tableLoad: Promise<Uint8Array> | null = null;

// The raw table bytes, fetched once. Rejects when the request fails.
export function loadColumnarTable(): Promise<Uint8Array> {
  if (tableLoad === null) {
    tableLoad = fetch(TABLE_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => new Uint8Array(buffer))
      .catch((error: unknown) => {
        tableLoad = null;
        throw error;
      });
  }
  return tableLoad;
}

// The score function a reading is ranked by. Rejects when the table cannot be fetched or does not match its meta.
export function loadColumnarScore(): Promise<ScoreFn> {
  return loadColumnarTable().then((binary) =>
    loadQuadgrams(binary, quadgramMeta),
  );
}

// The table's meta record, for a caller that passes it to a registry job.
export const COLUMNAR_QUADGRAM_META: unknown = quadgramMeta;
