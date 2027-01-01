// Perfect secrecy, by hand: the learner types any message of the right length and sees the pad that would give it
// from the ciphertext on screen.
import { useId, useState } from "react";
import { applyPad } from "../../../engine/onetimepad";
import type { TapePane } from "../../../trace/types";
import { plural } from "../../../ui/input/byteIssue";
import { byteCell } from "../../../ui/reused-pad/byteText";
import { TapeWindow } from "../../../ui/views/TapeWindow";
import { OTP_EXAMPLE } from "../examples";

export interface AnyMessageFitsProps {
  ciphertext: Uint8Array;
  // True when the learner typed the pad, so the pads are not equally likely.
  typedPad: boolean;
}

export function AnyMessageFits({ ciphertext, typedPad }: AnyMessageFitsProps) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const needed = ciphertext.length;
  // Until the learner types, the field holds a ready example, or nothing when the example does not fit.
  const guess =
    typed ??
    (needed === OTP_EXAMPLE.otherReading.length
      ? OTP_EXAMPLE.otherReading
      : "");
  const bytes = new TextEncoder().encode(guess);
  const missing = needed - bytes.length;
  const pad = missing === 0 ? applyPad(ciphertext, bytes) : null;

  const tape = (
    paneId: string,
    label: string,
    role: TapePane["role"],
    cells: TapePane["cells"],
  ): TapePane => ({
    kind: "tape",
    id: paneId,
    label,
    role,
    format: "hex",
    cells,
  });

  return (
    <section className="otp-fits" aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`} className="heading">
        Any message fits
      </h3>
      <p className="otp-text">
        An attacker sees only the ciphertext. Type any message of the same
        length, and the page finds the pad that turns the ciphertext into it.
      </p>
      <div className="otp-fits__field">
        <label htmlFor={`${id}-guess`} className="field-label">
          Your message
        </label>
        <input
          id={`${id}-guess`}
          className="text-field otp-fits__input mono"
          type="text"
          value={guess}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={`${id}-length`}
        />
        <p
          id={`${id}-length`}
          className="label-muted otp-note"
          data-testid="fit-length"
        >
          {missing === 0
            ? `${plural(needed, "byte")}, the same as the ciphertext.`
            : `This has ${plural(bytes.length, "byte")}. The ciphertext has ${needed}, so ${missing > 0 ? "add" : "remove"} ${plural(Math.abs(missing), "byte")}.`}
        </p>
      </div>
      {pad !== null && needed > 0 ? (
        <>
          <TapeWindow
            panes={[
              tape("cipher", "Ciphertext", "cipher", [...ciphertext]),
              tape("pad", "Pad for this", "key", [...pad]),
              tape(
                "message",
                "Your message",
                "plain",
                Array.from(bytes, byteCell),
              ),
            ]}
            currentCell={null}
          />
          <p className="otp-text" data-testid="fit-claim">
            {`Every message of ${plural(needed, "byte")} has a pad like this one. ${
              typedPad
                ? "You typed the real pad, though, so an attacker can try the pads a person would choose first."
                : "A random pad makes them all equally likely, so the ciphertext does not favour any message."
            }`}
          </p>
        </>
      ) : null}
    </section>
  );
}
