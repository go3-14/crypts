import * as v from "valibot";

// The "Open in the lab" hand-off passes the text in router navigation state, never in
// the address (decision D, Choice C50). Router state is untrusted input, because another
// script can write to the navigation state, so it is checked here before any use.
export const LAB_HANDOFF_TEXT_LIMIT = 4000;

const LabHandoffSchema = v.object({
  text: v.pipe(v.string(), v.maxLength(LAB_HANDOFF_TEXT_LIMIT)),
});

export type LabHandoffResult = { ok: true; text: string } | { ok: false };

// Returns the text when the value is an object with a string text no longer than the
// limit. Anything else is refused. An empty text is valid input. The function never throws.
export function parseLabHandoff(value: unknown): LabHandoffResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false };
  }
  const checked = v.safeParse(LabHandoffSchema, value);
  if (!checked.success) return { ok: false };
  return { ok: true, text: checked.output.text };
}
