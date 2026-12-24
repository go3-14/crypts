import { useState } from "react";
import "./shift.css";

// The wheel is an SVG ring: the plaintext alphabet outside, and the cipher alphabet inside, turned by
// the shift. The ring is decorative. The Shift Slider beside it carries the name and the value.

const VIEW = 240;
const CENTRE = VIEW / 2;
const STEP_DEG = 360 / 26;
const OUTER_RADIUS = 100;
const INNER_RADIUS = 70;
const KEY_MARK_RADIUS = 15;
const ALPHABET: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

// Position of a letter on the ring. Angle 0 is the top, and the angle grows clockwise.
function pointAt(index: number, radius: number): { x: number; y: number } {
  const angle = (index * STEP_DEG * Math.PI) / 180;
  return {
    x: CENTRE + radius * Math.sin(angle),
    y: CENTRE - radius * Math.cos(angle),
  };
}

// The inner letter at position j lands under the outer letter at position j - shift. So the cipher
// letter under plaintext letter i is the one that started at position i + shift.
// `current` is the position (0 to 25) of the plaintext letter the step player is on. The ring outlines
// that letter together with the cipher letter under it, in both modes. Without it nothing is outlined.
export function ShiftWheel({
  shift,
  current = null,
}: {
  shift: number;
  current?: number | null;
}) {
  // A change of one step turns the ring over 200 ms. A larger change (a scrub, or a jump from 25 to 0)
  // is drawn at once, so the ring never sweeps across the whole alphabet.
  // The previous shift is kept in state and compared during render, so the ring never reads a ref while it renders.
  const [previous, setPrevious] = useState(shift);
  const [stepChange, setStepChange] = useState(false);
  if (previous !== shift) {
    setPrevious(shift);
    setStepChange(Math.abs(shift - previous) === 1);
  }

  const keyLetter = ALPHABET[shift] ?? "A";
  const currentCipher = current === null ? null : (current + shift) % 26;
  const diamond = [0, 90, 180, 270]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x = CENTRE + KEY_MARK_RADIUS * Math.sin(rad);
      const y = CENTRE - KEY_MARK_RADIUS * Math.cos(rad);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <svg
      className="shift-wheel"
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      aria-hidden="true"
      focusable="false"
    >
      <circle className="shift-wheel__edge" cx={CENTRE} cy={CENTRE} r={112} />
      <circle className="shift-wheel__edge" cx={CENTRE} cy={CENTRE} r={86} />
      {current === null ? null : (
        <rect
          className="shift-wheel__current"
          data-current={`${ALPHABET[current] ?? ""}${ALPHABET[currentCipher ?? 0] ?? ""}`}
          x={CENTRE - 11}
          y={CENTRE - OUTER_RADIUS - 11}
          width={22}
          height={OUTER_RADIUS - INNER_RADIUS + 22}
          rx={11}
          transform={`rotate(${current * STEP_DEG} ${CENTRE} ${CENTRE})`}
        />
      )}
      {ALPHABET.map((letter, i) => {
        const { x, y } = pointAt(i, OUTER_RADIUS);
        return (
          <text
            key={`plain-${letter}`}
            className={`shift-wheel__letter shift-wheel__plain mono${
              i === current ? " shift-wheel__letter--current" : ""
            }`}
            x={x}
            y={y}
          >
            {letter}
          </text>
        );
      })}
      <g
        className={
          stepChange
            ? "shift-wheel__cipher"
            : "shift-wheel__cipher shift-wheel__cipher--instant"
        }
        style={{ transform: `rotate(${-shift * STEP_DEG}deg)` }}
      >
        {ALPHABET.map((letter, j) => {
          const { x, y } = pointAt(j, INNER_RADIUS);
          return (
            <text
              key={`cipher-${letter}`}
              className={`shift-wheel__letter shift-wheel__cipher-letter mono${
                j === currentCipher ? " shift-wheel__letter--current" : ""
              }`}
              x={x}
              y={y}
            >
              {letter}
            </text>
          );
        })}
      </g>
      <polygon className="shift-wheel__key-mark" points={diamond} />
      <text
        className="shift-wheel__letter shift-wheel__key mono"
        x={CENTRE}
        y={CENTRE}
      >
        {keyLetter}
      </text>
    </svg>
  );
}
