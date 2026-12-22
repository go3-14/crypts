// The known plaintext result. Key letters the known text reveals are in the recovered role (star
// marker, green). Key positions the known text does not reach are "?" in the intermediate role
// (hollow square). The recovered role is used only for letters the page verified from the known
// text the learner supplied.
import type { KnownPlaintextResult } from "../../algorithms/vigenere/attacks/knownPlaintext";
import { RoleMarker } from "./Markers";
import "./attacks.css";

type Props = {
  result: KnownPlaintextResult;
};

export function KnownPlaintextView({ result }: Props) {
  return (
    <div className="known-plaintext">
      <div>
        <p className="attack-runner__label">Key</p>
        <ol className="known-plaintext__key" aria-label="Key letters">
          {Array.from(result.key).map((letter, index) => {
            const covered = letter !== "?";
            return (
              <li
                key={index}
                className={
                  covered
                    ? "role-cell role-cell--recovered known-plaintext__cell"
                    : "role-cell role-cell--state known-plaintext__cell"
                }
                title={
                  covered
                    ? `Key position ${index + 1}, verified from the known text`
                    : `Key position ${index + 1}, not covered by the known text`
                }
              >
                {covered ? (
                  <RoleMarker kind="star" />
                ) : (
                  <RoleMarker kind="hollow-square" />
                )}
                {letter}
              </li>
            );
          })}
        </ol>
      </div>
      <p>{result.label}.</p>
      {result.complete && (
        <p className="known-plaintext__covered">
          <RoleMarker kind="star" /> Recovered from the known text you supplied.
          Check the preview: it should read as the plaintext.
        </p>
      )}
      <div>
        <p className="attack-runner__label">Preview</p>
        <p className="mono role-state-text known-plaintext__preview">
          {result.preview}
        </p>
      </div>
    </div>
  );
}
