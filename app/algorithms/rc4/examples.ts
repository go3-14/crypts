// The example data of the RC4 page. The messages were written for this site.

// The key length of New random key, and of the keys in the attacks.
export const RC4_KEY_BYTES = 16;

// The first key of RFC 6229, so a learner can compare the 256-value keystream with the document.
export const RC4_EXAMPLE = {
  message: "Meet at nine",
  keyHex: "01 02 03 04 05",
};

// Messages for the broadcast attack. Each has a different second letter.
export const RC4_HIDDEN: readonly string[] = [
  "The bridge closes at dusk.",
  "Send the parcel by train.",
  "Every lamp is off tonight.",
  "Our boat leaves on Monday.",
  "Pack a coat and a torch.",
];
