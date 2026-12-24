import * as v from "valibot";

// The "Open in the lab" hand-off passes the text in router navigation state, never in
// the address (decision D, Choice C50). Router state is untrusted input, because another
// script can write to the navigation state, so it is checked here before any use. The length
// is not refused here: the lab keeps a longer text whole in its box and analyses the first
// 4,000 characters, and says so (UI-SPEC C46).
const LabHandoffSchema = v.object({
  text: v.string(),
});

// The name of the page the text came from, shown in the lab label (UI-SPEC C47). It is optional
// and never refuses the hand-off: a missing or over-long name is dropped.
const PAGE_NAME_LIMIT = 60;

export type LabHandoffResult =
  { ok: true; text: string; page?: string } | { ok: false };

// Returns the text when the value is an object with a string text. Anything else is refused.
// An empty text is valid input. The function never throws.
export function parseLabHandoff(value: unknown): LabHandoffResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false };
  }
  const checked = v.safeParse(LabHandoffSchema, value);
  if (!checked.success) return { ok: false };
  const rawPage: unknown = (value as { page?: unknown }).page;
  if (
    typeof rawPage === "string" &&
    rawPage.length > 0 &&
    rawPage.length <= PAGE_NAME_LIMIT
  ) {
    return { ok: true, text: checked.output.text, page: rawPage };
  }
  return { ok: true, text: checked.output.text };
}
