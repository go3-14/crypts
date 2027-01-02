// What goes wrong when a pad is used twice: the picture demo first, then two messages to recover by hand.
import { PAD_BYTE_LIMIT } from "../../../engine/limits";
import type { RandomBytes } from "../../../ui/input/byteFields";
import { PairBench } from "../../../ui/reused-pad/PairBench";
import { PictureDemo } from "../../../ui/reused-pad/PictureDemo";
import type { HiddenPair } from "../../../attacks/reusedPad";
import { demoPad, encryptText, HIDDEN_PAIRS } from "../examples";

const PICTURE_COPY = {
  heading: "Two pictures, one pad",
  intro:
    "Two pictures were encrypted with the same pad. Each one looks like noise. Combine them to see what is left when the pad cancels out.",
  explanation:
    "The pad has cancelled out. What is left is one picture XORed with the other, and both shapes can be seen.",
};
const BENCH_COPY = {
  heading: "Two messages, one pad",
  intro:
    "Two hidden messages were encrypted with the same pad. Guess a word that may be in one of them, called a crib, and slide it along. Where it is right, the other message can be read.",
  cribHelp:
    "Start with a common word and the spaces around it. Capital letters and spaces count.",
  firstName: "First message",
  secondName: "Second message",
};

const builtInPad = (index: number) => demoPad(index + 1, PAD_BYTE_LIMIT);
const encryptPair = (pair: HiddenPair, pad: Uint8Array) => ({
  first: encryptText(pair.first, pad),
  second: encryptText(pair.second, pad),
});

export function ReusedPadDemos({ random }: { random: RandomBytes }) {
  return (
    <div className="otp-reuse">
      <PictureDemo copy={PICTURE_COPY} />
      <PairBench
        pairs={HIDDEN_PAIRS}
        copy={BENCH_COPY}
        ownLabel="Encrypt both with one pad"
        builtInSecret={builtInPad}
        randomSecret={random}
        encrypt={encryptPair}
      />
    </div>
  );
}
