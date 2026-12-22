// The known plaintext result. Key letters the known text reveals are in the recovered role (star
// marker, green). Key positions the known text does not reach are "?" in the intermediate role
// (hollow square). A key is reported as recovered only when every key position is covered, the known
// letters agree at every position, and, in encrypt mode, the letters and the length match the key used.
import type { KnownPlaintextResult } from "../attacks/knownPlaintext";
import { RoleMarker } from "../../../ui/attacks/Markers";
import "../../../ui/attacks/attacks.css";

type Props = {
  result: KnownPlaintextResult;
  // The key the learner used, reduced to its shortest repeating unit, in encrypt mode. Null in decrypt
  // mode, where the key is not known to the page and is taken from the known text alone.
  usedKey?: string | null;
};

// True when a covered key letter (not "?") differs from the key used at its position.
function badLetter(
  letter: string,
  index: number,
  usedKey: string | null,
): boolean {
  return (
    usedKey !== null &&
    letter !== "?" &&
    letter !== usedKey.charAt(index % usedKey.length)
  );
}

export function KnownPlaintextView({ result, usedKey = null }: Props) {
  const conflicting = result.conflictPositions.length > 0;
  const letters = Array.from(result.key);
  const mismatch = letters.some((letter, index) =>
    badLetter(letter, index, usedKey),
  );
  const lengthOk = usedKey === null || result.keyLength === usedKey.length;
  const wrongAssumption =
    !conflicting &&
    usedKey !== null &&
    (mismatch || (result.complete && !lengthOk));
  const recovered = result.complete && !conflicting && !wrongAssumption;

  return (
    <div className="known-plaintext">
      <div>
        <p className="attack-runner__label">Key</p>
        <ol className="known-plaintext__key" aria-label="Key letters">
          {letters.map((letter, index) => {
            const covered = letter !== "?";
            const bad = badLetter(letter, index, usedKey);
            return (
              <li
                key={index}
                className={
                  covered && !bad
                    ? "role-cell role-cell--recovered known-plaintext__cell"
                    : "role-cell role-cell--state known-plaintext__cell"
                }
                title={
                  bad
                    ? `Key position ${index + 1}, does not match the key you used`
                    : covered
                      ? `Key position ${index + 1}, from the known text`
                      : `Key position ${index + 1}, not covered by the known text`
                }
              >
                {covered && !bad ? (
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
      {conflicting && (
        <p
          className="attack-runner__danger known-plaintext__problem"
          role="alert"
        >
          The known letters disagree at key position{" "}
          {result.conflictPositions.join(", ")}. The known text or its start
          position is probably wrong, so no key is reported.
        </p>
      )}
      {wrongAssumption && (
        <p
          className="attack-runner__danger known-plaintext__problem"
          role="alert"
        >
          The known letters do not match the key you used at the assumed key
          length of {result.keyLength}. That length is probably not the real
          one, so no key is reported as recovered.
        </p>
      )}
      {recovered && (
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
