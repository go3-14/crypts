// The mapping picture: the 26 plaintext letters in one row, the 26 cipher letters in another, and one
// line from each plaintext letter to the cipher letter it reaches. It knows nothing about affine
// ciphers. The caller passes the targets, so the same picture serves Atbash and the substitution page.
// The wide layout (640px and up) puts the rows one above the other. The tall layout (phone) puts the
// plaintext letters in a column on the left and the cipher letters in a column on the right. CSS shows
// one of the two. Both are drawn for every render, and the text summary is the accessible version.
import type { ReactNode } from "react";
import "./mapping-picture.css";

export interface MappingPictureProps {
  // targets[p] is the cipher index, 0 to 25, that plaintext letter p is joined to. Exactly 26 entries.
  targets: readonly number[];
  // The plaintext index, 0 to 25, of the letter being shown. Its line and both cells are outlined.
  current?: number | null;
  // Cipher indexes that two or more plaintext letters reach. They take the collision marker, a dashed
  // outline, and a tag under the picture. The tag counts the plaintext letters that reach them.
  colliding?: readonly number[];
  // The text version of the picture for screen readers. The drawn picture is hidden from them.
  summary: string;
  plaintextLabel?: string;
  ciphertextLabel?: string;
  // Extra text, such as a caption, placed under the picture before the collision tags.
  caption?: ReactNode;
}

const LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

// Wide layout: 20px cells, 520px across, and a 120px gap between the rows for the lines.
const CELL = 20;
const WIDE_GAP = 120;
const WIDE_WIDTH = 26 * CELL;
const WIDE_HEIGHT = CELL + WIDE_GAP + CELL;
const WIDE_BOTTOM_Y = CELL + WIDE_GAP;

// Tall layout: 20px cells, one every 24px, with the two columns 240px apart.
const PITCH = 24;
const TALL_WIDTH = 280;
const TALL_HEIGHT = 25 * PITCH + CELL;
const TALL_RIGHT_X = TALL_WIDTH - CELL;

function classes(...names: (string | false)[]): string {
  return names.filter((name) => name !== false).join(" ");
}

// The text cell classes for one letter: role, then whether it is current or colliding.
function cellClass(
  role: "plain" | "cipher",
  current: boolean,
  colliding: boolean,
) {
  return classes(
    "mapping-picture__cell",
    `mapping-picture__cell--${role}`,
    current && "mapping-picture__cell--current",
    colliding && "mapping-picture__cell--colliding",
  );
}

function lineClass(current: boolean, colliding: boolean): string {
  return classes(
    "mapping-picture__line",
    current && "mapping-picture__line--current",
    colliding && "mapping-picture__line--colliding",
  );
}

// How many plaintext letters reach each cipher index. Used for the collision tags.
function reachCounts(targets: readonly number[]): number[] {
  const counts: number[] = Array.from({ length: 26 }, () => 0);
  for (const target of targets) {
    counts[target] = (counts[target] ?? 0) + 1;
  }
  return counts;
}

function WideLayout({
  targets,
  current,
  collidingSet,
}: {
  targets: readonly number[];
  current: number | null;
  collidingSet: ReadonlySet<number>;
}) {
  return (
    <svg
      className="mapping-picture__svg"
      viewBox={`0 0 ${WIDE_WIDTH} ${WIDE_HEIGHT}`}
      focusable="false"
      aria-hidden="true"
    >
      {LETTERS.map((letter, p) => {
        const isCurrent = current === p;
        return (
          <g
            key={`top-${letter}`}
            className={cellClass("plain", isCurrent, false)}
          >
            <rect x={p * CELL} y={0} width={CELL} height={CELL} />
            <text
              x={p * CELL + CELL / 2}
              y={CELL / 2}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {letter}
            </text>
          </g>
        );
      })}
      {targets.map((target, p) => {
        const isCurrent = current === p;
        const isColliding = collidingSet.has(target);
        return (
          <line
            key={`line-${LETTERS[p]}`}
            data-line={LETTERS[p]}
            className={lineClass(isCurrent, isColliding)}
            x1={p * CELL + CELL / 2}
            y1={CELL}
            x2={target * CELL + CELL / 2}
            y2={WIDE_BOTTOM_Y}
          />
        );
      })}
      {LETTERS.map((letter, c) => {
        const isCurrent = current !== null && targets[current] === c;
        return (
          <g
            key={`bottom-${letter}`}
            className={cellClass("cipher", isCurrent, collidingSet.has(c))}
          >
            <rect x={c * CELL} y={WIDE_BOTTOM_Y} width={CELL} height={CELL} />
            <text
              x={c * CELL + CELL / 2}
              y={WIDE_BOTTOM_Y + CELL / 2}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {letter}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function TallLayout({
  targets,
  current,
  collidingSet,
}: {
  targets: readonly number[];
  current: number | null;
  collidingSet: ReadonlySet<number>;
}) {
  return (
    <svg
      className="mapping-picture__svg"
      viewBox={`0 0 ${TALL_WIDTH} ${TALL_HEIGHT}`}
      focusable="false"
      aria-hidden="true"
    >
      {LETTERS.map((letter, p) => {
        const isCurrent = current === p;
        const y = p * PITCH;
        return (
          <g
            key={`left-${letter}`}
            className={cellClass("plain", isCurrent, false)}
          >
            <rect x={0} y={y} width={CELL} height={CELL} />
            <text
              x={CELL / 2}
              y={y + CELL / 2}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {letter}
            </text>
          </g>
        );
      })}
      {targets.map((target, p) => {
        const isCurrent = current === p;
        const isColliding = collidingSet.has(target);
        return (
          <line
            key={`tall-line-${LETTERS[p]}`}
            data-line={LETTERS[p]}
            className={lineClass(isCurrent, isColliding)}
            x1={CELL}
            y1={p * PITCH + CELL / 2}
            x2={TALL_RIGHT_X}
            y2={target * PITCH + CELL / 2}
          />
        );
      })}
      {LETTERS.map((letter, c) => {
        const isCurrent = current !== null && targets[current] === c;
        const y = c * PITCH;
        return (
          <g
            key={`right-${letter}`}
            className={cellClass("cipher", isCurrent, collidingSet.has(c))}
          >
            <rect x={TALL_RIGHT_X} y={y} width={CELL} height={CELL} />
            <text
              x={TALL_RIGHT_X + CELL / 2}
              y={y + CELL / 2}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {letter}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// A row label with its role marker, a circle for plaintext and a triangle for ciphertext, so the role does not
// rest on colour alone.
function RowLabel({ role, text }: { role: "plain" | "cipher"; text: string }) {
  return (
    <p className={`mapping-picture__label role-${role}-text`}>
      <span aria-hidden="true">{role === "plain" ? "●" : "▲"}</span> {text}
    </p>
  );
}

export function MappingPicture({
  targets,
  current = null,
  colliding = [],
  summary,
  plaintextLabel = "Plaintext alphabet",
  ciphertextLabel = "Ciphertext alphabet",
  caption = null,
}: MappingPictureProps) {
  const collidingSet = new Set(colliding);
  const counts = reachCounts(targets);
  return (
    <figure className="mapping-picture">
      <div className="mapping-picture__wide" data-variant="wide">
        <RowLabel role="plain" text={plaintextLabel} />
        <WideLayout
          targets={targets}
          current={current}
          collidingSet={collidingSet}
        />
        <RowLabel role="cipher" text={ciphertextLabel} />
      </div>
      <div className="mapping-picture__tall" data-variant="tall">
        <div className="mapping-picture__columns">
          <RowLabel role="plain" text={plaintextLabel} />
          <RowLabel role="cipher" text={ciphertextLabel} />
        </div>
        <TallLayout
          targets={targets}
          current={current}
          collidingSet={collidingSet}
        />
      </div>
      {caption !== null && (
        <div className="mapping-picture__caption">{caption}</div>
      )}
      {colliding.length > 0 && (
        <ul className="mapping-picture__tags">
          {colliding.map((index) => (
            <li key={index} className="mapping-picture__tag">
              {`${LETTERS[index] ?? ""}: ${counts[index] ?? 0} letters map here`}
            </li>
          ))}
        </ul>
      )}
      <figcaption className="visually-hidden">{summary}</figcaption>
    </figure>
  );
}
