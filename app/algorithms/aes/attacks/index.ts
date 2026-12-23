// Registry of the AES attacks. The worker reads this export through import.meta.glob, the same way
// as the Vigenere attacks. The factory below is the only code that reads keyHex: it turns the key into
// round keys and gives the attack an oracle, so the attack itself never sees key bytes.
import type { AttackRegistry } from "../../../attacks/types";
import { cutEncrypt, roundKeys128 } from "./cut";
import { squareAttack } from "./square";

const KEY_HEX = /^[0-9a-fA-F]{32}$/;

interface SquareFactoryParams {
  keyHex: string;
  seed: number;
}

function parseSquareParams(params: unknown): SquareFactoryParams {
  if (typeof params !== "object" || params === null) {
    throw new TypeError("square attack parameters must be an object");
  }
  const { keyHex, seed } = params as Record<string, unknown>;
  if (typeof keyHex !== "string" || !KEY_HEX.test(keyHex)) {
    throw new RangeError(
      "square attack needs keyHex, a 32-character hex string for a 16-byte key",
    );
  }
  if (typeof seed !== "number" || !Number.isInteger(seed)) {
    throw new RangeError("square attack needs seed, an integer");
  }
  return { keyHex, seed };
}

function bytesOf(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

export const attacks: AttackRegistry = {
  "aes-square-4": (params) => {
    const { keyHex, seed } = parseSquareParams(params);
    const roundKeys = roundKeys128(bytesOf(keyHex));
    return squareAttack({
      oracle: (block) => cutEncrypt(roundKeys, block),
      seed,
    });
  },
};
