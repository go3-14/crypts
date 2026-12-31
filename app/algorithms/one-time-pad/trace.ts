// The one-time pad as steps, one per byte. The engine makes every output byte.
import { applyPad } from "../../engine/onetimepad";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Pane, Step, Trace } from "../../trace/types";
import type { OtpMode } from "./inputState";
import { OTP_LISTING_ID } from "./listing";

export interface OtpTraceInput {
  mode: OtpMode;
  message: Uint8Array;
  pad: Uint8Array;
}

const hex = (byte: number) => byte.toString(16).padStart(2, "0");
const tex = (byte: number) => `\\mathtt{${hex(byte)}}`;

// A byte with its character, when it has one that can be seen.
function named(byte: number): string {
  if (byte === 0x20) return `${hex(byte)} (space)`;
  return byte > 0x20 && byte < 0x7f
    ? `${hex(byte)} (${String.fromCharCode(byte)})`
    : hex(byte);
}

export function buildOtpTrace({ mode, message, pad }: OtpTraceInput): Trace {
  const encrypting = mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";
  const output = applyPad(message, pad);
  const count = message.length;
  const line = (id: string) => ({ listing: OTP_LISTING_ID, id });

  const panes = (filled: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: encrypting ? "Message" : "Ciphertext",
      role: encrypting ? "plain" : "cipher",
      format: "hex",
      cells: [...message],
    },
    {
      kind: "tape",
      id: "pad",
      label: "Pad",
      role: "key",
      format: "hex",
      cells: [...pad.slice(0, count)],
    },
    {
      kind: "tape",
      id: "out",
      label: encrypting ? "Ciphertext" : "Message",
      role: encrypting ? "cipher" : "plain",
      format: "hex",
      cells: [...output],
      filled,
    },
  ];

  const steps: Step[] = [
    {
      id: `${prefix}/start`,
      line: line("check"),
      ran: ["check"],
      panes: panes(0),
      marks: [],
      links: [],
      note:
        count === 0
          ? `Type a ${encrypting ? "message" : "ciphertext"} above to see the steps.`
          : "The pad is long enough: there is one pad byte for each byte. Press Step forward or Space to begin.",
    },
  ];

  message.forEach((byte, i) => {
    const padByte = pad[i] ?? 0;
    const out = output[i] ?? 0;
    const inCell: CellRef = { pane: "in", cell: i };
    const padCell: CellRef = { pane: "pad", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };
    const last = i === count - 1;
    const worked = `${tex(byte)} \\oplus ${tex(padByte)} = ${tex(out)}`;
    steps.push({
      id: `${prefix}/b${i + 1}`,
      line: line("xor"),
      ran: last ? ["loop", "xor", "discard"] : ["loop", "xor"],
      panes: panes(i + 1),
      marks: [
        { ref: inCell, mark: "read" },
        { ref: padCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ],
      links: [{ to: outCell, from: [inCell, padCell], worked }],
      formula: {
        general: encrypting ? "C_i = M_i \\oplus K_i" : "M_i = C_i \\oplus K_i",
        worked,
      },
      note:
        `Byte ${i + 1} of the ${encrypting ? "message" : "ciphertext"} is ${encrypting ? named(byte) : hex(byte)}. XOR with pad byte ${hex(padByte)} gives ${encrypting ? hex(out) : named(out)}.` +
        (last ? " That was the last byte. The pad must now be destroyed." : ""),
    });
  });

  return arrayTrace(steps, [
    {
      id: prefix,
      title: encrypting ? "Encrypt" : "Decrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
