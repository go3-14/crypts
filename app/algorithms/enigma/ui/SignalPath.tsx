// The flat signal path of one key press. The boxes are Letter in, the nine stages of enigmaPressKey, and Letter out,
// in one row on a desktop and one column on a phone. The forward line runs above the boxes and the return line
// below them. The stages and their letters come from the engine's steps, so the picture matches the engine.
import type { CSSProperties } from "react";
import type { EnigmaStage, EnigmaStep } from "../../../engine/enigma";
import "./SignalPath.css";

export const SIGNAL_CAPTION =
  "One line goes in and comes back out. It passes through the same rotors twice, once forward and once back. The rotors turn before each letter, so the wiring changes with each press.";

// The stage name used in the step header and the screen reader list.
export const STAGE_LABEL: Record<EnigmaStage, string> = {
  "plugboard-in": "Plugboard",
  "right-forward": "Right rotor, forward",
  "middle-forward": "Middle rotor, forward",
  "left-forward": "Left rotor, forward",
  reflector: "Reflector B",
  "left-back": "Left rotor, back",
  "middle-back": "Middle rotor, back",
  "right-back": "Right rotor, back",
  "plugboard-out": "Plugboard",
};

// The name printed in a box: the stage label without its direction.
// The two long names carry a soft hyphen, so a narrow box breaks them at the hyphen and never inside a word. The
// screen reader list reads STAGE_LABEL, so the soft hyphen is never spoken.
const BOX_NAME: Partial<Record<EnigmaStage, string>> = {
  "plugboard-in": "Plug\u00ADboard",
  "plugboard-out": "Plug\u00ADboard",
  reflector: "Reflec\u00ADtor B",
};

function boxName(stage: EnigmaStage): string {
  return BOX_NAME[stage] ?? STAGE_LABEL[stage].replace(/, (forward|back)$/, "");
}

// The box role: the plugboard and the rotors hold key, the reflector is intermediate.
function boxKind(stage: EnigmaStage): BoxKind {
  if (stage === "reflector") return "intermediate";
  if (stage === "plugboard-in" || stage === "plugboard-out") return "plug";
  return "key";
}

type BoxKind = "plain" | "cipher" | "key" | "plug" | "intermediate";

interface Box {
  key: string;
  kind: BoxKind;
  name: string;
  letter: string;
  arrow: string;
  active: boolean;
}

const KIND_CLASS: Record<BoxKind, string> = {
  plain: "signal-path__box--plain",
  cipher: "signal-path__box--cipher",
  key: "signal-path__box--key",
  plug: "signal-path__box--key signal-path__box--plug",
  intermediate: "signal-path__box--intermediate",
};

// A direction arrow, shown only on the rotor boxes. Screen readers get the words from the list.
function arrowOf(stage: EnigmaStage): string {
  if (stage.endsWith("-forward")) return "→";
  if (stage.endsWith("-back")) return "←";
  return "";
}

export interface SignalPathProps {
  // The letter pressed, and the letter the machine printed.
  letterIn: string;
  letterOut: string;
  // The nine stages of the press, from enigmaPressKey.
  steps: readonly EnigmaStep[];
  // The index in steps of the stage the picture shows as current.
  activeIndex: number;
  // The letter number in the message, from 1, and the message length.
  position: number;
  total: number;
}

// The screen reader list, one item for each box, in the order the letter travels.
export function signalPathItems(
  letterIn: string,
  letterOut: string,
  steps: readonly EnigmaStep[],
): string[] {
  return [
    `Letter in, ${letterIn}.`,
    ...steps.map((step) => `${STAGE_LABEL[step.stage]}.`),
    `Letter out, ${letterOut}.`,
  ];
}

export function SignalPath({
  letterIn,
  letterOut,
  steps,
  activeIndex,
  position,
  total,
}: SignalPathProps) {
  const active = steps[activeIndex];
  const items = signalPathItems(letterIn, letterOut, steps);
  // Box 0 is Letter in, boxes 1 to 9 are the stages, box 10 is Letter out.
  const boxes: Box[] = [
    {
      key: "in",
      kind: "plain",
      name: "Letter in",
      letter: letterIn,
      arrow: "",
      active: false,
    },
    ...steps.map((step, index): Box => ({
      key: `stage-${index}`,
      kind: boxKind(step.stage),
      name: boxName(step.stage),
      letter: step.letter,
      arrow: arrowOf(step.stage),
      active: index === activeIndex,
    })),
    {
      key: "out",
      kind: "cipher",
      name: "Letter out",
      letter: letterOut,
      arrow: "",
      active: false,
    },
  ];

  return (
    <section className="signal-path">
      <p className="signal-path__header">
        {`Letter ${position} of ${total}. `}
        {active !== undefined ? `${STAGE_LABEL[active.stage]}.` : ""}
      </p>
      <div className="signal-path__track" aria-hidden="true">
        <div className="signal-path__bar signal-path__bar--forward" />
        <div className="signal-path__bar signal-path__bar--return" />
        {boxes.map((box, index) => {
          const classes = [
            "signal-path__box",
            KIND_CLASS[box.kind],
            box.active ? "signal-path__box--active" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <div
              key={box.key}
              className={classes}
              style={
                {
                  ["--col" as string]: index + 1,
                  ["--row" as string]: index + 1,
                } as CSSProperties
              }
            >
              <span className="signal-path__name">
                {box.name}
                {box.arrow !== "" ? ` ${box.arrow}` : ""}
              </span>
              <span className="signal-path__letter">{box.letter}</span>
            </div>
          );
        })}
      </div>
      <ol className="signal-path__sr">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
      <p className="signal-path__caption">{SIGNAL_CAPTION}</p>
    </section>
  );
}
