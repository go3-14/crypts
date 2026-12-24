import { useId } from "react";
import { useNavigate } from "react-router";
import "./openInLab.css";

// The "Open in the lab" control, shared by the classical cipher pages (decision D, Choice C50).
// The ciphertext travels in router navigation state (the browser's history entry for this tab), never in
// the address, the query string, a request, localStorage or sessionStorage. The lab validates the state with parseLabHandoff before any use.

// Copy for the control. The button and helper are the UI-SPEC Shared copy rows. The empty-text
// reason is the wording the disabled-button rule asks for: the UI spec names no copy for it.
export const OPEN_IN_LAB_COPY = {
  button: "Open in the lab",
  helper:
    "Opens the text in the lab. It stays in this browser and is not in the address.",
  noText: "Enter some text first. Then the lab can open it.",
  // For a page whose key is not valid, so it makes no ciphertext.
  noKey: "Fix the key first. No ciphertext is made with this key.",
} as const;

export type OpenInLabProps = {
  // The whole ciphertext to hand over, or null when the page makes none (for example, an invalid key).
  ciphertext: string | null;
  // The name of the page the text came from. The lab labels its text with it (UI-SPEC C47).
  page: string;
  // Why there is no ciphertext, shown beside the disabled button. Defaults to the empty-text reason.
  unavailableReason?: string;
};

export function OpenInLab({
  ciphertext,
  page,
  unavailableReason,
}: OpenInLabProps) {
  const navigate = useNavigate();
  const id = useId();
  const helperId = `${id}-helper`;
  const reasonId = `${id}-reason`;

  // An empty text has no ciphertext to carry, so the control is disabled with the reason beside it.
  const reason: string | null =
    ciphertext === null
      ? (unavailableReason ?? OPEN_IN_LAB_COPY.noText)
      : ciphertext === ""
        ? OPEN_IN_LAB_COPY.noText
        : null;

  return (
    <div className="open-in-lab">
      <div className="open-in-lab__row">
        <button
          type="button"
          className="control-button"
          disabled={reason !== null}
          aria-describedby={
            reason === null ? helperId : `${helperId} ${reasonId}`
          }
          onClick={() => {
            if (ciphertext === null || ciphertext === "") return;
            void navigate("/lab", { state: { text: ciphertext, page } });
          }}
        >
          {OPEN_IN_LAB_COPY.button}
        </button>
        <p id={helperId} className="open-in-lab__helper">
          {OPEN_IN_LAB_COPY.helper}
        </p>
      </div>
      {reason !== null ? (
        <p id={reasonId} className="open-in-lab__reason">
          {reason}
        </p>
      ) : null}
    </div>
  );
}
