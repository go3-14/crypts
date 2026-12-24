// Copy for the Copy link control and the bad link banners. The strings are the
// Copywriting Contract rows of 02-UI-SPEC.md, and they are not paraphrased. {n} is the
// link length in characters and {limit} is a length limit, formatted with thousands
// separators.

export const COPY_LINK_COPY = {
  button: "Copy link",
  buttonTooLong: "Too long to share",
  warning: "Anyone with this link can see the input and key.",
  // For a cipher with no key, such as Atbash.
  warningNoKey: "Anyone with this link can see the input.",
  lengthLine: "Link length: {n} characters. The limit is {limit}.",
  tooLongNote:
    "This input would make a link of {n} characters. The limit is {limit}. Shorten the text or the key. No link was created.",
  copied: "Link copied.",
  refused: "Could not copy automatically. Select the link below and copy it.",
  // Shown in place of the length line while the input is not valid, so the disabled
  // button always has a reason beside it. Not in the Copywriting Contract: the UI spec
  // names no copy for an invalid input, and this is the wording the plan asks for.
  blocked: "Fix the key or the text first, then copy the link.",
  overShareLimit:
    "Shorten the text to {limit} characters or fewer, then copy the link.",
  fieldLabel: "Share link",
} as const;

export const LINK_BANNER_COPY = {
  cannotRead:
    "This link could not be read, so the page shows the example instead. Check that the whole link was copied.",
  unknownVersion:
    "This link was made by a version of this page that cannot read it. The page shows the example instead.",
  stepNotFound:
    "This link points to a step this version does not have. The page opens at the start of its operation.",
  wrongCipher:
    "This link is for the {page} page, so this page shows its example instead.",
  openOn: "Open it on the {page} page",
} as const;

export function formatCount(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function fillCopy(
  template: string,
  values: { n?: number; limit?: number; page?: string },
): string {
  return template
    .replace("{n}", values.n === undefined ? "" : formatCount(values.n))
    .replace(
      "{limit}",
      values.limit === undefined ? "" : formatCount(values.limit),
    )
    .replace("{page}", values.page ?? "");
}
