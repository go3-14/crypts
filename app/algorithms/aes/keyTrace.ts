import { expandKey, keySizeForLength } from "../../engine/aes";
import { arrayTrace } from "../../trace/index";
import type { Link, Mark, Step, Trace } from "../../trace/types";
import type { ListingLine } from "./listing";

// The key schedule has its own listing and its own trace (D-05). The ids are the two line kinds.
export const AES_KEY_LISTING_ID = "aes-key";

export const AES_KEY_LISTING: readonly ListingLine[] = [
  { id: "start", code: "w[0] to w[Nk - 1] ← cipher key" },
  {
    id: "word",
    code: "for i = Nk to 4 * (Nr + 1) - 1: w[i] ← w[i - Nk] XOR temp",
  },
];

const WORDS_PANE = "words";

// The key schedule trace. Step key/start holds the cipher key words, and each later step generates one
// word w[i] from w[i - Nk] and w[i - 1]. A word that does not exist yet is null (D-39).
// The key sizes give 44, 52 and 60 words, so 40, 46 and 52 generated steps.
export function buildAesKeyTrace(key: Uint8Array): Trace {
  const size = keySizeForLength(key.length);
  if (size === null) {
    throw new RangeError(
      `AES key must be 16, 24 or 32 bytes, found ${key.length}`,
    );
  }
  const words = expandKey(key);
  const nk = size / 32;
  const total = words.length;

  const steps: Step[] = [];
  const wordsOf = (count: number): (number | null)[] =>
    Array.from(words, (word, index) => (index < count ? word : null));

  steps.push({
    id: "key/start",
    line: { listing: AES_KEY_LISTING_ID, id: "start" },
    ran: ["start"],
    panes: [
      {
        kind: "words",
        id: WORDS_PANE,
        label: "Words",
        role: "key",
        format: "hex",
        cells: wordsOf(nk),
      },
    ],
    marks: [],
    links: Array.from({ length: nk }, (_, cell): Link => ({
      to: { pane: WORDS_PANE, cell },
      from: [],
    })),
    note:
      nk === 4
        ? "Round key 0 is the first four words of the cipher key, copied without change."
        : `The first ${nk} words are the cipher key, copied without change.`,
  });

  for (let index = nk; index < total; index++) {
    const extra =
      index % nk === 0
        ? "RotWord, SubWord and the round constant Rcon are applied to temp first."
        : nk > 6 && index % nk === 4
          ? "SubWord is applied to temp first."
          : "temp is w[i - 1] without change.";
    const marks: Mark[] = [
      { ref: { pane: WORDS_PANE, cell: index }, mark: "write" },
    ];
    steps.push({
      id: `key/w${index}`,
      line: { listing: AES_KEY_LISTING_ID, id: "word" },
      ran: ["word"],
      panes: [
        {
          kind: "words",
          id: WORDS_PANE,
          label: "Words",
          role: "key",
          format: "hex",
          cells: wordsOf(index + 1),
        },
      ],
      marks,
      links: [
        {
          to: { pane: WORDS_PANE, cell: index },
          from: [
            { pane: WORDS_PANE, cell: index - nk },
            { pane: WORDS_PANE, cell: index - 1 },
          ],
        },
      ],
      note: `w${index} is w${index - nk} XOR temp, where temp comes from w${index - 1}. ${extra}`,
    });
  }

  return arrayTrace(steps, [
    { id: "key", title: "Key schedule", start: 0, length: steps.length },
  ]);
}
