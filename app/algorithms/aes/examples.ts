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

// The block of FIPS 197 Appendix C. It is the same for every key size.
export const APPENDIX_C_PLAINTEXT_HEX = "00112233445566778899aabbccddeeff";

// FIPS 197, Appendix B: the cipher example worked round by round in the standard.
export const AES_DEFAULT_EXAMPLE: AesExample = {
  id: "appendix-b",
  label: "FIPS 197 Appendix B, AES-128 (default)",
  plaintextHex: "3243f6a8885a308d313198a2e0370734",
  keyHex: "2b7e151628aed2a6abf7158809cf4f3c",
  ciphertextHex: "3925841d02dc09fbdc118597196a0b32",
  keySize: 128,
  source: {
    title: "FIPS 197, Appendix B",
    note: "Source: FIPS 197, Appendix B. Matches the published result.",
  },
};

// FIPS 197 (2001), Appendix C.1, AES-128. Checked against the standard and by the vector
// test "C.1 (AES-128)" in tests/engine/aes/vectors.test.ts.
const APPENDIX_C1: AesExample = {
  id: "appendix-c1",
  label: "FIPS 197 (2001) Appendix C.1, AES-128",
  plaintextHex: APPENDIX_C_PLAINTEXT_HEX,
  keyHex: "000102030405060708090a0b0c0d0e0f",
  ciphertextHex: "69c4e0d86a7b0430d8cdb78070b4c55a",
  keySize: 128,
  source: {
    title: "FIPS 197, Appendix C.1, AES-128",
    note: "Source: FIPS 197 (2001), Appendix C.1. Matches the published result.",
  },
};

// FIPS 197 (2001), Appendix C.2, AES-192. Checked against the standard (NIST PDF) and by the
// vector test "C.2 (AES-192, 12 rounds)" in tests/engine/aes/vectors.test.ts.
const APPENDIX_C2: AesExample = {
  id: "appendix-c2",
  label: "FIPS 197 (2001) Appendix C.2, AES-192",
  plaintextHex: APPENDIX_C_PLAINTEXT_HEX,
  keyHex: "000102030405060708090a0b0c0d0e0f1011121314151617",
  ciphertextHex: "dda97ca4864cdfe06eaf70a0ec0d7191",
  keySize: 192,
  source: {
    title: "FIPS 197, Appendix C.2, AES-192",
    note: "Source: FIPS 197 (2001), Appendix C.2. Matches the published result.",
  },
};

// FIPS 197 (2001), Appendix C.3, AES-256. Checked against the standard (NIST PDF) and by the
// vector test "C.3 (AES-256, 14 rounds)" in tests/engine/aes/vectors.test.ts.
const APPENDIX_C3: AesExample = {
  id: "appendix-c3",
  label: "FIPS 197 (2001) Appendix C.3, AES-256",
  plaintextHex: APPENDIX_C_PLAINTEXT_HEX,
  keyHex: "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
  ciphertextHex: "8ea2b7ca516745bfeafc49904b496089",
  keySize: 256,
  source: {
    title: "FIPS 197, Appendix C.3, AES-256",
    note: "Source: FIPS 197 (2001), Appendix C.3. Matches the published result.",
  },
};

// The Example list, in the order of the Copywriting Contract. Appendix B is the default.
export const AES_EXAMPLES: readonly AesExample[] = [
  AES_DEFAULT_EXAMPLE,
  APPENDIX_C1,
  APPENDIX_C2,
  APPENDIX_C3,
];
