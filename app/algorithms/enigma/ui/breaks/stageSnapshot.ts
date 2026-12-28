// Stage text the panel reads from the attack state. Pure, so the stage can be tested without a worker.
import type { StageSnapshot } from "./stagedView";

// The stage a progress snapshot belongs to, or null when there is no snapshot yet.
export function stageOf(snapshot: unknown): StageSnapshot | null {
  if (snapshot === null || typeof snapshot !== "object") return null;
  const stage = (snapshot as { stage?: unknown }).stage;
  if (stage !== 1 && stage !== 2) return null;
  return snapshot as StageSnapshot;
}
