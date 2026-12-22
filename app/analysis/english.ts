// Reference values for English text. Pure data, no DOM.

// Standard English letter frequencies in percent, in letter order A to Z.
// Source: the Lewand table of English letter frequencies (as used in the
// Vigenere attack method recorded in 01-RESEARCH.md). The values sum to about 100.
export const ENGLISH_FREQUENCY_PERCENT: readonly number[] = [
  8.167, 1.492, 2.782, 4.253, 12.702, 2.228, 2.015, 6.094, 6.966, 0.153, 0.772,
  4.025, 2.406, 6.749, 7.507, 1.929, 0.095, 5.987, 6.327, 9.056, 2.758, 0.978,
  2.36, 0.15, 1.974, 0.074,
];

// Index of coincidence of English text (reference line in the leak section).
export const ENGLISH_IOC = 0.0667;

// Index of coincidence of uniformly random letters, 1 / 26 (reference line in the leak section).
export const RANDOM_IOC = 0.0385;
