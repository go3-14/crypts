// The message for a byte field that cannot be read. Positions count characters from 1.
import type { ParseResult } from "../../engine/format";

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function byteIssueCopy(
  issue: Extract<ParseResult, { ok: false }>,
): string {
  const count = issue.count ?? 0;
  const where = `Remove "${issue.char ?? ""}" at character ${(issue.position ?? 0) + 1}.`;
  switch (issue.reason) {
    case "odd-hex-digits":
      return `Hex needs two digits for each byte. This has ${plural(count, "digit")}. Add or remove one digit.`;
    case "invalid-hex-char":
      return `Hex uses 0 to 9 and a to f. ${where}`;
    case "invalid-binary-char":
      return `Binary uses 0 and 1 only. ${where}`;
    case "binary-length":
      return `Binary needs 8 digits for each byte. This has ${plural(count, "digit")}.`;
    case "invalid-base64-char":
      return `Base64 uses letters, digits, + and /, with = only at the end. ${where}`;
    case "base64-undecodable":
      return "This Base64 does not give whole bytes. Check that nothing was cut from the end.";
    case "too-long":
      return `This is ${plural(count, "byte")}, which is too long.`;
    case "not-utf8":
      return `The character at position ${(issue.position ?? 0) + 1} is incomplete. Delete it and type it again.`;
  }
}
