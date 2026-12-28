// The double step example. The button sets the page to rotors I, II and III, window ADU, the message AAA in Encrypt
// mode, and the start of the player (the page applies the jump). The three presses are worked out by the engine.
import { enigmaStepWindow, type EnigmaSettings } from "../../../engine/enigma";
import { ENIGMA_DOUBLE_STEP } from "../examples";
import "./RotorWindows.css";

export interface DoubleStepJump {
  settings: EnigmaSettings;
  message: string;
  mode: "encrypt";
  position: 0;
}

export interface DoubleStepExampleProps {
  onShow: (jump: DoubleStepJump) => void;
}

// The window before each press, then after it, from the engine.
function pressWindows(): string[] {
  const windows = [ENIGMA_DOUBLE_STEP.window];
  for (let press = 0; press < ENIGMA_DOUBLE_STEP.message.length; press++) {
    windows.push(enigmaStepWindow(windows[press]!, ENIGMA_DOUBLE_STEP.order));
  }
  return windows;
}

export function DoubleStepExample({ onShow }: DoubleStepExampleProps) {
  const windows = pressWindows();
  const rows = [
    `Press 1: ${windows[0]} to ${windows[1]}. The right rotor steps.`,
    `Press 2: ${windows[1]} to ${windows[2]}. The right rotor passes its notch, so the middle rotor steps.`,
    `Press 3: ${windows[2]} to ${windows[3]}. The middle rotor is at its notch, so it steps again, and the left rotor steps with it. The right rotor also steps.`,
  ];
  return (
    <section className="double-step">
      <button
        type="button"
        className="double-step__button"
        onClick={() =>
          onShow({
            settings: {
              order: [...ENIGMA_DOUBLE_STEP.order],
              window: ENIGMA_DOUBLE_STEP.window,
              rings: "AAA",
              plugPairs: [],
            },
            message: ENIGMA_DOUBLE_STEP.message,
            mode: "encrypt",
            position: 0,
          })
        }
      >
        Show the double step
      </button>
      <table className="double-step__table">
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <td>{row}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="double-step__body">
        {
          "The middle rotor moved on two presses in a row. A counter would not do that."
        }
      </p>
    </section>
  );
}
