import type { Format, Value } from "./types";

// The text a shared view shows for one value, in the pane's format (FORMAT.md: `format` tells the reader
// how to show a value). Pure, so the engine tests can read it without a DOM.
//
// A string is shown as it is, in every format: the Vigenere letters are strings in format char.
// A number or bigint is shown as follows. char: its decimal text (a number has no character to show
// here; no trace has one). hex: two lowercase digits for a byte, more for a larger value. dec: decimal.
// bin: eight binary digits for a byte, more for a larger value. The padding widths are a choice of this
// file, because FORMAT.md does not fix them (see the Freeze gate addition).
export function tapeCellText(value: Value, format: Format): string {
  if (typeof value === "string") {
    return value;
  }
  switch (format) {
    case "char":
      return String(value);
    case "hex":
      return value.toString(16).padStart(2, "0");
    case "dec":
      return String(value);
    case "bin":
      return value.toString(2).padStart(8, "0");
  }
}

// How a sentence names one character. A space, a tab or a line break has no visible form, so it is named in
// words. The words start with a capital, because the character opens the sentence.
export function characterName(ch: string): string {
  if (ch === "\n" || ch === "\r") return "A line break";
  if (ch === "\t") return "A tab";
  return /^\s$/.test(ch) ? "A space" : ch;
}

// The text of one 32-bit word. hex: eight lowercase digits, as the key schedule has always shown.
// dec: decimal. bin: 32 binary digits. char: the four bytes, most significant first, each as its
// printable ASCII character (0x20 to 0x7e) or a middle dot when the byte is not printable.
export function wordText(value: number, format: Format): string {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new RangeError(
      `a word must be an unsigned 32-bit integer, found ${value}`,
    );
  }
  switch (format) {
    case "hex":
      return value.toString(16).padStart(8, "0");
    case "dec":
      return String(value);
    case "bin":
      return value.toString(2).padStart(32, "0");
    case "char": {
      let text = "";
      for (const shift of [24, 16, 8, 0]) {
        const byte = (value >>> shift) & 0xff;
        text +=
          byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : "\u00b7";
      }
      return text;
    }
  }
}
