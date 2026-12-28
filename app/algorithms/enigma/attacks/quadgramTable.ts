// The English quadgram table the staged search scores stage 2 with. The page fetches the committed binary once,
// on the first press of Run, and passes the bytes and their meta record to the job, because a worker cannot
// fetch them synchronously. A failed load is forgotten, so the next press tries again.
import quadgramMeta from "../../../analysis/data/english-quadgrams.meta.json";

export const ENIGMA_QUADGRAM_META: unknown = quadgramMeta;

const quadgramUrl = new URL(
  "../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

let table: Promise<Uint8Array> | null = null;

export function loadEnigmaQuadgramBinary(): Promise<Uint8Array> {
  if (table === null) {
    table = fetch(quadgramUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => new Uint8Array(buffer))
      .catch((error: unknown) => {
        table = null;
        throw error;
      });
  }
  return table;
}
