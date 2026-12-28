// The quadgram table the Playfair quadgram search needs, read on the main thread once per page. The bytes are
// the page's own committed table (app/analysis/data/english-quadgrams.q8 with its meta record), and they are
// handed to the attack worker in the run's parameters. The fetch runs in an effect or an event, never during
// render. A failed load is forgotten, so the next request tries again.
import quadgramMeta from "../../../analysis/data/english-quadgrams.meta.json";

const quadgramUrl = new URL(
  "../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

export interface PlayfairTableBytes {
  readonly binary: Uint8Array;
  readonly meta: unknown;
}

let table: Promise<PlayfairTableBytes> | null = null;

export function loadPlayfairTable(): Promise<PlayfairTableBytes> {
  if (table === null) {
    table = fetch(quadgramUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => ({
        binary: new Uint8Array(buffer),
        meta: quadgramMeta,
      }))
      .catch((error: unknown) => {
        table = null;
        throw error;
      });
  }
  return table;
}
