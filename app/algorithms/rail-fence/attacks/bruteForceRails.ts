// Brute force over rail counts: decrypt with every count from RAIL_MIN to RAIL_MAX, score each decrypt with
// the quadgram table, and rank the counts. The rail fence moves letters, so every candidate has the same
// letter counts as the ciphertext. The ranking runs on the main thread and has no registry key: nine
// decrypts are cheap, so no worker is needed.
import { RAIL_MAX, RAIL_MIN, railDecrypt } from "../../../engine/railfence";
import type { ScoreFn } from "../../../engine/substitution-search";

export interface RailCandidate {
  rails: number;
  score: number;
  decrypt: string;
}

// The letters of a decrypt as indices 0 to 25, the form the quadgram score reads.
function indicesOf(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    out[i] = text.charCodeAt(i) - 65;
  }
  return out;
}

// Ranks every rail count from RAIL_MIN to RAIL_MAX, best first. Equal scores keep the smaller count first,
// so the order is the same on every run.
export function rankRails(ciphertext: string, score: ScoreFn): RailCandidate[] {
  const candidates: RailCandidate[] = [];
  for (let rails = RAIL_MIN; rails <= RAIL_MAX; rails++) {
    const decrypt = railDecrypt(ciphertext, rails);
    candidates.push({ rails, score: score(indicesOf(decrypt)), decrypt });
  }
  return candidates.sort((x, y) => y.score - x.score || x.rails - y.rails);
}
