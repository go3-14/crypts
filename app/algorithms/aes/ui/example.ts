// The example byte of a picture. The picture, the worked step and the Start column all explain one byte.
// That byte is the byte the learner selected (pinned, hovered or focused). With nothing selected it is the
// step's own byte in byte mode, and byte 0 in operation mode. A column step (MixColumns in byte mode) has
// no single byte of its own, so its example is the first byte of the column.

// The byte or column a step writes, from its id: /b{k} names a byte and /c{j} a column.
export function unitOf(id: string): number | null {
  const match = /\/[bc](\d+)$/.exec(id);
  return match?.[1] === undefined ? null : Number(match[1]);
}

// True for a column step (for example enc/r3/mix/c2), whose unit is a column and not a byte.
export function isColumnStep(id: string): boolean {
  return /\/c\d+$/.test(id);
}

// The example byte, 0 to 15, for a step and the learner's selection (null when nothing is selected).
export function exampleByteOf(id: string, selected: number | null): number {
  if (selected !== null) {
    return selected;
  }
  const unit = unitOf(id);
  if (unit === null) {
    return 0;
  }
  return isColumnStep(id) ? 4 * unit : unit;
}

// The row and the column of a byte in the state: byte = row + 4 * column.
export function rowOf(byte: number): number {
  return byte % 4;
}

export function columnOf(byte: number): number {
  return Math.floor(byte / 4);
}
