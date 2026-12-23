import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  decryptStates,
  encryptStates,
  type AesKeySize,
} from "../../../app/engine/aes";

// node:crypto is the oracle here. It is used by tests only; the engine itself imports nothing.
const RANDOM_CASES_PER_KEY_SIZE = 200;

const KEY_SIZES: ReadonlyArray<{
  keySize: AesKeySize;
  algorithm: string;
  keyBytes: number;
}> = [
  { keySize: 128, algorithm: "aes-128-ecb", keyBytes: 16 },
  { keySize: 192, algorithm: "aes-192-ecb", keyBytes: 24 },
  { keySize: 256, algorithm: "aes-256-ecb", keyBytes: 32 },
];

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// One block with no padding, as node:crypto's single-block ECB output.
function nodeEncrypt(
  algorithm: string,
  key: Uint8Array,
  block: Uint8Array,
): Uint8Array {
  const cipher = createCipheriv(algorithm, key, null);
  cipher.setAutoPadding(false);
  return Uint8Array.from(Buffer.concat([cipher.update(block), cipher.final()]));
}

function nodeDecrypt(
  algorithm: string,
  key: Uint8Array,
  block: Uint8Array,
): Uint8Array {
  const decipher = createDecipheriv(algorithm, key, null);
  decipher.setAutoPadding(false);
  return Uint8Array.from(
    Buffer.concat([decipher.update(block), decipher.final()]),
  );
}

describe.each(KEY_SIZES)(
  "AES-$keySize agrees with node:crypto on random blocks",
  ({ keySize, algorithm, keyBytes }) => {
    it("matches encryptStates and decryptStates for every random key and block", () => {
      const ours = { encrypt: [] as string[], decrypt: [] as string[] };
      const oracle = { encrypt: [] as string[], decrypt: [] as string[] };

      for (let i = 0; i < RANDOM_CASES_PER_KEY_SIZE; i++) {
        const key = Uint8Array.from(randomBytes(keyBytes));
        const block = Uint8Array.from(randomBytes(16));

        ours.encrypt.push(toHex(encryptStates(key, block).output));
        oracle.encrypt.push(toHex(nodeEncrypt(algorithm, key, block)));

        ours.decrypt.push(toHex(decryptStates(key, block).output));
        oracle.decrypt.push(toHex(nodeDecrypt(algorithm, key, block)));
      }

      // One assertion per key size, so a failure names the key size in the diff.
      expect({ keySize, ...ours }).toEqual({ keySize, ...oracle });
    });
  },
);
