// The rail fence live break panel. It holds the count the learner types, so the hand reading and the pick
// result share it, and it carries the demo anchor the attack map links to. The page (plan 04-43) writes the
// heading and the intro sentence above it.
import { useState } from "react";
import { lettersOf } from "../../../../engine/vigenere";
import { HandRail } from "./HandRail";
import { RailRanking } from "./RailRanking";
import "./RailBreaks.css";

export const DEMO_ANCHOR = "demo-brute-force-rails";

type Props = {
  // The ciphertext the break works on.
  ciphertext: string;
  // The practice count. Shown only in the pick result, after the ranking.
  practiceRails: number;
};

export function RailBreaks({ ciphertext, practiceRails }: Props) {
  const [handRails, setHandRails] = useState<number | null>(2);
  const letters = lettersOf(ciphertext).length;

  return (
    <div id={DEMO_ANCHOR} className="rail-breaks">
      <HandRail
        ciphertext={ciphertext}
        rails={handRails}
        onRailsChange={setHandRails}
      />
      <RailRanking
        ciphertext={ciphertext}
        letters={letters}
        handRails={handRails}
        practiceRails={practiceRails}
      />
    </div>
  );
}
