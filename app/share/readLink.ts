import { decodeShare, type SharePayloadV1 } from "./codec";
import { readFragmentParams, type ShareParam } from "./useFragmentState";

// What a page does with the s1 parameter it was opened with (UI spec, Bad or old
// link opened). A link that cannot be decoded keeps the example and shows a banner,
// and an unknown version has its own banner. Nothing else is reported to the learner.
export type LinkRead =
  | { kind: "none" }
  | { kind: "bad"; reason: "cannot-read" | "unknown-version" }
  | { kind: "payload"; payload: SharePayloadV1; fragment: string };

// The section named by a plain fragment, such as "#how-it-works" (a key with no value). Only the
// section ids the page has are returned, so the fragment cannot name anything else to scroll to.
export function sectionInHash(
  hash: string,
  sectionIds: readonly string[],
): string | null {
  for (const [key, value] of readFragmentParams(hash)) {
    if (value === "" && sectionIds.includes(key)) return key;
  }
  return null;
}

export function readLink(param: ShareParam): LinkRead {
  if (param.invalid) {
    return { kind: "bad", reason: "cannot-read" };
  }
  if (param.value === null) {
    return { kind: "none" };
  }
  const decoded = decodeShare(param.value);
  if (decoded.ok) {
    return { kind: "payload", payload: decoded.payload, fragment: param.value };
  }
  return {
    kind: "bad",
    reason:
      decoded.reason === "unknown-version" ? "unknown-version" : "cannot-read",
  };
}
