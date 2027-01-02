// What it leaks (BLCK-05, D-13). Two histograms from a real sample of AES output, drawn as SVG with
// d3-scale maths. React owns every DOM node; D3 only maps values to positions. The sample is
// computed in an effect, never during render, so the page still pre-renders in Node.
import { useEffect, useState } from "react";
import { CHI_SQUARED_DF, chiSquared } from "../../../analysis/byteCounts";
import {
  ByteHistogram,
  FLAT_SCALE_MAX,
  FLAT_TICKS,
  flatSummary,
} from "../../../ui/analysis/ByteHistogram";
import {
  advanceLeakSample,
  finishLeakSample,
  startLeakSample,
  type LeakSample,
} from "../analysis/leak";

const SAMPLE_BLOCKS = 4096;
// One timer task encrypts at most this many blocks, so no task holds the main thread for the whole
// sample. 4096 blocks make 16 tasks.
const SAMPLE_SLICE_BLOCKS = 256;
const NARROW_QUERY = "(max-width: 640px)";

const INPUT_SCALE_MAX = 100;
const INPUT_TICKS = [0, 25, 50, 75, 100];

// The prop is named keyBytes, not key: React reserves the key prop and never passes it to a component.
export type WhatItLeaksProps = {
  // The page key, as bytes. Used only to encrypt the local counter sample. Never sent or stored.
  keyBytes: Uint8Array;
  // The key size in bits (128, 192 or 256). Recorded on the section for the page and tests.
  keySize: 128 | 192 | 256;
};

type ComputedSample = {
  keyBytes: Uint8Array;
  keySize: number;
  sample: LeakSample;
};

export function WhatItLeaks({ keyBytes, keySize }: WhatItLeaksProps) {
  const [computed, setComputed] = useState<ComputedSample | null>(null);
  const [narrow, setNarrow] = useState(false);

  // A stored sample counts only for the key it was made from. A new key is pending until its own
  // sample arrives, so no state has to be reset inside the effect.
  const sample =
    computed !== null &&
    computed.keyBytes === keyBytes &&
    computed.keySize === keySize
      ? computed.sample
      : null;

  // The sample is built in slices, one per timer task, so the pending line paints first and the page
  // stays responsive. The result is stored only after the last slice, so no partial sample is shown.
  // A key change or unmount cancels the pending slice, and its partial result is dropped.
  useEffect(() => {
    const accumulator = startLeakSample(keyBytes, SAMPLE_BLOCKS);
    let timer: number | undefined;
    const runSlice = () => {
      timer = undefined;
      const done = advanceLeakSample(accumulator, SAMPLE_SLICE_BLOCKS);
      if (done) {
        setComputed({
          keyBytes,
          keySize,
          sample: finishLeakSample(accumulator),
        });
      } else {
        timer = window.setTimeout(runSlice, 0);
      }
    };
    timer = window.setTimeout(runSlice, 0);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [keyBytes, keySize]);

  // The phone layout uses the shorter charts and one column. Read in an effect, never in render.
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <section
      className="aes-leak"
      aria-labelledby="aes-leak-heading"
      data-key-size={keySize}
      style={{ display: "grid", gap: 24, minWidth: 0 }}
    >
      <h2 id="aes-leak-heading" className="heading" style={{ margin: 0 }}>
        What it leaks
      </h2>
      <p style={{ margin: 0 }}>
        No statistic here is expected to reveal anything about AES. This is not
        a proof of security. Real leaks come from misuse and from
        implementations.
      </p>

      {sample === null ? (
        <output className="label-muted" style={{ margin: 0, display: "block" }}>
          Computing the sample
        </output>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: narrow
                ? "minmax(0, 1fr)"
                : "repeat(2, minmax(0, 1fr))",
              gap: 24,
              minWidth: 0,
            }}
          >
            <ByteHistogram
              title="Output bytes, 4,096 blocks"
              counts={sample.outputCounts}
              bytes={sample.bytes}
              scaleMax={FLAT_SCALE_MAX}
              ticks={FLAT_TICKS}
              fillVar="var(--cipher-graphic)"
              narrow={narrow}
              reference
              summary={flatSummary("Output bytes", sample.outputCounts)}
            />
            <ByteHistogram
              title="Input bytes, the counter"
              counts={sample.inputCounts}
              bytes={sample.bytes}
              scaleMax={INPUT_SCALE_MAX}
              ticks={INPUT_TICKS}
              fillVar="var(--plain-graphic)"
              narrow={narrow}
              reference={false}
              summary={inputSummary(sample.inputCounts)}
            />
          </div>

          <p style={{ margin: 0 }}>
            {`Output bytes: chi-squared against uniform is ${chiSquared(sample.outputCounts).toFixed(1)} with ${CHI_SQUARED_DF} degrees of freedom. For uniform random bytes the average is ${CHI_SQUARED_DF}. A value near ${CHI_SQUARED_DF} means no flatness problem was found. It does not show that the cipher is secure.`}
          </p>
          <p style={{ margin: 0 }}>
            The counter histogram is peaked at 0, because most counter bytes are
            zero. That contrast is the point: the cipher output is flat, the
            input is not.
          </p>
          <p style={{ margin: 0 }}>
            A flat histogram does not prove security. Block modes leak more than
            the block cipher does, and the page for ECB mode is planned. Leaks
            in use come from misuse, such as reusing a key, and from
            implementations, such as timing and cache effects. Those are covered
            under How it breaks.
          </p>
        </>
      )}
    </section>
  );
}

// The input summary names the most common value from the computed histogram. Ties go to the lower
// value, so the sentence is true for any sample.
function inputSummary(counts: readonly number[]): string {
  let maxIndex = 0;
  counts.forEach((count, index) => {
    if (count > (counts[maxIndex] ?? 0)) maxIndex = index;
  });
  return `Input bytes: ${maxIndex} is the most common value.`;
}
