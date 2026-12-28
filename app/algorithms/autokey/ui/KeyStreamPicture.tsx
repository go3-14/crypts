/// <reference types="vite/client" />
// The Autokey key stream picture: three tapes (Key, Plaintext, Ciphertext) drawn with the shared tape
// view. The derived key letter of the current step has a link line to the plaintext letter that gave it
// its value. The line is measured after the render, in an effect, so nothing reads the window while
// rendering.
import { useLayoutEffect, useRef, useState } from "react";
import type { Step, TapePane } from "../../../trace/types";
import { TapeView } from "../../../ui/views/TapeView";
import "./KeyStreamPicture.css";

export interface KeyStreamPictureProps {
  // The trace step for the current letter. It carries the three panes and the link for that letter.
  step: Step;
  mode: "encrypt" | "decrypt";
  // The primer as shown in the primer field, 1 to 12 letters.
  primer: string;
}

export const KEY_PICTURE_CAPTION =
  "The key row is the primer, then the plaintext itself. Each line shows the plaintext letter that became the key letter.";
export const KEY_PICTURE_DECRYPT_LINE =
  "In decryption each recovered letter joins the key, so the key grows as you read.";

interface LinePoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function tapePane(step: Step, id: string): TapePane | undefined {
  for (const pane of step.panes) {
    if (pane.kind === "tape" && pane.id === id) return pane;
  }
  return undefined;
}

// The centre of a drawn tape cell, relative to the picture's own rows. Null when the cell is not drawn.
function cellCentre(
  root: HTMLElement,
  paneId: string,
  index: number,
): { x: number; y: number } | null {
  const cell = root.querySelector<HTMLElement>(
    `[data-pane-id="${paneId}"] [data-cell-index="${index}"]`,
  );
  if (cell === null) return null;
  const box = root.getBoundingClientRect();
  const rect = cell.getBoundingClientRect();
  return {
    x: rect.left - box.left + rect.width / 2,
    y: rect.top - box.top + rect.height / 2,
  };
}

export function KeyStreamPicture({
  step,
  mode,
  primer,
}: KeyStreamPictureProps) {
  const plain = tapePane(step, "in");
  const key = tapePane(step, "key");
  const cipher = tapePane(step, "out");
  const rootRef = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<LinePoints | null>(null);

  // The link for this letter. A primer letter has no link into the plaintext, so it draws no line.
  const derived = step.links.find((link) => link.to.pane === "key");
  const sourceIndex = derived?.from[0]?.cell;
  const keyIndex = derived?.to.cell;
  const currentCell =
    step.marks.find((mark) => mark.ref.pane === "out")?.ref.cell ?? null;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null || sourceIndex === undefined || keyIndex === undefined) {
      setLine(null);
      return;
    }
    const measure = () => {
      const from = cellCentre(root, "in", sourceIndex);
      const to = cellCentre(root, "key", keyIndex);
      setLine(
        from !== null && to !== null
          ? { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
          : null,
      );
    };
    measure();
    // A resize observer on the rows catches every layout change, the window resize included.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [step.id, sourceIndex, keyIndex]);

  if (plain === undefined || key === undefined || cipher === undefined) {
    return null;
  }

  const name = `Key stream, ${plain.cells.length} letters: primer ${primer}, then plaintext letters`;
  const spokenLink =
    sourceIndex !== undefined && keyIndex !== undefined
      ? `key letter ${keyIndex + 1}, the plaintext letter ${sourceIndex + 1}`
      : "";

  return (
    <div className="kp" role="group" aria-label={name}>
      <div className="kp-rows" ref={rootRef}>
        <TapeView
          pane={{ ...key, label: "Key" }}
          currentCell={currentCell}
          focusable={false}
        />
        <TapeView pane={plain} currentCell={currentCell} focusable={false} />
        <TapeView pane={cipher} currentCell={currentCell} focusable={false} />
        {line !== null ? (
          <svg className="kp-links" aria-hidden="true" focusable="false">
            <line
              key={step.id}
              className="kp-link"
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
            />
          </svg>
        ) : null}
      </div>
      <p className="kp-legend label-muted">
        <span className="kp-swatch kp-swatch--primer" aria-hidden="true" />
        primer
        <span className="kp-swatch kp-swatch--derived" aria-hidden="true" />
        from plaintext
      </p>
      <p className="label-muted kp-caption">{KEY_PICTURE_CAPTION}</p>
      {mode === "decrypt" ? (
        <p className="label-muted kp-decrypt-line">
          {KEY_PICTURE_DECRYPT_LINE}
        </p>
      ) : null}
      <p className="kp-sr-only">{spokenLink}</p>
    </div>
  );
}
