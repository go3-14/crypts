// Pseudocode for the one-time pad. Both modes share the line ids, because the pad undoes itself.
import type { OtpMode } from "./inputState";

export const OTP_LISTING_ID = "one-time-pad";

export const OTP_LISTING_LINES = [
  { id: "check", code: "require length(pad) ≥ length(M)" },
  { id: "loop", code: "for i from 1 to length(M):" },
  { id: "xor", code: "  C[i] ← M[i] ⊕ pad[i]" },
  { id: "discard", code: "destroy the pad" },
] as const;

const DECRYPT_LINES = [
  { id: "check", code: "require length(pad) ≥ length(C)" },
  { id: "loop", code: "for i from 1 to length(C):" },
  { id: "xor", code: "  M[i] ← C[i] ⊕ pad[i]" },
  { id: "discard", code: "destroy the pad" },
] as const;

export function otpLines(
  mode: OtpMode,
): readonly { id: string; code: string }[] {
  return mode === "encrypt" ? OTP_LISTING_LINES : DECRYPT_LINES;
}
