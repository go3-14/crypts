import type { ReactNode } from "react";
import { BitsView } from "../../../ui/views/BitsView";
import {
  ROLE_MARKER,
  StateGrid,
  type StateGridCell,
} from "../../../ui/views/StateGrid";
import {
  ADD_ROUND_KEY_BITS,
  addRoundKeyHappens,
  hexByte,
  type AesDirection,
} from "../copy";
import {
  AfterGrid,
  NO_SELECTION,
  type PictureSelection,
} from "./BeforeAfterPair";
import "./aes.css";

export interface AddRoundKeyGridsProps {
  // The direction of the step. Encrypt and decrypt use different sentences for the same XOR.
  direction: AesDirection;
  // The 16 bytes of the state before and after this AddRoundKey, in state order. Null is not yet produced.
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  // The 16 bytes of the round key this step XORs in.
  roundKey: readonly (number | null | undefined)[];
  // The round of the step. It names the round key and sets the key schedule link.
  round: number;
  // The example byte, 0 to 15. It is outlined in all three grids and shown in the bit picture.
  byteIndex?: number;
  // The After bytes not produced yet (byte mode). They show a middle dot.
  pending?: readonly number[];
  // The learner's byte selection (PLAY-04): the Before byte and the round key byte it came from, the
  // pinned After byte, the bytes this step writes and the After grid's control.
  selection?: PictureSelection;
  // Called with the round when the learner opens its key schedule words. The URL is not changed here.
  onOpenKeySchedule: (round: number) => void;
  // The status line and detail for the selected byte. It sits directly under the grids.
  belowGrids?: ReactNode;
}

const SIDE = 4;
const XOR_SIGN = "\u2295";

// The cells of one 4 by 4 grid. Only the After grid shows what the step changed, from the step's write
// marks (UI spec, Cues). The Before and key grids pass no changed bytes.
function cellsOf(
  values: readonly (number | null | undefined)[],
  changed: readonly number[],
): StateGridCell[] {
  return Array.from({ length: SIDE * SIDE }, (_, index) => {
    const value = values[index] ?? null;
    return {
      value,
      changed: value !== null && changed.includes(index),
      filler: false,
    };
  });
}

// The bits of one byte, most significant first. A missing value gives null bits, which show as pending.
function bitsOf(value: number | null | undefined): (0 | 1 | null)[] {
  return Array.from({ length: 8 }, (_, bit) => {
    if (value === null || value === undefined) {
      return null;
    }
    return ((value >> (7 - bit)) & 1) as 0 | 1;
  });
}

interface BitRowProps {
  label: string;
  // The sign beside the row: the XOR sign for the key, equals for the result, nothing for the state.
  sign: string;
  value: number | null | undefined;
  // The changed flags of the eight bits. The filled bits are the ones that flipped.
  changed?: boolean[];
  keyRole?: boolean;
}

// One byte as a row of eight bits. The sign, the label and the hex value sit beside the bits, so the
// three rows read as one sum. Desktop lines the rows up in one grid (see aes.css).
function BitRow({ label, sign, value, changed, keyRole = false }: BitRowProps) {
  const hex = value === null || value === undefined ? "--" : hexByte(value);
  return (
    <div className={keyRole ? "ark-bits__row ark-bits--key" : "ark-bits__row"}>
      <span className="ark-bits__sign" aria-hidden="true">
        {sign}
      </span>
      <p className="ark-bits__label">{label}</p>
      <span className="ark-bits__value mono">{`0x${hex}`}</span>
      <div className="ark-bits__cells">
        <BitsView
          rows={1}
          cols={8}
          cells={bitsOf(value)}
          changed={changed}
          label={`${label} ${hex} as bits`}
          size="large"
        />
      </div>
    </div>
  );
}

// The AddRoundKey picture, in one panel with the same heading as the other pictures. In reading order:
// what the step does, the Before state, the XOR sign, the round key, the equals sign and the After
// state; then how XOR acts on one bit, the example byte as bits and the link to the key schedule. The
// cells are 48px at every width. The arrangement follows the UI spec: one row from 1280px, two rows
// from 640px, and stacked on phone. Every value on screen comes from the values passed in.
export function AddRoundKeyGrids({
  direction,
  before,
  after,
  roundKey,
  round,
  byteIndex = 0,
  pending = [],
  selection = NO_SELECTION,
  onOpenKeySchedule,
  belowGrids,
}: AddRoundKeyGridsProps) {
  // With no values there is no picture to draw, so no grid and no error.
  if (before.length === 0 || after.length === 0 || roundKey.length === 0) {
    return null;
  }
  const example = byteIndex >= 0 && byteIndex < SIDE * SIDE ? byteIndex : 0;
  const beforeBytes = Array.from({ length: SIDE * SIDE }, (_, i) => before[i]);
  const afterBytes = Array.from({ length: SIDE * SIDE }, (_, i) =>
    pending.includes(i) ? null : after[i],
  );
  const keyBytes = Array.from({ length: SIDE * SIDE }, (_, i) => roundKey[i]);
  const exampleBefore = beforeBytes[example];
  const exampleAfter = afterBytes[example];
  const exampleKey = keyBytes[example];
  const keyFirstWord = 4 * round;
  const linkText = `Round key ${round} is in the key schedule. Open words ${keyFirstWord} to ${keyFirstWord + 3}.`;
  // The result bits follow the write marks, as the cells do: a byte the step does not write shows no
  // flipped bit. Within a written byte, the bits that differ from the Before bits are the flipped ones.
  const bitsBefore = bitsOf(exampleBefore);
  const written = selection.changed.includes(example);
  const resultChanged = bitsOf(exampleAfter).map(
    (bit, index) => written && bit !== null && bit !== bitsBefore[index],
  );
  const noChange = Array.from({ length: 8 }, () => false);
  const happens = addRoundKeyHappens(direction, round);

  return (
    <section className="op-picture" aria-label="AddRoundKey picture">
      <p className="op-picture__title">AddRoundKey</p>
      <p className="op-picture__label">{happens}</p>
      <section className="ark" aria-label={`AddRoundKey, round ${round}`}>
        <div className="ark__grids">
          <figure className="ark__item ark__item--before">
            <figcaption className="ark__caption">
              <span aria-hidden="true">{ROLE_MARKER.state} </span>
              Before AddRoundKey
            </figcaption>
            <StateGrid
              role="state"
              size={48}
              label={`State before AddRoundKey, round ${round}, 4 by 4. Column 0 is the first four bytes.`}
              cells={cellsOf(beforeBytes, [])}
              byteOutline={example}
              couldAffect={selection.couldAffect}
              showIndex
            />
          </figure>
          <span className="ark__op" role="img" aria-label="XOR">
            {XOR_SIGN}
          </span>
          <figure className="ark__item ark__item--key">
            <figcaption className="ark__caption">
              <span aria-hidden="true">{ROLE_MARKER.key} </span>
              {`Round key ${round}`}
            </figcaption>
            <StateGrid
              role="key"
              size={48}
              label={`Round key ${round}, 4 by 4. Column 0 is the first four bytes.`}
              cells={cellsOf(keyBytes, [])}
              byteOutline={example}
              couldAffect={selection.couldAffect}
              showIndex
            />
          </figure>
          <span
            className="ark__op ark__op--equals"
            role="img"
            aria-label="equals"
          >
            =
          </span>
          <figure className="ark__item ark__item--after">
            <figcaption className="ark__caption">
              <span aria-hidden="true">{ROLE_MARKER.state} </span>
              After AddRoundKey
            </figcaption>
            <AfterGrid
              role="state"
              label={`State after AddRoundKey, round ${round}, 4 by 4. Column 0 is the first four bytes.`}
              cells={cellsOf(afterBytes, selection.changed)}
              byteOutline={example}
              pinned={selection.pinned}
              control={selection.afterControl}
              axisLabels={false}
            />
          </figure>
        </div>
      </section>
      {belowGrids}
      <div className="ark__bits">
        <p className="op-picture__note">{ADD_ROUND_KEY_BITS.xor}</p>
        <p className="op-picture__note">{ADD_ROUND_KEY_BITS.flipped}</p>
        <p className="ark__caption">{`Example byte ${example}, ${example + 1} of 16, as bits`}</p>
        <div className="ark-bits">
          <BitRow
            label="State byte"
            sign=""
            value={exampleBefore}
            changed={noChange}
          />
          <BitRow
            label="Round key"
            sign={XOR_SIGN}
            value={exampleKey}
            changed={noChange}
            keyRole
          />
          <BitRow
            label="Result"
            sign="="
            value={exampleAfter}
            changed={resultChanged}
          />
        </div>
      </div>
      <p className="ark__link">
        <button
          type="button"
          className="ark__link-button"
          onClick={() => onOpenKeySchedule(round)}
        >
          {linkText}
        </button>
      </p>
    </section>
  );
}
