// Two pictures encrypted with one pad. Each looks like noise, and combining them shows both outlines.
import { useEffect, useId, useMemo, useState } from "react";
import { xorOverlap } from "../../attacks/reusedPad";
import {
  PICTURE_SIDE,
  PICTURES,
  encryptPicture,
} from "../../attacks/reusedPadPictures";
import type { PictureCopy } from "./types";
import "../attacks/attacks.css";
import "./reused-pad.css";
import "./picture-demo.css";

const newPad = () =>
  crypto.getRandomValues(new Uint8Array(PICTURE_SIDE * PICTURE_SIDE));

// One path for all dark pixels, with each run of them in a row as one box. SVG takes its colour from the theme,
// so nothing has to be drawn again when the theme changes.
function darkPixels(bits: Uint8Array): string {
  let path = "";
  for (let y = 0; y < PICTURE_SIDE; y++) {
    let x = 0;
    while (x < PICTURE_SIDE) {
      const start = x;
      while (x < PICTURE_SIDE && bits[y * PICTURE_SIDE + x] === 1) x++;
      if (x > start) path += `M${start} ${y}h${x - start}v1H${start}z`;
      else x++;
    }
  }
  return path;
}

// Before the pad is drawn the frame is empty.
function Picture({ bits, label }: { bits: Uint8Array | null; label: string }) {
  const path = useMemo(() => (bits === null ? "" : darkPixels(bits)), [bits]);
  return (
    <svg
      className="pad-picture"
      role="img"
      aria-label={label}
      viewBox={`0 0 ${PICTURE_SIDE} ${PICTURE_SIDE}`}
      shapeRendering="crispEdges"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function PictureDemo({ copy }: { copy: PictureCopy }) {
  const headingId = useId();
  // Pages are rendered ahead of time, so the pad is drawn in the browser and never during a render.
  const [pad, setPad] = useState<Uint8Array | null>(null);
  const [combined, setCombined] = useState(false);
  useEffect(() => setPad(newPad()), []);

  const [house, key] = PICTURES;
  const first = useMemo(
    () => pad && encryptPicture(house.bits, pad),
    [house, pad],
  );
  const second = useMemo(
    () => pad && encryptPicture(key.bits, pad),
    [key, pad],
  );
  const both = useMemo(
    () => (combined && first && second ? xorOverlap(first, second) : null),
    [combined, first, second],
  );

  return (
    <section className="pad-tool" aria-labelledby={headingId}>
      <h3 id={headingId} className="heading pad-tool__heading">
        {copy.heading}
      </h3>
      <p className="pad-tool__text">{copy.intro}</p>
      <div className="pad-pictures">
        <figure className="pad-pictures__item">
          <Picture
            bits={first}
            label="First encrypted picture: random-looking dots."
          />
          <figcaption>First encrypted picture</figcaption>
        </figure>
        <figure className="pad-pictures__item">
          <Picture
            bits={second}
            label="Second encrypted picture: random-looking dots."
          />
          <figcaption>Second encrypted picture</figcaption>
        </figure>
        {both !== null ? (
          <figure className="pad-pictures__item">
            <Picture
              bits={both}
              label={`The two combined: the outlines of ${house.name} and ${key.name}.`}
            />
            <figcaption>The two combined</figcaption>
          </figure>
        ) : null}
      </div>
      {/* One button with two uses, so it keeps the focus after the first press. */}
      <div className="pad-tool__actions">
        <button
          type="button"
          className="attack-btn"
          onClick={() => (combined ? setPad(newPad()) : setCombined(true))}
        >
          {combined ? "Use a new pad" : "Combine the two"}
        </button>
      </div>
      <div role="status">
        {both !== null ? (
          <p className="pad-tool__text">{copy.explanation}</p>
        ) : null}
      </div>
    </section>
  );
}
