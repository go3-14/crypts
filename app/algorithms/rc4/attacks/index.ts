// Registry of the RC4 attacks. The worker reads this export through import.meta.glob.
import type { AttackRegistry } from "../../../attacks/types";
import { secondByteRun, type SecondByteParams } from "./secondByte";

export const SECOND_BYTE_ATTACK = "rc4/second-byte";

export const attacks: AttackRegistry = {
  [SECOND_BYTE_ATTACK]: (params) =>
    secondByteRun(params as SecondByteParams, (length) =>
      crypto.getRandomValues(new Uint8Array(length)),
    ),
};
