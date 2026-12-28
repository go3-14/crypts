// The three rotor windows: the window letter of each rotor, and its notch letter with a triangle and the word notch.
// The window letter has no motion (0ms), so a press changes it at once.
import { ROTOR_NOTCHES, type EnigmaOrder } from "../../../engine/enigma";
import "./RotorWindows.css";

export const WINDOWS_CAPTION =
  "Before each letter the right rotor steps. The middle rotor steps when the right rotor passes its notch. The left rotor steps when the middle rotor passes its notch. The middle rotor can step twice in a row.";

const NAMES = ["Left", "Middle", "Right"] as const;

// The notch letter of the rotor at a position (0 left, 1 middle, 2 right), from the engine.
function notchOf(order: EnigmaOrder, index: number): string {
  const rotor = order[index];
  return rotor === undefined ? "" : ROTOR_NOTCHES[rotor];
}

export interface RotorWindowsProps {
  // Three window letters, left to right.
  window: string;
  // The rotors, left to right. Their notch letters come from the engine.
  order: EnigmaOrder;
}

export function RotorWindows({ window, order }: RotorWindowsProps) {
  const letters = window.split("");
  const label = `Left window ${letters[0]}, middle window ${letters[1]}, right window ${letters[2]}`;
  return (
    <section className="rotor-windows">
      <div className="rotor-windows__row" role="group" aria-label={label}>
        {NAMES.map((name, index) => (
          <div className="rotor-windows__window" key={name}>
            <span className="rotor-windows__name">{name}</span>
            <span className="rotor-windows__letter">{letters[index]}</span>
            <span className="rotor-windows__notch">
              <span aria-hidden="true">▲</span>
              {` ${notchOf(order, index)} notch`}
            </span>
          </div>
        ))}
      </div>
      <p className="rotor-windows__caption">{WINDOWS_CAPTION}</p>
    </section>
  );
}
