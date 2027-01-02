// The byte chart of a long keystream. It looks flat, and the text says what that does not show (D-21). The sample is
// made in slices inside an effect, so the page stays responsive and still pre-renders in Node.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { chachaKeystream } from "../../../engine/chacha20";
import {
  CHI_SQUARED_DF,
  chiSquared,
  countBytes,
} from "../../../analysis/byteCounts";
import {
  ByteHistogram,
  FLAT_SCALE_MAX,
  FLAT_TICKS,
  flatSummary,
} from "../../../ui/analysis/ByteHistogram";
import { useNarrow } from "../../../ui/useNarrow";

const BLOCKS = 1024;
const SLICE_BLOCKS = 128;
const BYTES = BLOCKS * 64;

export interface KeystreamBytesProps {
  keyBytes: Uint8Array;
  nonce: Uint8Array;
}

export function KeystreamBytes({ keyBytes, nonce }: KeystreamBytesProps) {
  const narrow = useNarrow();
  // The input is parsed again on every edit, so the sample follows the bytes and not the arrays.
  const source = `${keyBytes.join()}|${nonce.join()}`;
  const [sample, setSample] = useState<{
    source: string;
    counts: readonly number[];
  } | null>(null);

  useEffect(() => {
    const [key = [], iv = []] = source
      .split("|")
      .map((part) => part.split(",").map(Number));
    const counts = countBytes(new Uint8Array());
    let next = 0;
    let timer = window.setTimeout(function slice() {
      const bytes = chachaKeystream(
        Uint8Array.from(key),
        next,
        Uint8Array.from(iv),
        SLICE_BLOCKS * 64,
      );
      countBytes(bytes, counts);
      next += SLICE_BLOCKS;
      if (next < BLOCKS) timer = window.setTimeout(slice, 0);
      else setSample({ source, counts });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [source]);

  const counts = sample?.source === source ? sample.counts : null;
  return (
    <div className="chacha-bytes">
      {counts === null ? (
        <p className="label-muted chacha-text">Making the keystream</p>
      ) : (
        <>
          <div className="chacha-bytes__chart">
            <ByteHistogram
              title="Keystream bytes, 1,024 blocks"
              counts={counts}
              bytes={BYTES}
              scaleMax={FLAT_SCALE_MAX}
              ticks={FLAT_TICKS}
              fillVar="var(--key-graphic)"
              narrow={narrow}
              reference
              summary={flatSummary("Keystream bytes", counts)}
            />
          </div>
          <p className="chacha-text">
            {`This is the keystream of your key and nonce for counters 0 to ${(BLOCKS - 1).toLocaleString("en")}. Chi-squared against a flat spread is ${chiSquared(counts).toFixed(1)}, and random bytes average ${CHI_SQUARED_DF}.`}
          </p>
        </>
      )}
      <p className="chacha-text" data-testid="flat-note">
        The output of an LFSR looks just as flat, and a short stretch of it is
        enough to predict the rest. Flat output is expected from a good cipher,
        but it proves nothing.
      </p>
      <p className="chacha-text">
        <Link to="/ciphers/lfsr">LFSR page (planned)</Link>
      </p>
    </div>
  );
}
