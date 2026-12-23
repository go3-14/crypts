// Example inputs for the AES page. Every example records its source, so a learner can check
// each value against the standard. The values are hex strings, one byte per two digits.

import type { AesKeySize } from "../../engine/aes";

export interface AesExample {
  id: string;
  label: string;
  plaintextHex: string;
  keyHex: string;
  ciphertextHex: string;
  keySize: AesKeySize;
  source: {
    title: string;
    note: string;
  };
}

// FIPS 197, Appendix B: the cipher example worked round by round in the standard.
export const AES_DEFAULT_EXAMPLE: AesExample = {
  id: "appendix-b",
  label: "FIPS 197, Appendix B, AES-128 (default)",
  plaintextHex: "3243f6a8885a308d313198a2e0370734",
  keyHex: "2b7e151628aed2a6abf7158809cf4f3c",
  ciphertextHex: "3925841d02dc09fbdc118597196a0b32",
  keySize: 128,
  source: {
    title: "FIPS 197, Appendix B",
    note: "Source: FIPS 197, Appendix B. Matches the published result.",
  },
};
