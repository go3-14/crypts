// The side-channel block: a simulated model of table-lookup cache lines (D-16). It measures nothing on
// the machine. The touched lines are computed from the page key and block: the first round looks up
// each byte of block XOR key, and the cache line of a lookup is the high nibble of that index.
import "../../../ui/attacks/attacks.css";
import "./attacks.css";

const LINES = 16;

export interface SideChannelProps {
  /** The 16-byte AES key. Named keyBytes because React reserves the prop name key. */
  keyBytes: Uint8Array;
  /** The 16-byte plaintext. In Decrypt the page passes the decryption it shows (C-1). */
  plaintext: Uint8Array;
  /** The line shown in Decrypt, or null in Encrypt (analysisNote.ts). */
  analysisNote?: string | null;
}

// The cache lines touched by the first round's table lookups, as a set of line numbers 0 to 15.
export function touchedLines(
  keyBytes: Uint8Array,
  plaintext: Uint8Array,
): Set<number> {
  const lines = new Set<number>();
  for (let byte = 0; byte < 16; byte++) {
    const index = (plaintext[byte] ?? 0) ^ (keyBytes[byte] ?? 0);
    lines.add(index >> 4);
  }
  return lines;
}

const LINE_NAMES = "0123456789abcdef";

export function SideChannel({
  keyBytes,
  plaintext,
  analysisNote = null,
}: SideChannelProps) {
  const touched = touchedLines(keyBytes, plaintext);
  const lines = Array.from({ length: LINES }, (_, line) => line);

  return (
    <section className="side-channel" aria-labelledby="side-channel-heading">
      <div className="side-channel__head">
        <h3 id="side-channel-heading" className="side-channel__heading">
          Attacks on implementations, not on AES itself
        </h3>
        <span className="side-channel__tag">Simulated</span>
      </div>
      {analysisNote === null ? null : (
        <p className="aes-analysis-note">{analysisNote}</p>
      )}
      <p className="side-channel__body">
        These attacks target how AES is run, such as its timing or its memory
        access, not the algorithm. This block is a simulated model. It does not
        measure real timing and does not describe your browser or any real
        system.
      </p>
      <ul className="side-channel__lines" aria-label="Cache lines of the model">
        {lines.map((line) => {
          const hit = touched.has(line);
          const name = LINE_NAMES[line] ?? "?";
          return (
            <li
              key={line}
              className={
                hit
                  ? "side-channel__line side-channel__line--touched role-cell role-cell--state"
                  : "side-channel__line"
              }
              aria-label={`Line ${name}, ${hit ? "touched" : "not touched"} by the first round`}
            >
              <span className="side-channel__name" aria-hidden="true">
                {name}
              </span>
              {hit && (
                <span className="side-channel__tag-touched">touched</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="side-channel__rule">
        Line = high nibble of the byte entering the first SubBytes, which is
        plaintext byte XOR key byte. Real table layouts differ.
      </p>
      <p className="side-channel__conclusion">
        An attacker who knows the plaintext byte and sees which line one lookup
        touched learns the first hex digit of that key byte.
      </p>
    </section>
  );
}
