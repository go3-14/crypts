// Two messages under one key, with the nonce reused or not (D-19). The reused-pad tool works in the first case and
// finds nothing in the second.
import { useCallback, useId, useMemo, useState } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  CHACHA_KEY_BYTES,
  CHACHA_NONCE_BYTES,
  chacha20Xor,
  chachaKeystream,
} from "../../../engine/chacha20";
import type { TapePane } from "../../../trace/types";
import type { RandomBytes } from "../../../ui/input/byteFields";
import { PairBench } from "../../../ui/reused-pad/PairBench";
import type { HiddenPair } from "../../../attacks/reusedPad";
import { TapeWindow } from "../../../ui/views/TapeWindow";
import { CHACHA_PAIRS, demoBytes } from "../examples";

// The secret of a pair: the key, then two different nonces.
const SECRET_BYTES = CHACHA_KEY_BYTES + 2 * CHACHA_NONCE_BYTES;
const builtInSecret = (index: number) => demoBytes(100 + index, SECRET_BYTES);
const SHOWN_BYTES = 8;

function partsOf(secret: Uint8Array, reuse: boolean) {
  const key = secret.slice(0, CHACHA_KEY_BYTES);
  const nonceAt = (index: number) => {
    const from = CHACHA_KEY_BYTES + index * CHACHA_NONCE_BYTES;
    return secret.slice(from, from + CHACHA_NONCE_BYTES);
  };
  return { key, first: nonceAt(0), second: nonceAt(reuse ? 0 : 1) };
}

const BENCH_TEXT = {
  cribHelp:
    "Start with a common word and the spaces around it. Capital letters and spaces count.",
  firstName: "First message",
  secondName: "Second message",
};
const REUSED_COPY = {
  ...BENCH_TEXT,
  heading: "Two messages, one nonce",
  intro:
    "Two hidden messages were encrypted with the same key and nonce. Slide a guessed word along. Where it is right, the other message can be read.",
};
const FRESH_COPY = {
  ...BENCH_TEXT,
  heading: "Two messages, two nonces",
  intro:
    "The same two messages, now with a new nonce for the second one. Try the same guesses. Even a right guess gives nothing readable.",
};

export function NonceReuse({ random }: { random: RandomBytes }) {
  const headingId = useId();
  const [reuse, setReuse] = useState(true);

  const encrypt = useCallback(
    (pair: HiddenPair, secret: Uint8Array) => {
      const { key, first, second } = partsOf(secret, reuse);
      const encode = (text: string) => new TextEncoder().encode(text);
      return {
        first: chacha20Xor(key, 0, first, encode(pair.first)),
        second: chacha20Xor(key, 0, second, encode(pair.second)),
      };
    },
    [reuse],
  );
  // A fixed example. The pairs below have keys of their own, so these bytes give nothing away.
  const panes = useMemo(() => {
    const { key, first, second } = partsOf(demoBytes(99, SECRET_BYTES), reuse);
    const tape = (id: string, label: string, nonce: Uint8Array): TapePane => ({
      kind: "tape",
      id,
      label,
      role: "key",
      format: "hex",
      cells: [...chachaKeystream(key, 0, nonce, SHOWN_BYTES)],
    });
    return [
      tape("first", "Message 1", first),
      tape("second", "Message 2", second),
    ];
  }, [reuse]);

  return (
    <div className="chacha-nonces">
      <section className="chacha-nonces__compare" aria-labelledby={headingId}>
        <h3 id={headingId} className="heading">
          One nonce or two
        </h3>
        <p className="chacha-text">
          The keystream depends only on the key, the nonce and the counter. Here
          are the first {SHOWN_BYTES} keystream bytes for two messages under one
          example key.
        </p>
        <ToggleGroup
          aria-label="Nonce for the second message"
          className="control-group chacha-nonces__choice"
          value={[reuse ? "same" : "new"]}
          onValueChange={(values) => {
            if (values[0] !== undefined) setReuse(values[0] === "same");
          }}
        >
          <Toggle value="same" className="control-group__item">
            Reuse the nonce
          </Toggle>
          <Toggle value="new" className="control-group__item">
            Use a new nonce
          </Toggle>
        </ToggleGroup>
        <TapeWindow panes={panes} currentCell={null} />
        <p className="chacha-text" role="status">
          {reuse
            ? "The keystreams are the same, so they cancel when the two ciphertexts are combined. This is the one-time pad's mistake again. It breaks these two messages, not ChaCha20 or its key."
            : "The keystreams have nothing in common, so nothing cancels."}
        </p>
      </section>
      <PairBench
        pairs={CHACHA_PAIRS}
        copy={reuse ? REUSED_COPY : FRESH_COPY}
        ownLabel="Encrypt both"
        builtInSecret={builtInSecret}
        randomSecret={() => random(SECRET_BYTES)}
        encrypt={encrypt}
        solvable={reuse}
      />
    </div>
  );
}
